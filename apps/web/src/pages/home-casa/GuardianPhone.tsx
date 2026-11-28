import { ArrowUpRight, BatteryFull, Check, ChevronLeft, LockKeyhole, Signal, Snowflake, Wifi } from "lucide-react";

import { SampleBadge } from "@/ui/Feedback";
import { Icon } from "@/ui/Icon";
import { Logo } from "@/ui/Logo";

import type { GuardianFeature } from "./guardian-features";
import styles from "./GuardianPhone.module.css";

export function GuardianPhone({ feature }: { feature: GuardianFeature }) {
  return (
    <figure className={styles.figure} aria-label="Illustrative guardian phone">
      <figcaption className={styles.caption}><SampleBadge /><span>Native app concept</span></figcaption>
      <div className={styles.fade}>
        <div className={styles.phone}>
          <div className={styles.screen}>
            <div className={styles.statusBar} aria-hidden="true"><span>9:41</span><span className={styles.island} /><div><Icon as={Signal} /><Icon as={Wifi} /><Icon as={BatteryFull} /></div></div>
            <div className={styles.appBar}><Icon as={ChevronLeft} /><Logo /><span>Guardian</span></div>
            <div className={styles.content}>
              <p className={styles.eyebrow}>Your second key</p>
              <h3>{feature.screenTitle}</h3>
              <div className={styles.vault}><span className={styles.vaultIcon}><Icon as={LockKeyhole} /></span><div><strong>My Latch vault</strong><span className={styles.state}><Icon as={Check} />{feature.id === "rescue" ? "Frozen · rescue available" : "Protected"}</span></div></div>
              {feature.id === "approval" && <div className={styles.card}>
                <p className={styles.eyebrow}>Pending request</p><strong className={styles.amount}>250 USDC-dev</strong><div className={styles.detail}><span>Destination</span><span>New address</span></div><div className={styles.detail}><span>Policy</span><span>Strict mode</span></div><p className={styles.note}>Awaiting guardian approval and timelock.</p><div className={styles.actions} aria-hidden="true"><span>Approve <Icon as={Check} /></span><span>Cancel</span></div>
              </div>}
              {feature.id === "freeze" && <div className={styles.card}>
                <Icon as={Snowflake} size={32} /><strong className={styles.cardTitle}>Stop. Take a breath.</strong><p className={styles.note}>Freezing blocks withdrawals and invalidates pending requests.</p><div className={styles.actionPreview} aria-hidden="true">Freeze vault <Icon as={Snowflake} /></div><p className={styles.note}>Guardian signature required.</p>
              </div>}
              {feature.id === "rescue" && <div className={styles.card}>
                <p className={styles.eyebrow}>Rescue destination</p><div className={styles.destination}><Icon as={LockKeyhole} /><strong>Pre-registered<br />{" "}safe address</strong></div><p className={styles.note}>Only this destination can receive rescued vault funds.</p><div className={styles.actionPreview} aria-hidden="true">Rescue funds <Icon as={ArrowUpRight} /></div><p className={styles.note}>Guardian signature required.</p>
              </div>}
              {feature.id === "duress" && <div className={styles.card}>
                <p className={styles.eyebrow}>Policy overview</p><strong className={styles.cardTitle}>Your assets.<br />{" "}Your rules.</strong><div className={styles.detail}><span>Trusted list</span><span>Required</span></div><div className={styles.detail}><span>Guardian</span><span>Second device</span></div><p className={styles.note}>Illustration of the proposed normal screen.</p>
              </div>}
              <p className={styles.screenNote}>{feature.screenNote}</p>
              <p className={styles.previewNote}>Interface preview · no transactions</p>
            </div>
          </div>
        </div>
      </div>
    </figure>
  );
}
