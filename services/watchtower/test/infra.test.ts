import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { Keypair } from "@solana/web3.js";
import { afterAll, describe, expect, it } from "vitest";

import { redact } from "../src/adapters/logger.js";
import { Deduper } from "../src/application/dedupe.js";
import { KeyedExecutor } from "../src/application/keyed-executor.js";
import { fnv1a, ownsKey, parseShard } from "../src/application/sharding.js";
import { loadConfig, loadWatchtowerKeypair } from "../src/config.js";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("KeyedExecutor", () => {
  it("runs tasks of the same key in order, even if earlier ones are slower", async () => {
    const ex = new KeyedExecutor(8);
    const order: number[] = [];
    await Promise.all([
      ex.run("v", async () => (await sleep(30), order.push(1))),
      ex.run("v", async () => (await sleep(1), order.push(2))),
      ex.run("v", async () => order.push(3)),
    ]);
    expect(order).toEqual([1, 2, 3]);
  });

  it("runs different keys in parallel", async () => {
    const ex = new KeyedExecutor(8);
    const start = Date.now();
    await Promise.all(["a", "b", "c", "d"].map((k) => ex.run(k, () => sleep(50))));
    expect(Date.now() - start).toBeLessThan(150);
  });

  it("respects the global concurrency cap", async () => {
    const ex = new KeyedExecutor(2);
    let running = 0;
    let peak = 0;
    await Promise.all(
      Array.from({ length: 8 }, (_, i) =>
        ex.run(`k${i}`, async () => {
          peak = Math.max(peak, ++running);
          await sleep(10);
          running--;
        }),
      ),
    );
    expect(peak).toBe(2);
  });

  it("applies backpressure when the queue is full", async () => {
    const ex = new KeyedExecutor(1, 2);
    const a = ex.run("k", () => sleep(20));
    const b = ex.run("k", () => sleep(1));
    await expect(ex.run("k", () => sleep(1))).rejects.toThrow(/queue full/);
    await Promise.all([a, b]);
    await expect(ex.run("k", async () => 1)).resolves.toBe(1);
  });

  it("a failing task does not block the next one on its key", async () => {
    const ex = new KeyedExecutor(2);
    await expect(ex.run("k", async () => Promise.reject(new Error("boom")))).rejects.toThrow("boom");
    await expect(ex.run("k", async () => "ok")).resolves.toBe("ok");
  });
});

describe("Deduper", () => {
  it("accepts an id once and evicts the oldest beyond capacity", () => {
    const d = new Deduper(2);
    expect(d.firstSeen("a")).toBe(true);
    expect(d.firstSeen("a")).toBe(false);
    d.firstSeen("b");
    d.firstSeen("c"); // evicts "a"
    expect(d.size).toBe(2);
    expect(d.firstSeen("a")).toBe(true);
  });
});

describe("sharding", () => {
  it("assigns each key to exactly one shard, stably", () => {
    const shards = [0, 1, 2, 3].map((index) => ({ index, count: 4 }));
    for (let i = 0; i < 200; i++) {
      const key = Keypair.generate().publicKey.toBase58();
      expect(shards.filter((s) => ownsKey(s, key))).toHaveLength(1);
      expect(fnv1a(key)).toBe(fnv1a(key));
    }
  });

  it("spreads keys roughly evenly", () => {
    const counts = [0, 0, 0, 0];
    for (let i = 0; i < 4_000; i++) counts[fnv1a(Keypair.generate().publicKey.toBase58()) % 4]!++;
    for (const c of counts) expect(c).toBeGreaterThan(800);
  });

  it("validates the shard spec", () => {
    expect(parseShard(undefined)).toEqual({ index: 0, count: 1 });
    expect(parseShard("2/4")).toEqual({ index: 2, count: 4 });
    expect(() => parseShard("4/4")).toThrow();
    expect(() => parseShard("x")).toThrow();
  });
});

describe("secrets handling", () => {
  // Fake key material generated for the test, written only to the OS temp dir, deleted after.
  const outside = mkdtempSync(join(tmpdir(), "veto-wt-test-"));
  afterAll(() => rmSync(outside, { recursive: true, force: true }));

  const writeKey = (dir: string, mode: number) => {
    mkdirSync(dir, { recursive: true });
    const path = join(dir, "watchtower.json");
    writeFileSync(path, JSON.stringify(Array.from(Keypair.generate().secretKey)));
    chmodSync(path, mode);
    return path;
  };

  it("loads a 0600 keypair from outside any git repo", () => {
    expect(loadWatchtowerKeypair(writeKey(join(outside, "ok"), 0o600)).publicKey).toBeDefined();
  });

  it("refuses a keypair readable by group/others", () => {
    expect(() => loadWatchtowerKeypair(writeKey(join(outside, "open"), 0o644))).toThrow(/permissions are too open/);
  });

  it("refuses a keypair inside a git working tree", () => {
    const repo = join(outside, "repo");
    mkdirSync(join(repo, ".git"), { recursive: true });
    expect(() => loadWatchtowerKeypair(writeKey(join(repo, "keys"), 0o600))).toThrow(/inside a git working tree/);
  });

  it("never echoes file contents on a parse error", () => {
    const path = join(outside, "bad.json");
    writeFileSync(path, "SUPERSECRETVALUE");
    chmodSync(path, 0o600);
    expect(() => loadWatchtowerKeypair(path)).toThrow(/not valid JSON/);
    try {
      loadWatchtowerKeypair(path);
    } catch (e) {
      expect(String(e)).not.toContain("SUPERSECRETVALUE");
    }
  });

  it("redacts secret-looking fields in logs", () => {
    const out = redact({ rpcUrl: "https://x?api-key=abc", webhookUrl: "https://hook", amount: 5n, nested: { privateKey: [1] } });
    expect(out).toEqual({ rpcUrl: "[redacted]", webhookUrl: "[redacted]", amount: "5", nested: { privateKey: "[redacted]" } });
  });

  it("requires an RPC URL", () => {
    expect(() => loadConfig({})).toThrow(/VETO_RPC_URL/);
  });
});
