import type { ActivityItem } from "@/contracts/models";
import { activityLine, relativeEventTime } from "@/domain/withdrawal";
import { explorerUrl } from "@/integrations/config";
import { useIntegrations } from "@/integrations/providers";
import { useLabel } from "@/state/app-state";
import { WalletIdentity } from "@/ui";

import styles from "./ActivityRow.module.css";

export function ActivityRow({ event, now }: { event: ActivityItem; now: number }) {
  const { config } = useIntegrations();
  const actorLabel = useLabel(event.actor);
  return (
    <li className={styles.row}>
      <div className={styles.content}>
        <p className={styles.line}>{activityLine(event)}</p>
        <div className={styles.actor}>
          <span>Actor</span>
          {event.actor ? <WalletIdentity address={event.actor} name={actorLabel} size="sm" /> : <span>Not provided by the event</span>}
        </div>
        {event.counterparty && <div className={styles.actor}><span>Counterparty</span><WalletIdentity address={event.counterparty} size="sm" /></div>}
      </div>
      <div className={styles.meta}>
        <time dateTime={event.blockTime === null ? undefined : new Date(event.blockTime * 1_000).toISOString()}>{relativeEventTime(event.blockTime, now)}</time>
        <a href={explorerUrl(config, "tx", event.signature)} target="_blank" rel="noreferrer">View transaction<span className="visually-hidden"> (opens in a new tab)</span></a>
      </div>
    </li>
  );
}
