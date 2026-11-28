import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import {
  createAssociatedTokenAccountIdempotentInstruction,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import { Veto, VETO_PROGRAM_ID, keypairSigner } from "@veto/sdk";
import { DemoError, playAttack, report } from "./scenario.js";

const usage = "pnpm tsx scripts/demo/attack.ts --owner <keypair.json> --rpc <url> --mint <mint> [--attacker <pubkey>]";

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      owner: { type: "string" },
      rpc: { type: "string" },
      mint: { type: "string" },
      attacker: { type: "string" },
      help: { type: "boolean", short: "h" },
    },
  });
  if (values.help) {
    console.log(usage);
    return;
  }
  if (!values.owner || !values.rpc || !values.mint) throw new DemoError(usage);
  let endpoint: URL;
  try {
    endpoint = new URL(values.rpc);
  } catch {
    throw new DemoError("--rpc must be an HTTP or HTTPS URL.");
  }
  if (endpoint.protocol !== "http:" && endpoint.protocol !== "https:") {
    throw new DemoError("--rpc must be an HTTP or HTTPS URL.");
  }

  const mint = publicKey(values.mint, "--mint");
  const attacker = values.attacker
    ? publicKey(values.attacker, "--attacker")
    : Keypair.generate().publicKey;
  const owner = keypairSigner(await readOwner(values.owner));
  const connection = new Connection(endpoint.href, "confirmed");
  const veto = new Veto(connection);
  const vault = await veto.accounts.fetchVaultFor(owner.publicKey, mint);
  if (!vault) throw new DemoError("No vault exists for this owner and mint on the selected RPC.");
  if (vault.status !== "active") throw new DemoError("Unfreeze the demo vault with the guardian before recording.");
  if (vault.trusted.some((address) => address.equals(attacker))) {
    throw new DemoError("Choose an attacker wallet that is not trusted by this vault.");
  }
  if (attacker.equals(owner.publicKey) || attacker.equals(vault.guardian) || attacker.equals(vault.policy.safeAddress)) {
    throw new DemoError("Choose an attacker wallet distinct from the owner, guardian and safe address.");
  }

  const destination = getAssociatedTokenAddressSync(mint, attacker, true);
  console.log(`LATCH | Stolen owner seed | program=${VETO_PROGRAM_ID.toBase58()}`);
  console.log(`owner=${owner.publicKey.toBase58()} | vault=${vault.address.toBase58()}`);
  console.log(`attacker=${attacker.toBase58()} | token account=${destination.toBase58()}`);
  console.log(`watchtower=${vault.watchtower?.toBase58() ?? "not authorized"} | mode=${vault.policy.mode}`);

  const freeBalance = async (): Promise<bigint> => {
    const current = await veto.accounts.fetchVault(vault.address);
    if (!current) throw new DemoError("Vault no longer exists.");
    const balance = await connection.getTokenAccountBalance(current.tokenAccount, "confirmed");
    const free = BigInt(balance.value.amount) - current.outstanding;
    if (free <= 0n) throw new DemoError("Fund the vault or cancel existing requests: no free balance remains.");
    return free;
  };

  await freeBalance();
  await veto.send([
    createAssociatedTokenAccountIdempotentInstruction(owner.publicKey, destination, attacker, mint),
  ], [owner]);

  const observedFreeze = await playAttack({
    withdrawTrusted: async () => veto.withdrawTrusted(vault, owner, destination, await freeBalance()),
    revokeWatchtower: async () => veto.send([
      await veto.ix.revokeWatchtower(vault, owner.publicKey),
    ], [owner]),
    requestWithdrawal: async () => {
      const amount = await freeBalance();
      const result = await veto.requestWithdrawal(vault.address, owner, destination, amount);
      const request = await veto.accounts.fetchRequest(result.request);
      if (!request) throw new DemoError(`Confirmed request ${result.request.toBase58()} is no longer readable.`);
      return { address: result.request.toBase58(), executableAt: request.executableAt, amount };
    },
    readFrozen: async () => {
      const current = await veto.accounts.fetchVault(vault.address);
      if (!current) throw new DemoError("Vault no longer exists.");
      return current.status === "frozen";
    },
    executeWithdrawal: (request) => veto.executeWithdrawal(new PublicKey(request), owner),
    wait: () => new Promise((resolve) => setTimeout(resolve, 5_000)),
  });
  if (!observedFreeze) process.exitCode = 1;
}

function publicKey(value: string, flag: string): PublicKey {
  try {
    return new PublicKey(value);
  } catch {
    throw new DemoError(`${flag} must be a valid Solana public key.`);
  }
}

async function readOwner(path: string): Promise<Keypair> {
  let key: unknown;
  try {
    key = JSON.parse(await readFile(path, "utf8"));
  } catch {
    throw new DemoError("Cannot read --owner as a Solana keypair JSON file.");
  }
  if (!Array.isArray(key) || key.length !== 64 || !key.every((byte: unknown) => (
    typeof byte === "number" && Number.isInteger(byte) && byte >= 0 && byte <= 255
  ))) throw new DemoError("--owner must contain a 64-byte Solana secret-key array.");
  try {
    return Keypair.fromSecretKey(Uint8Array.from(key));
  } catch {
    throw new DemoError("--owner contains an invalid Solana keypair.");
  }
}

void main().catch((error: unknown) => {
  // RPC errors may include credential-bearing URLs; never dump their messages or stacks.
  const message = error instanceof DemoError
    ? error.message.replaceAll(/[\r\n\u001b]/g, " ")
    : "Setup or RPC failed. Check endpoint connectivity, program deployment and owner SOL for fees/rent.";
  report(false, message);
  process.exitCode = 1;
})
  // The RPC websocket used for confirmations keeps the event loop alive after the last step.
  .finally(() => setTimeout(() => process.exit(), 100));
