//! In-process metrics. The headline number is detection-to-freeze latency,
//! which the spec asks us to measure (not assume).

export class Metrics {
  readonly counters: Record<string, number> = {};
  private readonly latencies = new Map<string, number[]>();

  inc(name: string, by = 1): void {
    this.counters[name] = (this.counters[name] ?? 0) + by;
  }

  observe(name: string, ms: number, window = 1_000): void {
    const xs = this.latencies.get(name) ?? [];
    xs.push(ms);
    if (xs.length > window) xs.shift();
    this.latencies.set(name, xs);
  }

  snapshot() {
    const latency: Record<string, { count: number; p50: number; p95: number; max: number }> = {};
    for (const [name, xs] of this.latencies) {
      const s = [...xs].sort((a, b) => a - b);
      const q = (p: number) => s[Math.min(s.length - 1, Math.floor(p * s.length))] ?? 0;
      latency[name] = { count: s.length, p50: q(0.5), p95: q(0.95), max: s[s.length - 1] ?? 0 };
    }
    return { counters: { ...this.counters }, latencyMs: latency };
  }
}
