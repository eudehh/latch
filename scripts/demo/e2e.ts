import { mkdir, readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { ComputeBudgetProgram, Connection, Keypair, LAMPORTS_PER_SOL, PublicKey, SystemProgram, Transaction, sendAndConfirmTransaction } from "@solana/web3.js";
import { createMint, getAccount, getAssociatedTokenAddressSync, getOrCreateAssociatedTokenAccount, mintTo } from "@solana/spl-token";
import { Veto, findRequestPda, keypairSigner } from "@veto/sdk";
import { chromium, type BrowserContext, type Page } from "playwright-core";

const usage = "pnpm --filter @veto/demo e2e [--app http://localhost:3217] [--rpc http://127.0.0.1:8899] [--keys <dir>] [--shots <dir>] [--headed] [--deposit 500] [--delayed 100] [--timelock \"1 hour\"]";
const DECIMALS = 6;
const UNIT = 10n ** BigInt(DECIMALS);
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const { values } = parseArgs({
  options: {
    app: { type: "string", default: "http://localhost:3217" },
    rpc: { type: "string", default: "http://127.0.0.1:8899" },
    keys: { type: "string", default: join(homedir(), ".config", "latch-demo") },
    shots: { type: "string", default: "e2e-shots" },
    headed: { type: "boolean", default: false },
    deposit: { type: "string", default: "500" },
    delayed: { type: "string", default: "100" },
    timelock: { type: "string", default: "1 hour" },
    help: { type: "boolean", short: "h" },
  },
});

const connection = new Connection(values.rpc, "confirmed");
const INSTANT = 50n;
const DEPOSIT = BigInt(values.deposit);
const DELAYED = BigInt(values.delayed);
const localnet = ["localhost", "127.0.0.1"].includes(new URL(values.rpc).hostname);
/** Devnet confirms slower and its public RPC throttles, so every wait gets more room there. */
const WAIT_MS = localnet ? 30_000 : 90_000;
let funder: Keypair | null = null;
let shot = 0;
const pages: Page[] = [];

async function main(): Promise<void> {
  if (values.help) return console.log(usage);
  const host = new URL(values.app).hostname;
  if (!["localhost", "127.0.0.1"].includes(host)) throw new Error("The test wallet only runs against a local app.");
  await mkdir(values.shots, { recursive: true });

  const key = (name: string) => loadKeypair(join(values.keys, `${name}.json`));
  const [mintAuthority, mintKey, savings, safe, watchtower, demoOwner] = await Promise.all(
    ["mint-authority", "mint", "savings", "safe", "watchtower", "owner"].map(key),
  );
  // Off localnet there is no airdrop to lean on: the demo owner wallet pays for every other key.
  funder = demoOwner!;
  // A fresh owner per run, so every run starts without a vault on the same validator.
  const owner = Keypair.generate();
  const mint = await prepare(owner, mintAuthority!, mintKey!);
  await fund(watchtower!.publicKey, 0.2);
  console.log(`mint ${mint.toBase58()} (NEXT_PUBLIC_VETO_MINT must match)`);

  const browser = await chromium.launch({ executablePath: CHROME, headless: !values.headed });
  try {
    const ownerCtx = await walletContext(browser, owner, "Latch Test Owner");
    const guardianCtx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    for (const ctx of [ownerCtx, guardianCtx]) ctx.setDefaultTimeout(WAIT_MS);
    const app = await ownerCtx.newPage();
    const guardianPage = await guardianCtx.newPage();
    pages.push(app, guardianPage);
    app.on("pageerror", (e) => console.log(`[app] ${e.message}`));
    app.on("console", (m) => ["error", "warning"].includes(m.type()) && console.log(`[app:${m.type()}] ${m.text().slice(0, 300)}`));

    await step("guardian opens the guardian app", async () => {
      await guardianPage.goto(`${values.app}/guardian`);
      await guardianPage.waitForFunction(() => localStorage.getItem("veto.guardian.key.v1"));
      await snap(guardianPage, "guardian-home");
    });
    const guardian = await guardianAddress(guardianPage);
    await fund(guardian, 0.05);

    await step("owner connects the wallet", async () => {
      await app.goto(`${values.app}/app`);
      await app.getByRole("button", { name: "Connect wallet" }).first().click();
      await app.getByRole("button", { name: /Latch Test Owner/ }).click();
      await app.getByRole("button", { name: /Create vault/ }).first().waitFor();
      await snap(app, "connected");
    });

    await step("owner fills the four-step wizard", async () => {
      await app.getByRole("button", { name: /Create vault/ }).first().click();
      await app.getByLabel("Guardian address").fill(guardian.toBase58());
      await snap(app, "wizard-guardian");
      await app.getByRole("button", { name: "Continue" }).click();
      await app.getByRole("radio", { name: "100" }).click();
      await app.getByRole("radio", { name: values.timelock }).click();
      await snap(app, "wizard-rules");
      await app.getByRole("button", { name: "Continue" }).click();
      await app.getByLabel("Safe address").fill(safe!.publicKey.toBase58());
      await app.getByRole("button", { name: "Add destination" }).click();
      await snap(app, "wizard-safety-add");
      await fillTrusted(app, savings!.publicKey.toBase58());
      await snap(app, "wizard-safety");
      await app.getByRole("button", { name: "Continue" }).click();
      await snap(app, "wizard-review");
      await app.getByRole("button", { name: "Create and send to guardian" }).click();
    });

    await cosign(app, guardianPage, "create");
    const veto = new Veto(connection);
    await until(async () => (await veto.accounts.fetchVaultFor(owner.publicKey, mint)) !== null, "vault exists on chain");
    const vault = await veto.accounts.fetchVaultFor(owner.publicKey, mint);
    expect(vault!.guardian.equals(guardian) && vault!.watchtower !== null, "guardian and watchtower are set on chain");
    const vaultBalance = async () => (await getAccount(connection, vault!.tokenAccount)).amount;
    const savingsBefore = await tokenBalance(savings!.publicKey, mint);
    const safeBefore = await tokenBalance(safe!.publicKey, mint);
    const vaultState = async () => (await veto.accounts.fetchVault(vault!.address))!;

    await step(`owner deposits ${DEPOSIT}`, async () => {
      await app.getByRole("button", { name: "Deposit", exact: true }).click();
      await app.getByLabel(/^Amount/).fill(String(DEPOSIT));
      await snap(app, "deposit");
      await app.getByRole("button", { name: "Deposit into vault" }).click();
      await until(async () => (await vaultBalance()) === DEPOSIT * UNIT, "vault holds the deposit");
      await snap(app, "deposited");
    });

    await step("instant withdrawal of 50 to the trusted savings wallet", async () => {
      await withdraw(app, savings!.publicKey.toBase58(), String(INSTANT), "Withdraw now");
      await until(async () => (await tokenBalance(savings!.publicKey, mint)) - savingsBefore === INSTANT * UNIT, "savings received the instant amount");
      expect((await vaultBalance()) === (DEPOSIT - INSTANT) * UNIT, "vault holds the rest");
    });

    await step("withdrawal above the remaining limit becomes a delayed request", async () => {
      await withdraw(app, savings!.publicKey.toBase58(), String(DELAYED), "Request withdrawal");
      await until(async () => (await vaultState()).nextRequestNonce === 1n, "request opened on chain");
      expect((await vaultBalance()) === (DEPOSIT - INSTANT) * UNIT, "nothing left the vault yet");
      await app.goto(`${values.app}/app/requests`);
      await app.getByText(`${DELAYED}.00 USDC-dev`).first().waitFor();
      await snap(app, "requests");
    });

    await step("guardian approves the request from the guardian console", async () => {
      await guardianPage.goto(`${values.app}/guardian`);
      await guardianPage.getByRole("button", { name: "Approve", exact: true }).first().click();
      await snap(guardianPage, "guardian-approve");
      await guardianPage.getByRole("dialog").getByRole("button", { name: "Approve withdrawal" }).click();
      const request = findRequestPda(vault!.address, 0n);
      await until(async () => (await veto.accounts.fetchRequest(request))?.status === "approved", "request approved on chain");
      await snap(guardianPage, "guardian-approved");
    });

    const attacker = Keypair.generate();
    await step("stolen key: attacker requests the free balance, watchtower freezes the vault", async () => {
      const started = Date.now();
      await veto.requestWithdrawal(vault!.address, keypairSigner(owner), attackerAccount(attacker.publicKey, mint), (DEPOSIT - INSTANT - DELAYED) * UNIT).catch(async () => {
        await getOrCreateAssociatedTokenAccount(connection, owner, mint, attacker.publicKey);
        await veto.requestWithdrawal(vault!.address, keypairSigner(owner), attackerAccount(attacker.publicKey, mint), (DEPOSIT - INSTANT - DELAYED) * UNIT);
      });
      await until(async () => (await vaultState()).status === "frozen", "vault frozen by the watchtower");
      console.log(`     frozen ${Date.now() - started} ms after the attack request`);
      await app.goto(`${values.app}/app`);
      await app.getByText(/frozen/i).first().waitFor();
      await snap(app, "frozen");
    });

    await step("owner cannot withdraw while frozen", async () => {
      const error = await veto.requestWithdrawal(vault!.address, keypairSigner(owner), attackerAccount(attacker.publicKey, mint), 1n * UNIT).then(
        () => null,
        (err: unknown) => String(err),
      );
      expect(error?.includes("VaultFrozen") ?? false, `program rejects withdrawals from a frozen vault (got ${error})`);
    });

    await step("guardian rescues everything to the safe address", async () => {
      await guardianPage.goto(`${values.app}/guardian`);
      await guardianPage.getByRole("button", { name: "Rescue to safe address" }).click();
      await snap(guardianPage, "guardian-rescue");
      await guardianPage.getByRole("dialog").getByRole("button", { name: /^Rescue/ }).click();
      await until(async () => (await tokenBalance(safe!.publicKey, mint)) - safeBefore === (DEPOSIT - INSTANT) * UNIT, "safe address received everything left");
      expect((await vaultBalance()) === 0n, "vault is empty");
      expect((await tokenBalance(attacker.publicKey, mint)) === 0n, "attacker received nothing");
      await snap(guardianPage, "guardian-rescued");
    });

    await step("activity shows the history", async () => {
      await app.goto(`${values.app}/app/activity`);
      await app.getByText(/rescue/i).first().waitFor();
      await snap(app, "activity");
      await app.goto(`${values.app}/app/developers`);
      await app.getByText("Program ID").waitFor();
      await snap(app, "developers");
    });
    console.log("ALL PASSED");
  } finally {
    await browser.close();
  }
}

async function cosign(app: Page, guardianPage: Page, name: string): Promise<void> {
  await step(`${name}: owner signs, guardian co-signs`, async () => {
    await app.getByRole("button", { name: "Sign with wallet" }).click();
    const link = await app.getByLabel("Guardian signing link").inputValue();
    await snap(app, `${name}-link`);
    await guardianPage.goto(link);
    await snap(guardianPage, `${name}-guardian-review`);
    await guardianPage.getByRole("button", { name: "Sign and submit" }).click();
    await app.getByLabel("Guardian signing link").waitFor({ state: "detached" });
    await snap(app, `${name}-done`);
  });
}

async function withdraw(app: Page, destination: string, amount: string, action: string): Promise<void> {
  await app.goto(`${values.app}/app`);
  await app.getByRole("button", { name: "Withdraw", exact: true }).click();
  await app.getByLabel("Destination wallet").fill(destination);
  await app.getByLabel("Amount").fill(amount);
  await snap(app, `withdraw-${amount}`);
  await app.getByRole("button", { name: action }).click();
}

function attackerAccount(wallet: PublicKey, mint: PublicKey): PublicKey {
  return getAssociatedTokenAddressSync(mint, wallet);
}

function expect(condition: boolean, what: string): void {
  if (!condition) throw new Error(`expected: ${what}`);
}

async function until(check: () => Promise<boolean>, what: string, timeoutMs = WAIT_MS): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await check().catch(() => false)) return;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`timed out waiting: ${what}`);
}

