//! Per-key serial, cross-key parallel task execution.
//!
//! Events of one vault must be processed in order (a freeze decision depends
//! on the request before it), but different vaults are independent. This gives
//! ordering where it matters and throughput everywhere else, with a global
//! concurrency cap and a bounded queue for backpressure.

export class KeyedExecutor {
  private readonly tails = new Map<string, Promise<void>>();
  private running = 0;
  private pending = 0;
  private readonly waiters: Array<() => void> = [];

  constructor(
    private readonly maxConcurrency: number,
    private readonly maxPending = 10_000,
  ) {
    if (maxConcurrency < 1) throw new Error("maxConcurrency must be >= 1");
  }

  get queued(): number {
    return this.pending;
  }

  /** Runs `task` after every earlier task with the same key. Rejects when the queue is full. */
  run<T>(key: string, task: () => Promise<T>): Promise<T> {
    if (this.pending >= this.maxPending) {
      return Promise.reject(new Error(`executor queue full (${this.maxPending})`));
    }
    this.pending++;
    const prev = this.tails.get(key) ?? Promise.resolve();
    const result = prev.then(() => this.withSlot(task));
    const tail = result.then(
      () => undefined,
      () => undefined,
    );
    this.tails.set(key, tail);
    void tail.then(() => {
      this.pending--;
      // Drop finished chains so the map doesn't grow with every vault ever seen.
      if (this.tails.get(key) === tail) this.tails.delete(key);
    });
    return result;
  }

  /** Resolves when every queued task has finished. */
  async drain(): Promise<void> {
    while (this.tails.size > 0) await Promise.all([...this.tails.values()]);
  }

  private async withSlot<T>(task: () => Promise<T>): Promise<T> {
    while (this.running >= this.maxConcurrency) {
      await new Promise<void>((r) => this.waiters.push(r));
    }
    this.running++;
    try {
      return await task();
    } finally {
      this.running--;
      this.waiters.shift()?.();
    }
  }
}
