//! EventSource over standard Solana RPC:
//! - live:     `logsSubscribe` (websocket) on the program, at `confirmed`
//! - backfill: `getSignaturesForAddress` + `getTransaction`, oldest first
//!
//! Works with any RPC provider. For very high volume, a Yellowstone/Geyser
//! gRPC adapter can implement the same port without touching the domain.

import type { Commitment, Connection, PublicKey } from "@solana/web3.js";

import { CursorNotFoundError, type Cursor, type EventSource, type ObservedTransaction } from "../../ports/index.js";
import { toDomainEvents } from "./decode.js";

const PAGE = 1_000; // RPC max for getSignaturesForAddress

export class RpcEventSource implements EventSource {
  constructor(
    private readonly connection: Connection,
    private readonly programId: PublicKey,
    private readonly commitment: Extract<Commitment, "confirmed" | "finalized"> = "confirmed",
    private readonly now: () => number = Date.now,
  ) {}

  async subscribe(onTx: (tx: ObservedTransaction) => void) {
    const id = this.connection.onLogs(
      this.programId,
      (logs, ctx) => {
        if (logs.err) return; // failed transactions change no state
        const events = toDomainEvents(
          logs.logs,
          { signature: logs.signature, slot: ctx.slot, blockTime: null, observedAt: this.now() },
          this.programId,
        );
        if (events.length) onTx({ signature: logs.signature, slot: ctx.slot, events });
      },
      this.commitment,
    );
    return async () => {
      await this.connection.removeOnLogsListener(id);
    };
  }

  async backfill(since: Cursor | null, limit: number): Promise<ObservedTransaction[]> {
    // Signatures come newest-first; walk back to the cursor, then replay oldest-first.
    const sigs: { signature: string; slot: number; blockTime: number | null }[] = [];
    let before: string | undefined;
    for (;;) {
      const page = await this.connection
        .getSignaturesForAddress(this.programId, { before, until: since?.signature, limit: PAGE }, this.commitment)
        .catch((err: unknown) => {
          if (since && String(err).includes(`${since.signature} not found`)) throw new CursorNotFoundError(since.signature);
          throw err;
        });
      for (const s of page) if (!s.err) sigs.push({ signature: s.signature, slot: s.slot, blockTime: s.blockTime ?? null });
      // Fresh start (no cursor): only look at the most recent `limit` transactions.
      if (page.length < PAGE || (!since && sigs.length >= limit)) break;
      before = page[page.length - 1]!.signature;
    }

    const batch = (since ? sigs.reverse().slice(0, limit) : sigs.slice(0, limit).reverse());
    const out: ObservedTransaction[] = [];
    for (const s of batch) {
      const tx = await this.connection.getTransaction(s.signature, {
        commitment: this.commitment,
        maxSupportedTransactionVersion: 0,
      });
      const events = toDomainEvents(
        tx?.meta?.logMessages ?? [],
        { signature: s.signature, slot: s.slot, blockTime: tx?.blockTime ?? s.blockTime, observedAt: this.now() },
        this.programId,
      );
      // Keep event-less txs too: they still advance the checkpoint.
      out.push({ signature: s.signature, slot: s.slot, events });
    }
    return out;
  }
}
