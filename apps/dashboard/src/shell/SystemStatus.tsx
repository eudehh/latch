"use client";

import { StatusDot } from "@/components/latch/StatusDot";
import type { Tone } from "@/domain/protection";
import { useRpcReachability, useWatchtowerService } from "@/queries/hooks";

/** Observed, never assumed: the RPC node and the Watchtower service are reported separately. */
export function SystemStatus() {
  const rpc = useRpcReachability();
  const wt = useWatchtowerService();
  const rpcView: [Tone, string] =
    rpc === "reachable" ? ["protected", "Network synced"] : rpc === "checking" ? ["neutral", "Network…"] : ["emergency", "Network unreachable"];
  const wtView: [Tone, string] =
    wt.state === "online"
      ? ["protected", "Watchtower online"]
      : wt.state === "offline"
        ? ["pending", "Watchtower offline"]
        : wt.state === "checking"
          ? ["neutral", "Watchtower…"]
          : ["neutral", "No watchtower"];
  return (
    <div role="status" aria-label="System status" className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <StatusDot tone={rpcView[0]} label={rpcView[1]} />
      <StatusDot tone={wtView[0]} label={wtView[1]} />
    </div>
  );
}
