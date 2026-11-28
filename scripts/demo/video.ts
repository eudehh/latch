//! Drives the demo for the video. The owner approves in a real Phantom; this script never touches extension pages.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { Connection, Keypair, LAMPORTS_PER_SOL, PublicKey, SystemProgram, Transaction, sendAndConfirmTransaction } from "@solana/web3.js";
import { getAccount, getAssociatedTokenAddressSync, getOrCreateAssociatedTokenAccount, mintTo } from "@solana/spl-token";
import { Veto, findRequestPda } from "@veto/sdk";
import { chromium, type Page } from "playwright-core";

const { values } = parseArgs({
  options: {
    owner: { type: "string" },
    cdp: { type: "string" },
    app: { type: "string", default: "http://localhost:3217" },
    rpc: { type: "string" },
    out: { type: "string" },
    go: { type: "string" },
  },
});
if (!values.rpc || !values.out) throw new Error("--rpc and --out are required");
const APP = values.app!;
const KEYS = join(homedir(), ".config", "latch-demo");
const DEVNET = "EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG";
const MINT = new PublicKey("274taBRjCiKgJJBxuuDout9PKPVWkx4qw3QhwUgLU8dk");
const UNIT = 1_000_000n;
const HUMAN_MS = 180_000;
const connection = new Connection(values.rpc, "confirmed");
const veto = new Veto(connection);
const load = (p: string) => Keypair.fromSecretKey(Uint8Array.from(JSON.parse(readFileSync(p, "utf8")) as number[]));
const key = (n: string) => load(join(KEYS, `${n}.json`));
const funder = key("owner");
const marks: { scene: string; at: number }[] = [];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const mark = (scene: string) => {
  marks.push({ scene, at: Date.now() });
  writeFileSync(join(values.out!, "marks.json"), JSON.stringify(marks, null, 1));
  console.log(`[${new Date().toLocaleTimeString("pt-BR")}] ${scene}`);
};

const CURSOR = `(() => {
  if (window.top !== window) return;
  const start = () => {
    const c = document.createElement("div");
    c.innerHTML = '<svg width="26" height="26" viewBox="0 0 24 24"><path d="M4 2l15 11-7 1.2L8.6 21z" fill="#010110" stroke="#fff" stroke-width="1.6"/></svg>';
    c.style.cssText = "position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;transition:transform 60ms linear;transform:translate(-60px,-60px)";
    c.setAttribute("popover", "manual");
    c.style.cssText += ";margin:0;border:0;padding:0;background:none;overflow:visible;inset:0 auto auto 0";
    document.documentElement.appendChild(c);
    const top = () => { try { c.hidePopover(); } catch {} try { c.showPopover(); } catch {} };
    top();
    addEventListener("mousemove", (e) => { c.style.transform = "translate(" + e.clientX + "px," + e.clientY + "px)"; }, true);
    addEventListener("mousedown", () => { top(); c.firstChild.style.scale = "0.8"; setTimeout(() => (c.firstChild.style.scale = "1"), 160); }, true);
  };
  document.readyState === "loading" ? addEventListener("DOMContentLoaded", start) : start();
})();`;

async function until(check: () => Promise<boolean>, what: string, ms = HUMAN_MS): Promise<void> {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await check().catch(() => false)) return;
    await sleep(400);
  }
  throw new Error(`timed out: ${what}`);
}

async function click(page: Page, target: ReturnType<Page["locator"]>): Promise<void> {
  await target.waitFor();
  await target.scrollIntoViewIfNeeded();
  const box = (await target.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 22 });
  await sleep(260);
  await target.click();
  await sleep(450);
}

async function type(page: Page, target: ReturnType<Page["locator"]>, text: string): Promise<void> {
  await click(page, target);
  if (text.length > 20) await target.fill(text);
  else await target.pressSequentially(text, { delay: 60 });
  await sleep(350);
}

