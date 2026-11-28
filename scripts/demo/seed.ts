import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { Connection, Keypair, LAMPORTS_PER_SOL, PublicKey, SystemProgram, Transaction, sendAndConfirmTransaction } from "@solana/web3.js";
import { createMint, getOrCreateAssociatedTokenAccount, mintTo } from "@solana/spl-token";
import { Veto, keypairSigner } from "@veto/sdk";

const usage = "pnpm --filter @veto/demo seed --rpc <url> [--keys <dir>] [--mint <mint>] [--amount 1000]";
const DECIMALS = 6;
const UNIT = 10n ** BigInt(DECIMALS);

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      rpc: { type: "string" },
      keys: { type: "string", default: join(homedir(), ".config", "latch-demo") },
      mint: { type: "string" },
      amount: { type: "string", default: "1000" },
      help: { type: "boolean", short: "h" },
    },
  });
  if (values.help || !values.rpc) {
    console.log(usage);
    return;
  }

  const connection = new Connection(values.rpc, "confirmed");
  const key = (name: string) => loadKeypair(join(values.keys, `${name}.json`));
  const [owner, guardian, watchtower, savings, safe, mintAuthority] = await Promise.all(
    ["owner", "guardian", "watchtower", "savings", "safe", "mint-authority"].map(key),
  ) as [Keypair, Keypair, Keypair, Keypair, Keypair, Keypair];

  for (const wallet of [guardian, watchtower, mintAuthority]) await topUp(connection, owner, wallet.publicKey, 0.2);

  const mint = values.mint
    ? new PublicKey(values.mint)
    : await createMint(connection, mintAuthority, mintAuthority.publicKey, null, DECIMALS);
  const ownerTokens = await getOrCreateAssociatedTokenAccount(connection, owner, mint, owner.publicKey);
  for (const wallet of [savings, safe]) await getOrCreateAssociatedTokenAccount(connection, owner, mint, wallet.publicKey);
  const amount = BigInt(values.amount) * UNIT;
  if (!values.mint) await mintTo(connection, mintAuthority, mint, ownerTokens.address, mintAuthority, amount);

  const veto = new Veto(connection);
  const existing = await veto.accounts.fetchVaultFor(owner.publicKey, mint);
  const vault = existing ?? (await veto.createVault(
    {
      mint,
      safeAddress: safe.publicKey,
      dailyLimit: 100n * UNIT,
      delaySeconds: 86_400,
      mode: "strict",
      trustedAddresses: [savings.publicKey],
    },
    keypairSigner(owner),
    keypairSigner(guardian),
  )).vault;
  if (!existing) {
    await veto.deposit(vault, keypairSigner(owner), ownerTokens.address, amount);
    await veto.authorizeWatchtower(vault, keypairSigner(owner), keypairSigner(guardian), watchtower.publicKey);
  }

  console.log(`mint=${mint.toBase58()}`);
  console.log(`vault=${vault.address.toBase58()}`);
  console.log(`owner=${owner.publicKey.toBase58()} guardian=${guardian.publicKey.toBase58()} watchtower=${watchtower.publicKey.toBase58()}`);
  console.log(`trusted savings=${savings.publicKey.toBase58()} safe=${safe.publicKey.toBase58()}`);
}

async function loadKeypair(path: string): Promise<Keypair> {
  return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(await readFile(path, "utf8")) as number[]));
}

async function topUp(connection: Connection, payer: Keypair, to: PublicKey, sol: number): Promise<void> {
  const target = sol * LAMPORTS_PER_SOL;
  const balance = await connection.getBalance(to);
  if (balance >= target) return;
  const tx = new Transaction().add(SystemProgram.transfer({ fromPubkey: payer.publicKey, toPubkey: to, lamports: target - balance }));
  await sendAndConfirmTransaction(connection, tx, [payer]);
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  // The RPC websocket used for confirmations keeps the event loop alive.
  .finally(() => setTimeout(() => process.exit(), 100));
