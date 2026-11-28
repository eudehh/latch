import { BentoCard } from "./BentoCard";
import { LandingSection } from "./LandingSection";
import { MiniRow } from "./MiniRow";
import { MiniWidget } from "./MiniWidget";
import { SectionHeading } from "./SectionHeading";
import styles from "./FeatureBento.module.css";

export function FeatureBento() {
  return (
    <LandingSection id="features" titleId="features-title">
      <SectionHeading
        id="features-title"
        eyebrow="How it works"
        title={<>Everything between a stolen key<br /> and your funds.</>}
        lede="You set the rules once, with your guardian. From then on the program enforces them on every withdrawal."
      />
      <div className={styles.bento}>
        <div className={styles.column}>
          <BentoCard title="Instant to the places you trust" caption="Withdrawals to your allowlist go through right away, up to your daily limit.">
            <MiniWidget label="Trusted destinations">
              <ul>
                <MiniRow label="Everyday wallet" value="Instant" tone="ok" />
                <MiniRow label="Exchange deposit" value="Instant" tone="ok" />
                <MiniRow label="New address" value="Waits" tone="wait" />
              </ul>
            </MiniWidget>
          </BentoCard>
          <BentoCard size="short" title="A daily limit, enforced on-chain" caption="Even trusted withdrawals stop at the cap you set.">
            <MiniWidget label="Daily limit">
              <progress className={styles.meter} value={120} max={500} aria-label="Daily limit used" />
              <p className={styles.meterLabel}><strong>120</strong> of 500 USDC-dev used today</p>
            </MiniWidget>
          </BentoCard>
          <BentoCard title="Strict mode: nothing moves without your guardian" caption="Delayed withdrawals also need an explicit approval. Silence is not approval.">
            <MiniWidget label="Withdrawal request" tilt>
              <ul>
                <MiniRow label="250 USDC-dev → 7xK…f9" value="Requested" tone="ok" />
                <MiniRow label="Timelock" value="Elapsed" tone="ok" />
                <MiniRow label="Guardian approval" value="Waiting" tone="wait" />
              </ul>
            </MiniWidget>
          </BentoCard>
        </div>
        <div className={styles.column}>
          <BentoCard size="short" title="A timelock for everything else" caption="Any other withdrawal becomes a request that waits, so you have time to react.">
            <MiniWidget label="Pending request">
              <progress className={styles.meter} value={35} max={100} aria-label="Timelock progress" />
              <p className={styles.meterLabel}>Executes after the delay unless canceled or frozen</p>
            </MiniWidget>
          </BentoCard>
          <BentoCard title="A watchtower that can freeze, never move" caption="An optional service watches your vault and freezes it on risky activity. It has no power over funds.">
            <MiniWidget label="Watchtower">
              <ul>
                <MiniRow label="Request to unknown address" value="Flagged" tone="wait" />
                <MiniRow label="Vault" value="Frozen" tone="ok" />
                <MiniRow label="Move funds" value="Not allowed" tone="stop" />
              </ul>
              <p className={styles.fine}>Detection to freeze took ~0.5 s on a local validator. Not a mainnet guarantee.</p>
            </MiniWidget>
          </BentoCard>
          <BentoCard title="Rescue to an address you chose earlier" caption="After a freeze, your guardian moves funds to the safe address set at creation. Nowhere else.">
            <MiniWidget label="Rescue" tilt>
              <ul>
                <MiniRow label="Vault" value="Frozen" tone="ok" />
                <MiniRow label="Safe address 9Pq…2m" value="Allowed" tone="ok" />
                <MiniRow label="Any other address" value="Rejected" tone="stop" />
              </ul>
            </MiniWidget>
          </BentoCard>
        </div>
      </div>
    </LandingSection>
  );
}
