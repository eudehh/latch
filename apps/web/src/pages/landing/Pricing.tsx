import { Check } from "lucide-react";

import { LandingLink } from "./LandingLink";
import { LandingSection } from "./LandingSection";
import { SectionHeading } from "./SectionHeading";
import styles from "./Pricing.module.css";

const PLANS = [
  {
    name: "Personal",
    price: "Free",
    status: "Available on devnet",
    pitch: "Everything you need to protect one vault.",
    features: ["Program-owned vault", "Trusted destinations and daily limit", "Timelock and strict mode", "Guardian on a second device", "Freeze and rescue to a safe address"],
    cta: { label: "Try it on devnet", href: "/app" },
    featured: true,
  },
  {
    name: "Watchtower",
    price: "Planned",
    status: "Not available yet",
    pitch: "Someone watching when you are not.",
    features: ["Monitoring of every vault event", "Automatic freeze on risky activity", "Alerts to your guardian", "Freeze-only key: it can never move funds"],
    cta: null,
    featured: false,
  },
  {
    name: "Wallets and teams",
    price: "Planned",
    status: "Not available yet",
    pitch: "Latch inside your product or treasury.",
    features: ["@veto/sdk for wallet integrations", "Policies for shared treasuries", "Guardian and watchtower roles for teams"],
    cta: { label: "See the SDK", href: "#proof" },
    featured: false,
  },
] as const;

export function Pricing() {
  return (
    <LandingSection id="pricing" titleId="pricing-title">
      <SectionHeading
        id="pricing-title"
        center
        title={<>Free while it lives on devnet.</>}
        lede="Paid plans are planned, not priced. Nothing here is for sale yet."
      />
      <ul className={styles.grid}>
        {PLANS.map((plan) => (
          <li key={plan.name} className={`${styles.card} ${plan.featured ? styles.featured : ""}`}>
            <div className={styles.top}>
              <h3>{plan.name}</h3>
              <span className={styles.status}>{plan.status}</span>
            </div>
            <p className={styles.price}>{plan.price}</p>
            <p className={styles.pitch}>{plan.pitch}</p>
            <ul className={styles.features}>
              {plan.features.map((feature) => (
                <li key={feature}><Check size={16} strokeWidth={2} aria-hidden="true" />{feature}</li>
              ))}
            </ul>
            <div className={styles.action}>
              {plan.cta ? (
                <LandingLink href={plan.cta.href} secondary={!plan.featured}>{plan.cta.label}</LandingLink>
              ) : (
                <span className={styles.soon}>Coming later</span>
              )}
            </div>
          </li>
        ))}
      </ul>
    </LandingSection>
  );
}