const balance = async (wallet: PublicKey) => getAccount(connection, getAssociatedTokenAddressSync(MINT, wallet)).then((a) => a.amount, () => 0n);

async function main(): Promise<void> {
  if ((await connection.getGenesisHash()) !== DEVNET) throw new Error("Not devnet.");
  const rehearsal = !values.owner;
  const testOwner = Keypair.generate();
  const owner = { publicKey: rehearsal ? testOwner.publicKey : new PublicKey(values.owner!) };
  if (await veto.accounts.fetchVaultFor(owner.publicKey, MINT)) throw new Error("This take already has a vault. Use another one.");
  const send = (to: PublicKey, sol: number) =>
    sendAndConfirmTransaction(connection, new Transaction().add(SystemProgram.transfer({ fromPubkey: funder.publicKey, toPubkey: to, lamports: Math.round(sol * LAMPORTS_PER_SOL) })), [funder], { commitment: "confirmed" });
  if (rehearsal) {
    await send(owner.publicKey, 0.1);
    const ata = await getOrCreateAssociatedTokenAccount(connection, funder, MINT, owner.publicKey, false, "confirmed");
    await mintTo(connection, funder, MINT, ata.address, key("mint-authority"), 1000n * UNIT, [], { commitment: "confirmed" });
  }
  const savings = key("savings").publicKey;
  const safe = key("safe").publicKey;

  // A take attaches to a Chrome the owner opened and set up, so Phantom never restarts or relocks.
  const profile = mkdtempSync(join(tmpdir(), "latch-profile-"));
  const attached = rehearsal ? null : await chromium.connectOverCDP(values.cdp!);
  const ctx = attached
    ? attached.contexts()[0]!
    : await chromium.launchPersistentContext(profile, {
        executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        headless: false,
        viewport: null,
        chromiumSandbox: true,
        ignoreDefaultArgs: ["--enable-automation"],
        args: ["--window-position=0,33", "--window-size=1470,866", "--no-default-browser-check"],
      });
  ctx.setDefaultTimeout(60_000);
  try {
    if (rehearsal) {
      const src = readFileSync(new URL("./e2e.ts", import.meta.url), "utf8").split("const TEST_WALLET_SOURCE = `")[1]!.split("}`;")[0] + "}";
      await ctx.exposeFunction("__latchSign", (bytes: number[]) => {
        const tx = Transaction.from(Buffer.from(bytes));
        tx.partialSign(testOwner);
        return Array.from(tx.serialize({ requireAllSignatures: false, verifySignatures: false }));
      });
      await ctx.addInitScript({ content: `(${src})(${JSON.stringify({ name: "Rehearsal wallet", address: owner.publicKey.toBase58(), publicKey: [...owner.publicKey.toBytes()] })});` });
    }
    await ctx.addInitScript({ content: CURSOR });
    // Only notes that a wallet window opened or closed; its contents are never read.
    ctx.on("page", (p) => {
      if (!p.url().startsWith("chrome-extension:")) return;
      console.log(`[${new Date().toLocaleTimeString("pt-BR")}] wallet window opened`);
      p.on("close", () => console.log(`[${new Date().toLocaleTimeString("pt-BR")}] wallet window closed`));
    });
    const app = await ctx.newPage();
    await app.goto(`${APP}/app`);
    const short = `${owner.publicKey.toBase58().slice(0, 4)}`;
    const connect = async () => {
      await click(app, app.getByRole("button", { name: "Connect wallet" }).first());
      const option = app.getByRole("button", { name: rehearsal ? /Rehearsal wallet/ : /Phantom/ }).first();
      if (await option.waitFor({ timeout: 8_000 }).then(() => true, () => false)) await click(app, option);
      await app.getByRole("button", { name: /Create vault/ }).first().waitFor({ timeout: HUMAN_MS });
    };

    console.log("PREP: approve the connection in Phantom");
    if (!(await app.getByRole("button", { name: /Create vault/ }).first().waitFor({ timeout: 12_000 }).then(() => true, () => false))) await connect();
    await app.getByText(new RegExp(`^${short}`)).first().waitFor({ timeout: 15_000 }).catch(() => {
      throw new Error(`Phantom is connected with another account. Select the one starting with ${short}.`);
    });

    const opening = ctx.waitForEvent("page", (p) => !p.url().startsWith("chrome-extension:"));
    await app.evaluate((url) => void (globalThis as any).open(url, "guardian", "popup,width=430,height=800,left=1010,top=60"), `${APP}/guardian`);
    const guardian = await opening;
    await guardian.waitForLoadState();
    const place = async (page: Page, left: number, top: number, width: number, height: number) => {
      const cdp = await ctx.newCDPSession(page);
      const { windowId } = await cdp.send("Browser.getWindowForTarget");
      await cdp.send("Browser.setWindowBounds", { windowId, bounds: { windowState: "normal" } });
      await cdp.send("Browser.setWindowBounds", { windowId, bounds: { left, top, width, height } });
      const { bounds } = await cdp.send("Browser.getWindowForTarget");
      await cdp.detach();
      return { windowId, ...bounds };
    };
    console.log("app", JSON.stringify(await place(app, 0, 33, 1470, 866)));
    console.log("guardian", JSON.stringify(await place(guardian, 1000, 60, 440, 810)));
    await guardian.evaluate(() => localStorage.removeItem("veto.guardian.key.v1"));
    await guardian.goto(`${APP}/guardian`);
    await guardian.waitForFunction(() => localStorage.getItem("veto.guardian.key.v1"));
    const raw = (await guardian.evaluate(() => localStorage.getItem("veto.guardian.key.v1")))!;
    if (!rehearsal) writeFileSync(join(KEYS, "video", `guardian-${short}.json`), raw, { mode: 0o600 });
    const guardianKey = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(raw) as number[])).publicKey;
    await send(guardianKey, 0.05);
    await guardian.reload();

    await app.goto(`${APP}/`);
    await app.bringToFront();
    console.log("READY");
    console.log("inner", await guardian.evaluate(() => [(globalThis as any).innerWidth, (globalThis as any).innerHeight]), await app.evaluate(() => [(globalThis as any).innerWidth, (globalThis as any).innerHeight]));
    await guardian.screenshot({ path: join(values.out!, "ready-guardian.png") });
    await app.screenshot({ path: join(values.out!, "ready-app.png") });
    if (values.go) await until(async () => existsSync(values.go!), "go signal", 1_800_000);

    mark("landing");
    await sleep(4500);
    for (const id of ["how-title", "permissions-title"]) {
      await app.evaluate((i) => (globalThis as any).document.getElementById(i)?.scrollIntoView({ behavior: "smooth", block: "start" }), id);
      await sleep(5500);
    }

    mark("connect");
    await app.goto(`${APP}/app`);
    const ready = app.getByRole("button", { name: /Create vault/ }).first();
    if (!(await ready.waitFor({ timeout: 15_000 }).then(() => true, () => false))) await connect();
    await sleep(2500);

    mark("create");
    await click(app, app.getByRole("button", { name: /Create vault/ }).first());
    await type(app, app.getByLabel("Guardian address"), guardianKey.toBase58());
    await sleep(900);
    await click(app, app.getByRole("button", { name: "Continue" }));
    await click(app, app.getByRole("radio", { name: "100" }));
    await click(app, app.getByRole("radio", { name: "24 hours" }));
    await sleep(900);
    await click(app, app.getByRole("button", { name: "Continue" }));
    await type(app, app.getByLabel("Safe address"), safe.toBase58());
    await click(app, app.getByRole("button", { name: "Add destination" }));
    await type(app, app.getByLabel("Destination 1 label (optional)"), "Savings");
    await type(app, app.getByLabel("Destination 1 address"), savings.toBase58());
    await sleep(700);
    await click(app, app.getByRole("button", { name: "Continue" }));
    await sleep(2500);
    await click(app, app.getByRole("button", { name: "Create and send to guardian" }));
    mark("sign-create");
    await click(app, app.getByRole("button", { name: "Sign with wallet" }));
    const link = app.getByLabel("Guardian signing link");
    await link.waitFor({ timeout: HUMAN_MS });
    const url = await link.inputValue();
    await sleep(1800);

    mark("guardian-cosign");
    await guardian.bringToFront();
    await guardian.goto(url);
    await sleep(1800);
    await click(guardian, guardian.getByRole("button", { name: "Sign and submit" }));
    await until(async () => (await veto.accounts.fetchVaultFor(owner.publicKey, MINT)) !== null, "vault on chain", 60_000);
    const vault = (await veto.accounts.fetchVaultFor(owner.publicKey, MINT))!;
    const held = async () => (await getAccount(connection, vault.tokenAccount)).amount;
    const state = async () => (await veto.accounts.fetchVault(vault.address))!;
    const [savingsBefore, safeBefore] = [await balance(savings), await balance(safe)];
    await sleep(1500);
    await app.bringToFront();
    const done = app.getByRole("button", { name: "Done" });
    if (await done.isVisible().catch(() => false)) await click(app, done);

    mark("deposit");
    const deposit = app.getByRole("button", { name: "Deposit", exact: true });
    await deposit.waitFor({ timeout: 30_000 });
    await sleep(1800);
    await click(app, deposit);
    await type(app, app.getByLabel(/^Amount/), "1000");
    await click(app, app.getByRole("button", { name: "Deposit into vault" }));
    await until(async () => (await held()) === 1000n * UNIT, "deposit");
    await sleep(2500);

    const withdraw = async (amount: string, action: string, to: PublicKey = savings) => {
      await app.goto(`${APP}/app`);
      await sleep(1200);
      await click(app, app.getByRole("button", { name: "Withdraw", exact: true }));
      await type(app, app.getByLabel("Destination wallet"), to.toBase58());
      await type(app, app.getByLabel("Amount"), amount);
      await sleep(1500);
      await click(app, app.getByRole("button", { name: action }));
    };
    mark("instant");
    await withdraw("50", "Withdraw now");
    await until(async () => (await balance(savings)) - savingsBefore === 50n * UNIT, "instant withdrawal");
    await sleep(2000);

    mark("delayed");
    await withdraw("300", "Request withdrawal");
    await until(async () => (await state()).nextRequestNonce === 1n, "delayed request");
    await app.goto(`${APP}/app/requests`);
    await app.getByText("300.00 USDC-dev").first().waitFor();
    await sleep(3000);

    mark("guardian-approve");
    await guardian.bringToFront();
    await guardian.goto(`${APP}/guardian`);
    await click(guardian, guardian.getByRole("button", { name: "Approve", exact: true }).first());
    await sleep(1200);
    await click(guardian, guardian.getByRole("dialog").getByRole("button", { name: "Approve withdrawal" }));
    await until(async () => (await veto.accounts.fetchRequest(findRequestPda(vault.address, 0n)))?.status === "approved", "approval", 60_000);
    await sleep(1500);
    await app.bringToFront();
    await app.goto(`${APP}/app`);
    await sleep(1800);

    mark("attack");
    const log = join(values.out!, "attack.log");
    const cmd = join(values.out!, "attack.command");
    rmSync(log, { force: true });
    writeFileSync(cmd, [
      "#!/bin/zsh",
      `cd ${JSON.stringify(new URL(".", import.meta.url).pathname)}`,
      `RPC=$(grep '^SOLANA_RPC_URL=' ../../apps/dashboard/.env.local | cut -d= -f2-)`,
      `clear`,
      // Runs inside Terminal, so it only sizes its own window: large type, centered over the app.
      `osascript -e 'tell application "Terminal"' -e 'set font size of front window to 17' -e 'set bounds of front window to {85, 130, 1385, 830}' -e 'get bounds of front window' -e 'end tell' > ${JSON.stringify(join(values.out!, "terminal.txt"))} 2>&1`,
      `WID=$(osascript -e 'tell application "Terminal" to id of front window' 2>/dev/null)`,
      `printf '\\e]0;attacker\\a'; clear`,
      `printf '\\e[1;31m# The attacker has the owner seed (rehearsal vault, devnet)\\e[0m\\n$ pnpm attack --owner stolen-seed.json --rpc $RPC --mint USDC-dev\\n\\n'`,
      `sleep 1`,
      `${JSON.stringify(process.execPath)} --import tsx attack.ts --owner ${JSON.stringify(join(KEYS, "owner.json"))} --rpc "$RPC" --mint ${MINT.toBase58()} 2>/dev/null | tee ${JSON.stringify(log)}`,
      `echo "size $(tput cols)x$(tput lines)" >> ${JSON.stringify(join(values.out!, "terminal.txt"))}`,
      `echo done >> ${JSON.stringify(log)}`,
      `for i in {1..300}; do [ -f ${JSON.stringify(join(values.out!, "end"))} ] && break; sleep 1; done`,
      `(sleep 1; osascript -e "tell application \"Terminal\" to close (every window whose id is $WID) saving no" >/dev/null 2>&1) &!`,
      "exit",
      "",
    ].join("\n"), { mode: 0o755 });
    rmSync(join(values.out!, "end"), { force: true });
    spawn("open", ["-a", "Terminal", cmd]);
    await until(async () => existsSync(log) && readFileSync(log, "utf8").endsWith("done\n"), "attack", 90_000);
    const text = readFileSync(log, "utf8");
    if (!text.includes("frozen=yes")) throw new Error("The watchtower did not freeze the vault.");
    await sleep(4000);

    mark("attack-live");
    await app.bringToFront();
    const thief = Keypair.generate().publicKey;
    await withdraw("650", "Request withdrawal", thief);
    await until(async () => (await state()).status === "frozen", "watchtower freeze");
    mark("frozen");
    await app.goto(`${APP}/app`);
    await app.getByText(/frozen/i).first().waitFor({ timeout: 20_000 });
    await sleep(4500);

    mark("rescue");
    await guardian.bringToFront();
    await guardian.goto(`${APP}/guardian`);
    await sleep(1200);
    await click(guardian, guardian.getByRole("button", { name: "Rescue to safe address" }));
    await sleep(1500);
    await click(guardian, guardian.getByRole("dialog").getByRole("button", { name: /^Rescue/ }));
    await until(async () => (await balance(safe)) - safeBefore === 950n * UNIT && (await held()) === 0n, "rescue", 60_000);
    await sleep(2500);

    mark("activity");
    await app.bringToFront();
    await app.goto(`${APP}/app/activity`);
    await app.getByText(/rescue/i).first().waitFor();
    await sleep(4500);

    mark("developers");
    await app.goto(`${APP}/app/developers`);
    await sleep(5000);

    mark("closing");
    await app.goto(`${APP}/`);
    await sleep(4500);
    mark("end");
    console.log(`OK ${((marks.at(-1)!.at - marks[0]!.at) / 1000).toFixed(0)}s`);
  } catch (error) {
    for (const [i, p] of ctx.pages().filter((p) => p.url().startsWith(APP)).entries()) await p.screenshot({ path: join(values.out!, `fail-${i}.png`) }).catch(() => {});
    throw error;
  } finally {
    writeFileSync(join(values.out!, "end"), "");
    if (attached) await attached.close().catch(() => {});
    else await ctx.close().catch(() => {});
    rmSync(profile, { recursive: true, force: true });
  }
}

main().catch((e: unknown) => {
  console.log(`FAIL ${e instanceof Error ? e.message : String(e)}`.replace(/api-key=[^"&\s]*/g, "api-key=***"));
  process.exitCode = 1;
}).finally(() => setTimeout(() => process.exit(), 200));