async function fillTrusted(app: Page, address: string): Promise<void> {
  await app.getByLabel("Destination 1 label (optional)").fill("Savings");
  await app.getByLabel("Destination 1 address").fill(address);
}

async function guardianAddress(page: Page): Promise<PublicKey> {
  const raw = await page.evaluate(() => localStorage.getItem("veto.guardian.key.v1"));
  return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(raw!) as number[])).publicKey;
}

/** Registers a Wallet Standard wallet whose signatures are made here, in Node: the key never enters the page. */
async function walletContext(browser: import("playwright-core").Browser, keypair: Keypair, name: string): Promise<BrowserContext> {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.exposeFunction("__latchSign", (bytes: number[]) => {
    const tx = Transaction.from(Buffer.from(bytes));
    // Phantom adds these to an unsigned transaction; the guardian must still accept it.
    tx.instructions.unshift(ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 1000 }), ComputeBudgetProgram.setComputeUnitLimit({ units: 300_000 }));
    tx.partialSign(keypair);
    return Array.from(tx.serialize({ requireAllSignatures: false, verifySignatures: false }));
  });
  const args = { name, address: keypair.publicKey.toBase58(), publicKey: Array.from(keypair.publicKey.toBytes()) };
  // A string, not a function: tsx injects helpers (`__name`) that do not exist inside the page.
  await ctx.addInitScript({ content: `(${TEST_WALLET_SOURCE})(${JSON.stringify(args)});` });
  return ctx;
}

