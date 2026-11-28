import { ArrowUpRight, Braces, GitBranch, Play } from "lucide-react";

import { LandingSection } from "./LandingSection";
import { ProofCodeWindow } from "./ProofCodeWindow";
import { SectionHeading } from "./SectionHeading";
import styles from "./Proof.module.css";

const IMPLEMENTATION_FACTS = ["Anchor program", "TypeScript SDK", "Watchtower service", "LiteSVM attack tests"];

export function Proof() {
  return (
    <LandingSection id="proof" titleId="proof-title" tone="dark">
      <SectionHeading id="proof-title" eyebrow="Under the hood" title="Enforced by the program, not the app." lede="An Anchor program enforces every rule. The TypeScript SDK and the watchtower service sit on top. Tests act out each attack against the program." />
      <div className={styles.bento}>
        <ProofCodeWindow />
        <div className={styles.details}>
          <div className={styles.program}>
            <div className={styles.cardHeading}>
              <span className={styles.programIcon}><Braces aria-hidden="true" /></span>
              <span className={styles.eyebrow}>On-chain program</span>
              <span className={styles.stage}>Prototype</span>
            </div>
            <p className={styles.statement}>The rules travel with the vault.</p>
            <p className={styles.description}>Freeze stops withdrawals. Only the guardian can rescue to the registered safe address.</p>
            <ul className={styles.facts} aria-label="Implementation facts">
              {IMPLEMENTATION_FACTS.map((fact) => <li key={fact}>{fact}</li>)}
            </ul>
            <p className={styles.address}>Devnet address: coming with deploy</p>
          </div>
          <div className={styles.links}>
            <div className={styles.resource}>
              <button className={styles.chip} disabled aria-describedby="proof-github-reason">
                <GitBranch aria-hidden="true" />GitHub · soon<ArrowUpRight className={styles.arrow} aria-hidden="true" />
              </button>
              <p id="proof-github-reason">Repository link will be added when published.</p>
            </div>
            <div className={styles.resource}>
              <button id="demo" className={styles.chip} disabled aria-describedby="proof-demo-reason">
                <Play aria-hidden="true" />Demo video · soon<ArrowUpRight className={styles.arrow} aria-hidden="true" />
              </button>
              <p id="proof-demo-reason">Walkthrough will be added when recorded.</p>
            </div>
          </div>
        </div>
      </div>
    </LandingSection>
  );
}
