// Devnet smoke test: proves the deployed program works end to end through the
// SDK. Owner, guardian, watchtower and every destination are throwaway
// in-memory keys; only the payer (who is also the demo mint's authority) is
// read from disk, and leftover SOL is returned to it at the end.

import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import {
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
  sendAndConfirmTransaction,
} from "@solana/web3.js";
import { createAccount, getAccount, mintTo } from "@solana/spl-token";
import { Veto, VETO_PROGRAM_ID, VetoError, keypairSigner } from "@veto/sdk";

const ONE = 1_000_000n;
const usage = "pnpm --filter @veto/demo smoke --rpc <url> --mint <mint> [--payer <keypair.json>]";

class SmokeError extends Error {}

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: { rpc: { type: "string" }, mint: { type: "string" }, payer: { type: "string" } },
  });
  if (!values.rpc || !values.mint) throw new SmokeError(usage);
  const cluster = values.rpc.includes("devnet") ? "devnet" : "custom";
  const link = (sig: string) => `https://explorer.solana.com/tx/${sig}?cluster=${cluster}`;

  const connection = new Connection(values.rpc, "confirmed");
  const veto = new Veto(connection);
  const mint = new PublicKey(values.mint);
  const payerKp = await readKeypair(values.payer ?? resolve(homedir(), ".config/solana/id.json"));
  const payer = keypairSigner(payerKp);

  const ownerKp = Keypair.generate();
  const guardianKp = Keypair.generate();
  const watchtowerKp = Keypair.generate();
  const owner = keypairSigner(ownerKp);
  const guardian = keypairSigner(guardianKp);
  const safeWallet = Keypair.generate().publicKey;
  const trustedWallet = Keypair.generate().publicKey;
  const attackerWallet = Keypair.generate().publicKey;

  const tokens = (wallet: PublicKey) =>
    createAccount(connection, payerKp, mint, wallet, Keypair.generate(), { commitment: "confirmed" });
  const balance = async (account: PublicKey) => (await getAccount(connection, account, "confirmed")).amount;

  let passed = 0;
  const step = (label: string, sig?: string) => {
    passed += 1;
    console.log(`  ✓ ${label}${sig ? `\n    ${link(sig)}` : ""}`);
  };
  const expectError = async (label: string, name: string, attempt: () => Promise<unknown>) => {
    const err = await attempt().then(() => null, (e: unknown) => e);
    if (!(err instanceof VetoError) || err.errorName !== name) {
      throw new SmokeError(`${label}: expected ${name}, got ${err instanceof VetoError ? err.errorName : "success"}`);
    }
    step(`${label} → rejected with ${name}`);
  };

  console.log(`Veto devnet smoke test | program ${VETO_PROGRAM_ID.toBase58()}`);
  console.log(`owner ${ownerKp.publicKey.toBase58()} | guardian ${guardianKp.publicKey.toBase58()}`);

  // Owner pays the vault's rent; guardian and watchtower only sign.
  await sendAndConfirmTransaction(connection, new Transaction().add(
    SystemProgram.transfer({ fromPubkey: payerKp.publicKey, toPubkey: ownerKp.publicKey, lamports: 0.03 * LAMPORTS_PER_SOL }),
    SystemProgram.transfer({ fromPubkey: payerKp.publicKey, toPubkey: guardianKp.publicKey, lamports: 0.005 * LAMPORTS_PER_SOL }),
  ), [payerKp], { commitment: "confirmed" });

  try {
    const created = await veto.createVault({
      mint, safeAddress: safeWallet, dailyLimit: 100n * ONE, delaySeconds: 3_600, mode: "standard",
      trustedAddresses: [trustedWallet],
    }, owner, guardian);
    const vault = created.vault;
    step(`vault created (owner + guardian signed) ${vault.address.toBase58()}`, created.signature);

    const source = await tokens(ownerKp.publicKey);
    await mintTo(connection, payerKp, mint, source, payerKp, 1_000n * ONE, [], { commitment: "confirmed" });
    step("deposited 1,000 USDC-dev", (await veto.deposit(vault, owner, source, 1_000n * ONE)).signature);

    const trustedTokens = await tokens(trustedWallet);
    const attackerTokens = await tokens(attackerWallet);
    const safeTokens = await tokens(safeWallet);

    const sent = await veto.withdrawTrusted(vault, owner, trustedTokens, 40n * ONE);
    if ((await balance(trustedTokens)) !== 40n * ONE) throw new SmokeError("trusted wallet did not receive 40");
    step("instant withdrawal of 40 to a trusted wallet", sent.signature);

    await expectError("instant withdrawal to an attacker", "UntrustedDestination",
      () => veto.withdrawTrusted(vault, owner, attackerTokens, ONE));

    const authorized = await veto.authorizeWatchtower(vault, owner, guardian, watchtowerKp.publicKey);
    step("watchtower authorized (owner + guardian signed)", authorized.signature);

    await expectError("stolen owner key revokes the watchtower", "Unauthorized",
      async () => veto.send([await veto.ix.revokeWatchtower(vault, ownerKp.publicKey)], [owner]));

    const { request, signature: reqSig } = await veto.requestWithdrawal(vault.address, owner, attackerTokens, 900n * ONE);
    step("stolen owner key opens a delayed withdrawal of 900 to the attacker", reqSig);

    // The watchtower's restricted key has no SOL; the payer covers the fee.
    const froze = await veto.send([await veto.ix.freeze(vault, watchtowerKp.publicKey)], [payer, keypairSigner(watchtowerKp)]);
    step("watchtower froze the vault", froze.signature);

    await expectError("executing the attacker's request", "VaultFrozen", () => veto.executeWithdrawal(request, payer));

    const rescued = await veto.rescue(vault, guardian, safeTokens);
    const safe = await balance(safeTokens);
    if (safe !== 960n * ONE || (await balance(attackerTokens)) !== 0n) {
      throw new SmokeError(`rescue: safe holds ${safe}, attacker must hold 0`);
    }
    step("guardian rescued 960 to the safe address; attacker received 0", rescued.signature);

    console.log(`\nPASS ${passed}/${passed} on ${cluster}`);
  } finally {
    await refund(connection, [ownerKp, guardianKp], payerKp.publicKey);
  }
}

/** Returns throwaway keys' leftover SOL to the payer (fees aside). */
async function refund(connection: Connection, keys: Keypair[], to: PublicKey): Promise<void> {
  for (const kp of keys) {
    const lamports = await connection.getBalance(kp.publicKey, "confirmed");
    const fee = 5_000;
    if (lamports <= fee) continue;
    await sendAndConfirmTransaction(connection, new Transaction().add(
      SystemProgram.transfer({ fromPubkey: kp.publicKey, toPubkey: to, lamports: lamports - fee }),
    ), [kp], { commitment: "confirmed" }).catch(() => undefined);
  }
}

async function readKeypair(path: string): Promise<Keypair> {
  let key: unknown;
  try {
    key = JSON.parse(await readFile(path, "utf8"));
  } catch {
    throw new SmokeError("Cannot read --payer as a Solana keypair JSON file.");
  }
  if (!Array.isArray(key) || key.length !== 64) throw new SmokeError("--payer must be a 64-byte secret-key array.");
  return Keypair.fromSecretKey(Uint8Array.from(key as number[]));
}

void main().catch((error: unknown) => {
  // RPC errors may include credential-bearing URLs; only print our own messages.
  console.error(`FAIL ${error instanceof SmokeError ? error.message : "setup or RPC failed"}`);
  if (!(error instanceof SmokeError) && process.env.VETO_DEBUG) console.error(error);
  process.exitCode = 1;
});
