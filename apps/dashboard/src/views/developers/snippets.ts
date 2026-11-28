import type { Cluster } from "@/contracts/models";

export type SnippetId = "sdk" | "stolen-key" | "watchtower";

export interface SnippetInput {
  programId: string;
  cluster: Cluster;
  mint: string | null;
  mintSymbol: string;
  mintDecimals: number;
  watchtowerUrl: string;
}

const PUBLIC_RPC: Record<Cluster, string> = {
  devnet: 'clusterApiUrl("devnet")',
  localnet: '"http://127.0.0.1:8899"',
};

function units(whole: number, decimals: number): string {
  return `${(BigInt(whole) * 10n ** BigInt(decimals)).toString()}n`;
}

function sdkSnippet(input: SnippetInput): string {
  const mint = input.mint ?? "<MINT_ADDRESS>";
  return `// pnpm add @veto/sdk @solana/web3.js   (packages keep the code name "veto")
import { Connection, PublicKey, clusterApiUrl } from "@solana/web3.js";
import { Veto, VETO_PROGRAM_ID } from "@veto/sdk";

const connection = new Connection(${PUBLIC_RPC[input.cluster]}, "confirmed");
const veto = new Veto(connection);
VETO_PROGRAM_ID.toBase58(); // ${input.programId}

const mint = new PublicKey("${mint}"); // ${input.mintSymbol}, ${input.mintDecimals} decimals

// owner and guardian are TransactionSigners: any Wallet Standard wallet, or keypairSigner(keypair).
const { vault } = await veto.createVault(
  {
    mint,
    safeAddress: new PublicKey("<SAFE_ADDRESS>"),
    dailyLimit: ${units(250, input.mintDecimals)}, // 250 ${input.mintSymbol} per day
    delaySeconds: 86_400,
    mode: "strict",
    trustedAddresses: [new PublicKey("<TRUSTED_ADDRESS>")],
  },
  owner,
  guardian,
);

await veto.deposit(vault, owner, ownerTokenAccount, ${units(100, input.mintDecimals)});`;
}

function stolenKeySnippet(input: SnippetInput): string {
  return `import { VetoError, parseVetoError } from "@veto/sdk";

const asVetoError = (err: unknown) => (err instanceof VetoError ? err : parseVetoError(err));

// The attacker holds the owner key and tries to drain to their own address.
try {
  await veto.withdrawTrusted(vault, stolenOwner, attacker, ${units(1_000, input.mintDecimals)});
} catch (err) {
  asVetoError(err)?.errorName; // "UntrustedDestination"
}

// The guardian or watchtower froze the vault: no new withdrawal can start.
try {
  await veto.requestWithdrawal(vault.address, stolenOwner, attacker, ${units(1_000, input.mintDecimals)});
} catch (err) {
  asVetoError(err)?.errorName; // "VaultFrozen"
}`;
}

function watchtowerSnippet(input: SnippetInput): string {
  return `curl -s ${input.watchtowerUrl}/healthz
# {"ok":true,"checkpoint":<slot or null>}

curl -s ${input.watchtowerUrl}/metrics
# counters and latencies only: no keys, no config`;
}

export function buildSnippets(input: SnippetInput): Record<SnippetId, string> {
  return {
    sdk: sdkSnippet(input),
    "stolen-key": stolenKeySnippet(input),
    watchtower: watchtowerSnippet(input),
  };
}

export function absoluteUrl(url: string, origin: string): string {
  return url.startsWith("/") ? `${origin}${url}` : url;
}
