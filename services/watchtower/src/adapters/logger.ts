import type { Logger } from "../ports/index.js";

/** Field names whose values must never reach logs. */
const SECRET_KEY = /(secret|private|keypair|password|token|webhook|url|seed|mnemonic)/i;

function redact(value: unknown, depth = 0): unknown {
  if (depth > 6 || value === null || typeof value !== "object") {
    return typeof value === "bigint" ? value.toString() : value;
  }
  if (Array.isArray(value)) return value.map((v) => redact(v, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value)) {
    out[k] = SECRET_KEY.test(k) ? "[redacted]" : redact(v, depth + 1);
  }
  return out;
}

/** Structured JSON lines on stdout/stderr, with secret-looking fields redacted. */
export class JsonLogger implements Logger {
  constructor(private readonly base: Record<string, unknown> = {}) {}

  info(msg: string, fields?: Record<string, unknown>) {
    this.write("info", msg, fields);
  }
  warn(msg: string, fields?: Record<string, unknown>) {
    this.write("warn", msg, fields);
  }
  error(msg: string, fields?: Record<string, unknown>) {
    this.write("error", msg, fields);
  }

  private write(level: string, msg: string, fields?: Record<string, unknown>) {
    const line = JSON.stringify({ t: new Date().toISOString(), level, msg, ...this.base, ...(redact(fields ?? {}) as object) });
    (level === "info" ? process.stdout : process.stderr).write(line + "\n");
  }
}

export const silentLogger: Logger = { info() {}, warn() {}, error() {} };

export { redact };
