import { ArrowUpRight, Braces, GitBranch, Play } from "lucide-react";

import { LandingSection } from "./LandingSection";
import { ProofCodeWindow } from "./ProofCodeWindow";
import { SectionHeading } from "./SectionHeading";
import styles from "./Proof.module.css";

const IMPLEMENTATION_FACTS = ["Anchor program", "TypeScript SDK", "Watchtower service", "LiteSVM attack tests"];

const PROGRAM_ADDRESS = "CCGR17jqvyJUnk8TnwVVFuZoY8FToc1LpMZ84B3kZfG1";
const PROGRAM_URL = `https://explorer.solana.com/address/${PROGRAM_ADDRESS}?cluster=devnet`;
const REPOSITORY_URL = "https://github.com/eudehh/latch";
const DEMO_VIDEO_URL = "/latch-demo.mp4";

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
            </div>
            <p className={styles.statement}>The rules travel with the vault.</p>
            <p className={styles.description}>Freeze stops withdrawals. Only the guardian can rescue to the registered safe address.</p>
            <ul className={styles.facts} aria-label="Implementation facts">
              {IMPLEMENTATION_FACTS.map((fact) => <li key={fact}>{fact}</li>)}
            </ul>
            <p className={styles.address}>
              Devnet program <a href={PROGRAM_URL} target="_blank" rel="noreferrer">{PROGRAM_ADDRESS}</a>
            </p>
          </div>
          <div className={styles.links}>
            <div className={styles.resource}>
              <a className={styles.chip} href={REPOSITORY_URL} target="_blank" rel="noreferrer" aria-describedby="proof-github-note">
                <GitBranch aria-hidden="true" />GitHub<ArrowUpRight className={styles.arrow} aria-hidden="true" />
              </a>
              <p id="proof-github-note">Program, SDK, watchtower and apps.</p>
            </div>
            <div className={styles.resource}>
              <a id="demo" className={styles.chip} href={DEMO_VIDEO_URL} target="_blank" rel="noreferrer" aria-describedby="proof-demo-note">
                <Play aria-hidden="true" />Demo video<ArrowUpRight className={styles.arrow} aria-hidden="true" />
              </a>
              <p id="proof-demo-note">Full flow on devnet, 2:43.</p>
            </div>
          </div>
        </div>
      </div>
    </LandingSection>
  );
}
