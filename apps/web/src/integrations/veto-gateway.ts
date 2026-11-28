//! Read gateway over @veto/sdk. Translates SDK types (PublicKey, bigint
//! domain types) into the UI's contracts. Uses only methods the SDK exposes.

import { PublicKey, type Connection } from "@solana/web3.js";
import {
  findVaultPda,
  isRequestLive,
  parseEvents,
  type Vault,
  type Veto,
  type VetoEvent,
  type WithdrawalRequest,
} from "@veto/sdk";

import type { ActivityItem, ActivityKind, Address, RequestModel, TokenAmount, VaultModel } from "@/contracts/models";

export interface TokenInfo {
  decimals: number;
  symbol: string;
}

export interface VetoReadGateway {
  vaultAddressFor(owner: Address, mint: Address): Address;
  getVault(address: Address): Promise<VaultModel | null>;
  listVaultsByOwner(owner: Address): Promise<VaultModel[]>;
  listVaultsByGuardian(guardian: Address): Promise<VaultModel[]>;
  listRequests(vault: VaultModel): Promise<RequestModel[]>;
  getActivity(vault: Address, limit?: number): Promise<ActivityItem[]>;
  /** Cheap reachability probe for the RPC node. */
  ping(): Promise<number>;
}

export function createVetoGateway(veto: Veto, connection: Connection, token: TokenInfo): VetoReadGateway {
  const amt = (raw: bigint): TokenAmount => ({ raw, decimals: token.decimals, symbol: token.symbol });

  async function balanceOf(v: Vault): Promise<TokenAmount | null> {
    try {
      const b = await connection.getTokenAccountBalance(v.tokenAccount, "confirmed");
      return amt(BigInt(b.value.amount));
    } catch {
      return null; // unknown, never assumed
    }
  }

  async function toModel(v: Vault): Promise<VaultModel> {
    return {
      address: v.address.toBase58(),
      owner: v.owner.toBase58(),
      guardian: v.guardian.toBase58(),
      watchtower: v.watchtower?.toBase58() ?? null,
      mint: v.mint.toBase58(),
      tokenAccount: v.tokenAccount.toBase58(),
      status: v.status,
      policy: {
        safeAddress: v.policy.safeAddress.toBase58(),
        dailyLimit: amt(v.policy.dailyLimit),
        delaySeconds: v.policy.delaySeconds,
        mode: v.policy.mode,
      },
      trusted: v.trusted.map((k) => k.toBase58()),
      balance: await balanceOf(v),
      outstanding: amt(v.outstanding),
      windowSpent: amt(v.window.spent),
      windowStartedAt: v.window.startedAt,
      policyVersion: v.policyVersion,
    };
  }

  const toRequest = (r: WithdrawalRequest, v: Vault): RequestModel => ({
    address: r.address.toBase58(),
    vault: r.vault.toBase58(),
    nonce: r.nonce,
    destination: r.destination.toBase58(),
    amount: amt(r.amount),
    requestedAt: r.requestedAt,
    executableAt: r.executableAt,
    status: r.status,
    live: isRequestLive(r, v),
  });

  return {
    vaultAddressFor: (owner, mint) => findVaultPda(new PublicKey(owner), new PublicKey(mint)).toBase58(),

    async getVault(address) {
      const v = await veto.accounts.fetchVault(new PublicKey(address));
      return v ? toModel(v) : null;
    },

    async listVaultsByOwner(owner) {
      return Promise.all((await veto.accounts.listVaultsByOwner(new PublicKey(owner))).map(toModel));
    },

    async listVaultsByGuardian(guardian) {
      return Promise.all((await veto.accounts.listVaultsByGuardian(new PublicKey(guardian))).map(toModel));
    },

    async listRequests(vault) {
      const v = await veto.accounts.fetchVault(new PublicKey(vault.address));
      if (!v) return [];
      return (await veto.accounts.listRequests(v.address)).map((r) => toRequest(r, v));
    },

    async getActivity(vault, limit = 25) {
      const sigs = await connection.getSignaturesForAddress(new PublicKey(vault), { limit }, "confirmed");
      const out: ActivityItem[] = [];
      for (const s of sigs) {
        if (s.err) continue;
        const tx = await connection.getTransaction(s.signature, {
          commitment: "confirmed",
          maxSupportedTransactionVersion: 0,
        });
        parseEvents(tx?.meta?.logMessages ?? []).forEach((ev, i) => {
          const item = toActivity(ev, s.signature, i, s.slot, tx?.blockTime ?? s.blockTime ?? null, amt);
          if (item && item.vault === vault) out.push(item);
        });
      }
      return out;
    },

    ping: () => connection.getSlot("confirmed"),
  };
}

function toActivity(
  ev: VetoEvent,
  signature: string,
  index: number,
  slot: number,
  blockTime: number | null,
  amt: (raw: bigint) => TokenAmount,
): ActivityItem | null {
  const base = { id: `${signature}:${index}`, signature, slot, blockTime };
  const k = (p: PublicKey) => p.toBase58();
  const big = (n: { toString(): string }) => amt(BigInt(n.toString()));
  const item = (kind: ActivityKind, vault: PublicKey, extra: Partial<ActivityItem> = {}): ActivityItem => ({
    ...base,
    kind,
    vault: k(vault),
    ...extra,
  });
  switch (ev.name) {
    case "vaultCreated":
      return item("vaultCreated", ev.data.vault, { actor: k(ev.data.owner) });
    case "deposited":
      return item("deposited", ev.data.vault, { amount: big(ev.data.amount), counterparty: k(ev.data.from) });
    case "trustedWithdrawal":
      return item("trustedWithdrawal", ev.data.vault, { amount: big(ev.data.amount), counterparty: k(ev.data.destination) });
    case "withdrawalRequested":
      return item("withdrawalRequested", ev.data.vault, { amount: big(ev.data.amount), counterparty: k(ev.data.destination) });
    case "withdrawalApproved":
      return item("withdrawalApproved", ev.data.vault);
    case "withdrawalExecuted":
      return item("withdrawalExecuted", ev.data.vault, { amount: big(ev.data.amount), counterparty: k(ev.data.destination) });
    case "withdrawalCanceled":
      return item("withdrawalCanceled", ev.data.vault, { actor: k(ev.data.canceledBy) });
    case "vaultFrozen":
      return item("vaultFrozen", ev.data.vault, { actor: k(ev.data.frozenBy) });
    case "vaultUnfrozen":
      return item("vaultUnfrozen", ev.data.vault);
    case "rescued":
      return item("rescued", ev.data.vault, { amount: big(ev.data.amount), counterparty: k(ev.data.destination) });
    case "watchtowerAuthorized":
    case "watchtowerRevoked":
      return item("watchtowerChanged", ev.data.vault);
    case "policyUpdated":
    case "trustedAddressAdded":
    case "trustedAddressRemoved":
    case "guardianRotated":
      return item("policyChanged", ev.data.vault);
    default:
      return null;
  }
}
