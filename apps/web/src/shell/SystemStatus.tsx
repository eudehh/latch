import type { Tone } from "@/domain/protection";
import { useRpcReachability, useWatchtowerService } from "@/queries/hooks";
import { StatusDot } from "@/ui";

import styles from "./SystemStatus.module.css";

/**
 * Observed system state, never assumed: the RPC node and the Watchtower service
 * are reported separately. Whether a given vault is monitored is a per-vault fact
 * (opt-in on-chain) shown on that vault, not here.
 */
export function SystemStatus() {
  const rpc = useRpcReachability();
  const wt = useWatchtowerService();

  const rpcView: [Tone, string] =
    rpc === "reachable" ? ["protected", "Network"] : rpc === "checking" ? ["neutral", "Network…"] : ["emergency", "Network unreachable"];
  const wtView: [Tone, string] =
    wt.state === "online"
      ? ["protected", "Watchtower"]
      : wt.state === "offline"
        ? ["pending", "Watchtower offline"]
        : wt.state === "checking"
          ? ["neutral", "Watchtower…"]
          : ["neutral", "No watchtower"];

  return (
    <div className={styles.status} role="status" aria-label="System status">
      <StatusDot tone={rpcView[0]} label={rpcView[1]} />
      <span className={styles.sep} aria-hidden />
      <StatusDot tone={wtView[0]} label={wtView[1]} />
    </div>
  );
}
