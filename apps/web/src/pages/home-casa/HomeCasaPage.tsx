import { Comparison } from "./Comparison";
import { Developers } from "./Developers";
import { FeatureRows } from "./FeatureRows";
import { FinalCta } from "./FinalCta";
import { GuardianSection } from "./GuardianSection";
import { Hero } from "./Hero";
import { HonestLimits } from "./HonestLimits";
import { HowItWorks } from "./HowItWorks";
import { PageFooter } from "./PageFooter";
import { PageHeader } from "./PageHeader";
import { SecurityModel } from "./SecurityModel";
import styles from "./HomeCasaPage.module.css";
import tokens from "./casa-tokens.module.css";

export function HomeCasaPage() {
  return (
    <div className={`${tokens.theme} ${styles.page}`}>
      <a href="#main-content" className={styles.skip}>Skip to content</a>
      <PageHeader />
      <main id="main-content" tabIndex={-1}>
        <Hero />
        <HowItWorks />
        <FeatureRows />
        <GuardianSection />
        <SecurityModel />
        <Comparison />
        <HonestLimits />
        <Developers />
        <FinalCta />
      </main>
      <PageFooter />
    </div>
  );
}
