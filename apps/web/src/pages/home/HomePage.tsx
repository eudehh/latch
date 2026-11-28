import { Comparison } from "./Comparison";
import { Developers } from "./Developers";
import { FinalCta } from "./FinalCta";
import { Hero } from "./Hero";
import { HonestLimits } from "./HonestLimits";
import { HowItWorks } from "./HowItWorks";
import { LandingSection } from "./LandingSection";
import { SecurityModel } from "./SecurityModel";
import styles from "./HomePage.module.css";

export function HomePage() {
  return (
    <>
      <Hero />
      <LandingSection id="problem" tinted>
        <p className={styles.problem}><span>The problem</span>A signature proves you have a key.<br />{" "}<strong>It shouldn&apos;t give that key unlimited control.</strong></p>
      </LandingSection>
      <HowItWorks />
      <SecurityModel />
      <Comparison />
      <HonestLimits />
      <Developers />
      <FinalCta />
    </>
  );
}
