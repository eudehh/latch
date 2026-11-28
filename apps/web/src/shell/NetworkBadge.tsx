import { useIntegrations } from "@/integrations/providers";
import { StatusDot } from "@/ui";

import styles from "./NetworkBadge.module.css";

/** Always-visible network + honesty notice: unaudited, devnet only. */
export function NetworkBadge() {
  const { config } = useIntegrations();
  const name = config.cluster === "devnet" ? "Devnet" : "Localnet";
  return (
    <div className={styles.badge}>
      <StatusDot tone="pending" label={name} />
      <p className={styles.note}>Unaudited. Do not use with real funds.</p>
    </div>
  );
}