const TEST_WALLET_SOURCE = `function ({ name, address, publicKey }) {
  const chains = ["solana:localnet", "solana:devnet"];
  const account = { address, publicKey: new Uint8Array(publicKey), chains, features: ["solana:signTransaction"], label: name };
  const listeners = [];
  const setAccounts = (accounts) => {
    wallet.accounts = accounts;
    listeners.forEach((listener) => listener({ accounts }));
    return { accounts };
  };
  const wallet = {
    version: "1.0.0",
    name,
    icon: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxIDEiLz4=",
    chains,
    accounts: [],
    features: {
      "standard:connect": { version: "1.0.0", connect: async () => setAccounts([account]) },
      "standard:disconnect": { version: "1.0.0", disconnect: async () => { setAccounts([]); } },
      "standard:events": {
        version: "1.0.0",
        on: (event, listener) => {
          listeners.push(listener);
          return () => listeners.splice(listeners.indexOf(listener), 1);
        },
      },
      "solana:signTransaction": {
        version: "1.0.0",
        supportedTransactionVersions: ["legacy", 0],
        signTransaction: (...inputs) =>
          Promise.all(inputs.map(async (input) => ({ signedTransaction: new Uint8Array(await window.__latchSign(Array.from(input.transaction))) }))),
      },
    },
  };
  const register = (api) => api.register(wallet);
  window.addEventListener("wallet-standard:app-ready", (event) => register(event.detail));
  window.dispatchEvent(new CustomEvent("wallet-standard:register-wallet", { detail: register }));
}`;

