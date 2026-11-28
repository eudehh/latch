import { useIntegrations } from "@/integrations/providers";
import { StatusDot } from "@/ui";

import styles from "./NetworkBadge.module.css";

/** Always-visible network + honesty notice: this is an unaudited prototype. */
export function NetworkBadge() {
  const { config } = useIntegrations();
  const name = config.cluster === "devnet" ? "Devnet" : "Localnet";
  return (
    <div className={styles.badge}>
      <StatusDot tone="pending" label={name} />
      <p className={styles.note}>Prototype · unaudited. Do not use with real funds.</p>
    </div>
  );
}
