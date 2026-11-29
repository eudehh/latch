import type { TokenAmount } from "@/contracts/models";

/** Exact decimal string with grouping: 1234567890n @6 -> "1,234.56789". Trailing zeros trimmed to `minFraction`. */
export function formatAmount(a: TokenAmount, opts: { minFraction?: number; withSymbol?: boolean } = {}): string {
  const { minFraction = 2, withSymbol = true } = opts;
  const negative = a.raw < 0n;
  const abs = negative ? -a.raw : a.raw;
  const base = 10n ** BigInt(a.decimals);
  const whole = (abs / base).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  let fraction = a.decimals > 0 ? (abs % base).toString().padStart(a.decimals, "0") : "";
  fraction = fraction.replace(/0+$/, "");
  if (fraction.length < minFraction) fraction = fraction.padEnd(Math.min(minFraction, a.decimals), "0");
  const num = `${negative ? "−" : ""}${whole}${fraction ? `.${fraction}` : ""}`;
  return withSymbol ? `${num} ${a.symbol}` : num;
}

/**
 * Parses user input into base units without floating point.
 * Returns null for anything that is not a valid non-negative amount at this precision.
 */
export function parseAmount(input: string, decimals: number): bigint | null {
  const s = input.trim().replace(/,/g, "");
  const m = /^(\d+)(?:\.(\d*))?$/.exec(s);
  if (!m) return null;
  const frac = m[2] ?? "";
  if (frac.length > decimals) return null;
  return BigInt(m[1]!) * 10n ** BigInt(decimals) + BigInt(frac.padEnd(decimals, "0") || "0");
}

export function amount(raw: bigint, like: Pick<TokenAmount, "decimals" | "symbol">): TokenAmount {
  return { raw, decimals: like.decimals, symbol: like.symbol };
}

export function shortAddress(address: string, head = 4, tail = 4): string {
  return address.length <= head + tail + 1 ? address : `${address.slice(0, head)}…${address.slice(-tail)}`;
}

/** "in 42m", "in 3h 5m", "now" — for timelocks. */
export function formatCountdown(targetUnix: number, nowUnix: number): string {
  const s = targetUnix - nowUnix;
  if (s <= 0) return "now";
  const minutes = Math.ceil(s / 60);
  const d = Math.floor(minutes / 1_440);
  const h = Math.floor((minutes % 1_440) / 60);
  const m = minutes % 60;
  if (d > 0) return `in ${d}d ${h}h`;
  if (h > 0) return `in ${h}h ${m}m`;
  return `in ${m}m`;
}

export function formatDuration(seconds: number): string {
  if (seconds % 86_400 === 0) return `${seconds / 86_400} day${seconds === 86_400 ? "" : "s"}`;
  if (seconds % 3_600 === 0) return `${seconds / 3_600} hour${seconds === 3_600 ? "" : "s"}`;
  return `${Math.round(seconds / 60)} min`;
}
