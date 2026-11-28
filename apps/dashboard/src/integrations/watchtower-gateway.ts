//! The Watchtower service exposes only GET /healthz and GET /metrics.
//! There is no alert-history API, so alerts come from a SAMPLE adapter below,
//! clearly typed as `source: "sample"` so the UI can label it.

import type { AlertRecord, WatchtowerService } from "@/contracts/models";

export interface WatchtowerGateway {
  getService(): Promise<WatchtowerService>;
}

export function createWatchtowerGateway(baseUrl: string, configured: boolean, timeoutMs = 3_000): WatchtowerGateway {
  return {
    async getService() {
      if (!configured) return { state: "unconfigured" };
      try {
        const res = await fetch(`${baseUrl}/healthz`, { signal: AbortSignal.timeout(timeoutMs) });
        if (!res.ok) return { state: "offline" };
        const body = (await res.json()) as { ok?: boolean; checkpoint?: number | null };
        return body.ok ? { state: "online", checkpointSlot: body.checkpoint ?? null } : { state: "offline" };
      } catch {
        return { state: "offline" };
      }
    },
  };
}

export interface AlertFeed {
  readonly isSample: boolean;
  list(vault?: string): Promise<AlertRecord[]>;
}

/** Placeholder until the Watchtower exposes alert history. Every record is synthetic. */
export function createSampleAlertFeed(nowUnix: () => number = () => Math.floor(Date.now() / 1000)): AlertFeed {
  return {
    isSample: true,
    async list(vault) {
      const v = vault ?? "SampleVault1111111111111111111111111111111";
      const now = nowUnix();
      return [
        {
          id: "sample-1",
          vault: v,
          at: now - 3_600,
          action: "alert",
          severity: "high",
          reasons: ["Destination owner is not whitelisted"],
          source: "sample",
        },
        {
          id: "sample-2",
          vault: v,
          at: now - 86_400,
          action: "freeze",
          severity: "critical",
          reasons: ["Destination owner is not whitelisted", "Requests 100% of vault balance"],
          source: "sample",
        },
      ];
    },
  };
}
