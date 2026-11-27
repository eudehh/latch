import idl from "./idl/veto.json" with { type: "json" };

export type VetoErrorName = (typeof idl.errors)[number]["name"];

const byCode = new Map<number, { name: VetoErrorName; msg: string }>(
  idl.errors.map((e) => [e.code, { name: e.name as VetoErrorName, msg: e.msg }]),
);

/** A program error, decoded into a typed name callers can branch on. */
export class VetoError extends Error {
  constructor(
    readonly code: number,
    readonly errorName: VetoErrorName,
    message: string,
    readonly logs?: string[],
  ) {
    super(`${errorName}: ${message}`);
    this.name = "VetoError";
  }
}

/**
 * Extracts a Veto program error from anything web3.js / Anchor throws
 * (SendTransactionError, AnchorError, simulation logs). Returns null for
 * non-program errors (network, blockhash, insufficient SOL...).
 */
export function parseVetoError(err: unknown): VetoError | null {
  const logs = extractLogs(err);
  const text = [String((err as { message?: string })?.message ?? ""), ...logs].join("\n");

  // Anchor logs: "Error Code: VaultFrozen. Error Number: 6002."
  const byNumber = /Error Number: (\d+)/.exec(text);
  // Runtime: "custom program error: 0x1772"
  const byHex = /custom program error: 0x([0-9a-fA-F]+)/.exec(text);
  const code = byNumber ? Number(byNumber[1]) : byHex ? parseInt(byHex[1]!, 16) : undefined;
  if (code === undefined) return null;

  const known = byCode.get(code);
  return known ? new VetoError(code, known.name, known.msg, logs) : null;
}

function extractLogs(err: unknown): string[] {
  const e = err as { logs?: unknown; transactionLogs?: unknown };
  const logs = e?.logs ?? e?.transactionLogs;
  return Array.isArray(logs) ? logs.map(String) : [];
}
