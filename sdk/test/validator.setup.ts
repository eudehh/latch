// Boots a throwaway local validator with the freshly built program.
// The ledger lives in the OS temp dir (never in the repo) and is deleted afterwards.

import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import type { TestProject } from "vitest/node";

import idl from "../src/idl/veto.json" with { type: "json" };

declare module "vitest" {
  export interface ProvidedContext {
    rpcUrl: string;
  }
}

const RPC_PORT = 18899; // off the default 8899 so a dev validator can keep running
const PROGRAM_SO = resolve(import.meta.dirname, "../../target/deploy/veto.so");

let validator: ChildProcess | undefined;
let ledger: string | undefined;

export default async function setup(project: TestProject) {
  if (!existsSync(PROGRAM_SO)) {
    throw new Error(`${PROGRAM_SO} missing: run \`make build\` at the repo root first`);
  }
  ledger = mkdtempSync(join(tmpdir(), "veto-ledger-"));
  validator = spawn(
    "solana-test-validator",
    [
      "--reset",
      "--quiet",
      "--ledger", ledger,
      "--rpc-port", String(RPC_PORT),
      "--faucet-port", String(RPC_PORT + 1000),
      "--bpf-program", idl.address, PROGRAM_SO,
    ],
    { stdio: "ignore" },
  );

  const rpcUrl = `http://127.0.0.1:${RPC_PORT}`;
  await waitForHealthy(rpcUrl, 60_000);
  project.provide("rpcUrl", rpcUrl);

  return async () => {
    validator?.kill("SIGINT");
    await new Promise((r) => setTimeout(r, 500));
    if (ledger) rmSync(ledger, { recursive: true, force: true });
  };
}

async function waitForHealthy(url: string, timeoutMs: number) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getHealth" }),
      });
      const body = (await res.json()) as { result?: string };
      if (body.result === "ok") return;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`validator at ${url} did not become healthy in ${timeoutMs}ms`);
}