async function prepare(owner: Keypair, mintAuthority: Keypair, mintKey: Keypair): Promise<PublicKey> {
  await fund(owner.publicKey, 0.3);
  await fund(mintAuthority.publicKey, 0.05);
  const existing = await connection.getAccountInfo(mintKey.publicKey);
  const mint = existing ? mintKey.publicKey : await createMint(connection, mintAuthority, mintAuthority.publicKey, null, DECIMALS, mintKey);
  const tokens = await getOrCreateAssociatedTokenAccount(connection, owner, mint, owner.publicKey);
  const target = 1000n * UNIT;
  if (tokens.amount < target) await mintTo(connection, mintAuthority, mint, tokens.address, mintAuthority, target - tokens.amount);
  return mint;
}

async function tokenBalance(wallet: PublicKey, mint: PublicKey): Promise<bigint> {
  try {
    return (await getAccount(connection, getAssociatedTokenAddressSync(mint, wallet))).amount;
  } catch {
    return 0n;
  }
}

async function fund(to: PublicKey, sol: number): Promise<void> {
  const target = Math.round(sol * LAMPORTS_PER_SOL);
  const balance = await connection.getBalance(to);
  if (balance >= target) return;
  if (localnet) {
    const signature = await connection.requestAirdrop(to, target - balance);
    await connection.confirmTransaction({ signature, ...(await connection.getLatestBlockhash()) }, "confirmed");
    return;
  }
  if (!funder) throw new Error("No funder wallet loaded.");
  const tx = new Transaction().add(SystemProgram.transfer({ fromPubkey: funder.publicKey, toPubkey: to, lamports: target - balance }));
  await sendAndConfirmTransaction(connection, tx, [funder], { commitment: "confirmed" });
}

async function step(name: string, run: () => Promise<void>): Promise<void> {
  const started = Date.now();
  try {
    await run();
    console.log(`PASS ${name} (${Date.now() - started} ms)`);
  } catch (error) {
    console.log(`FAIL ${name}`);
    for (const [index, page] of pages.entries()) await snap(page, `fail-${index}`).catch(() => {});
    throw error;
  }
}

async function snap(page: Page, name: string): Promise<void> {
  shot += 1;
  await page.screenshot({ path: join(values.shots, `${String(shot).padStart(2, "0")}-${name}.png`), fullPage: true });
}

async function loadKeypair(path: string): Promise<Keypair> {
  return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(await readFile(path, "utf8")) as number[]));
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
