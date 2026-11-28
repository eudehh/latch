import { Pause, Play } from "lucide-react";
import { useState } from "react";

import { formatAmount } from "@/domain/amount";
import { SampleBadge } from "@/ui";

import { SAMPLE_ATTACK_AMOUNT, SAMPLE_DESTINATION, SAMPLE_TOKEN } from "./sample-data";
import styles from "./AttackCard.module.css";

export function AttackCard() {
  const [paused, setPaused] = useState(false);
  const PlaybackIcon = paused ? Play : Pause;
  return (
    <figure className={styles.card} data-paused={paused} aria-label="Sample attack: an untrusted transfer is held and the guardian is notified">
      <figcaption className={styles.caption}><span>Withdrawal intercepted</span><SampleBadge />
        <button className={styles.playback} aria-label={paused ? "Play attack animation" : "Pause attack animation"} onClick={() => setPaused(!paused)}><PlaybackIcon size={12} aria-hidden="true" /></button>
      </figcaption>
      <div className={styles.transfer}><span className={styles.token} aria-hidden="true">◎</span><span>Send <strong>{formatAmount({ raw: SAMPLE_ATTACK_AMOUNT, ...SAMPLE_TOKEN }, { minFraction: 0 })}</strong><span className={styles.destination}>→ {SAMPLE_DESTINATION}</span></span><span aria-hidden="true">↗</span></div>
      <div className={styles.blocked}><span aria-hidden="true">✕</span> Not a trusted destination</div>
      <div className={styles.held}><span className={styles.lock} aria-hidden="true">Ⅱ</span> Held · Guardian notified <span aria-hidden="true">✓</span></div>
    </figure>
  );
}
