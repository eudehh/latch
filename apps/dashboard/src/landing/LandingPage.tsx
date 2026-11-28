import { UnlockSplash } from "@/components/latch/UnlockSplash";

import { AttackComparison } from "./AttackComparison";
import { Faq } from "./Faq";
import { FeatureBento } from "./FeatureBento";
import { FinalCta } from "./FinalCta";
import { GuardianSection } from "./GuardianSection";
import { Hero } from "./Hero";
import { PageFooter } from "./PageFooter";
import { PageHeader } from "./PageHeader";
import { PermissionMatrix } from "./PermissionMatrix";
import { Pillars } from "./Pillars";
import { Pricing } from "./Pricing";
import { Proof } from "./Proof";
import styles from "./LandingPage.module.css";
import tokens from "./landing-tokens.module.css";

export function LandingPage() {
  return (
    <div className={`${tokens.theme} ${styles.page}`}>
      <UnlockSplash />
      <a className={styles.skip} href="#main">Skip to content</a>
      <PageHeader />
      <main id="main">
        <Hero />
        <div className={styles.frame}>
          <Pillars />
          <AttackComparison />
          <FeatureBento />
          <GuardianSection />
          <PermissionMatrix />
          <Proof />
          <Pricing />
          <Faq />
          <FinalCta />
        </div>
      </main>
      <PageFooter />
    </div>
  );
}
