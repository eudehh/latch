import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import { Veto, findRequestPda, keypairSigner } from "@veto/sdk";

const usage = "pnpm --filter @veto/demo reset --rpc <url> --mint <mint> [--keys <dir>]";

/** Puts the demo vault back to "active, no open requests" between video takes. Funds stay where they are. */
async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      rpc: { type: "string" },
      mint: { type: "string" },
      keys: { type: "string", default: join(homedir(), ".config", "latch-demo") },
      help: { type: "boolean", short: "h" },
    },
  });
  if (values.help || !values.rpc || !values.mint) return console.log(usage);

  const [owner, guardian] = await Promise.all(["owner", "guardian"].map((name) => loadKeypair(join(values.keys!, `${name}.json`))));
  const veto = new Veto(new Connection(values.rpc, "confirmed"));
  const vault = await veto.accounts.fetchVaultFor(owner!.publicKey, new PublicKey(values.mint));
  if (!vault) throw new Error("No vault for the demo owner and this mint.");

  for (let nonce = 0n; nonce < vault.nextRequestNonce; nonce++) {
    const address = findRequestPda(vault.address, nonce);
    if (!(await veto.accounts.fetchRequest(address))) continue;
    await veto.cancelWithdrawal(vault, keypairSigner(guardian!), address);
    console.log(`cancelled request ${nonce}`);
  }
  if (vault.status === "frozen") {
    await veto.unfreeze(vault, keypairSigner(guardian!));
    console.log("unfrozen");
  }
  const after = await veto.accounts.fetchVault(vault.address);
  console.log(`vault=${vault.address.toBase58()} status=${after?.status} outstanding=${after?.outstanding}`);
}

async function loadKeypair(path: string): Promise<Keypair> {
  return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(await readFile(path, "utf8")) as number[]));
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  // The RPC websocket used for confirmations keeps the event loop alive.
  .finally(() => setTimeout(() => process.exit(), 100));
