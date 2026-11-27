import {
  createAccount,
  createMint,
  getAccount,
  mintTo,
} from "@solana/spl-token";
import { Connection, Keypair, LAMPORTS_PER_SOL, PublicKey } from "@solana/web3.js";
import { inject } from "vitest";

import { keypairSigner, Veto, type TransactionSigner, type VaultRef } from "../src/index.js";

export const DECIMALS = 6;
export const ONE = 1_000_000n;
export const DAILY_LIMIT = 100n * ONE;
export const DELAY = 60 * 60;

export function connect(): { connection: Connection; veto: Veto } {
  const connection = new Connection(inject("rpcUrl"), "confirmed");
  return { connection, veto: new Veto(connection) };
}

/** In-memory keypair funded via airdrop. Never written to disk. */
export async function fundedSigner(connection: Connection): Promise<TransactionSigner & { keypair: Keypair }> {
  const keypair = Keypair.generate();
  const sig = await connection.requestAirdrop(keypair.publicKey, 10 * LAMPORTS_PER_SOL);
  const bh = await connection.getLatestBlockhash();
  await connection.confirmTransaction({ signature: sig, ...bh }, "confirmed");
  return { ...keypairSigner(keypair), keypair };
}

export async function balance(connection: Connection, tokenAccount: PublicKey): Promise<bigint> {
  return (await getAccount(connection, tokenAccount, "confirmed")).amount;
}

export interface World {
  connection: Connection;
  veto: Veto;
  payer: Awaited<ReturnType<typeof fundedSigner>>;
  mint: PublicKey;
  /** Creates a token account for `owner` holding `amount`. */
  tokens(owner: PublicKey, amount?: bigint): Promise<PublicKey>;
}

export async function world(): Promise<World> {
  const { connection, veto } = connect();
  const payer = await fundedSigner(connection);
  const mintAuthority = Keypair.generate();
  const mint = await createMint(connection, payer.keypair, mintAuthority.publicKey, null, DECIMALS);

  return {
    connection,
    veto,
    payer,
    mint,
    async tokens(owner, amount = 0n) {
      // Explicit keypair account (not ATA) so one wallet can hold several in a test.
      const account = await createAccount(connection, payer.keypair, mint, owner, Keypair.generate(), {
        commitment: "confirmed",
      });
      if (amount > 0n) {
        await mintTo(connection, payer.keypair, mint, account, mintAuthority, amount, [], {
          commitment: "confirmed",
        });
      }
      return account;
    },
  };
}

export interface VaultFixture {
  vault: VaultRef;
  owner: Awaited<ReturnType<typeof fundedSigner>>;
  guardian: Awaited<ReturnType<typeof fundedSigner>>;
  safeWallet: PublicKey;
  safeTokens: PublicKey;
  trustedWallet: PublicKey;
  trustedTokens: PublicKey;
  attackerTokens: PublicKey;
}

export async function vaultFixture(
  w: World,
  opts: { mode?: "standard" | "strict"; deposit?: bigint } = {},
): Promise<VaultFixture> {
  const owner = await fundedSigner(w.connection);
  const guardian = await fundedSigner(w.connection);
  const safeWallet = Keypair.generate().publicKey;
  const trustedWallet = Keypair.generate().publicKey;

  const { vault } = await w.veto.createVault(
    {
      mint: w.mint,
      safeAddress: safeWallet,
      dailyLimit: DAILY_LIMIT,
      delaySeconds: DELAY,
      mode: opts.mode ?? "standard",
      trustedAddresses: [trustedWallet],
    },
    owner,
    guardian,
  );

  const deposit = opts.deposit ?? 1_000n * ONE;
  if (deposit > 0n) {
    const source = await w.tokens(owner.publicKey, deposit);
    await w.veto.deposit(vault, owner, source, deposit);
  }

  return {
    vault,
    owner,
    guardian,
    safeWallet,
    safeTokens: await w.tokens(safeWallet),
    trustedWallet,
    trustedTokens: await w.tokens(trustedWallet),
    attackerTokens: await w.tokens(Keypair.generate().publicKey),
  };
}
