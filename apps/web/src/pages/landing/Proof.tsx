import { Braces, CodeXml, GitBranch, Play } from "lucide-react";

import { LandingSection } from "./LandingSection";
import { SectionHeading } from "./SectionHeading";
import styles from "./Proof.module.css";

const SDK_SNIPPET = 'import { Veto } from "@veto/sdk";\nconst veto = new Veto(connection);\nawait veto.freeze(vault, guardian);';

export function Proof() {
  return (
    <LandingSection id="proof" titleId="proof-title" tone="dark">
      <SectionHeading id="proof-title" eyebrow="Under the hood" title="Built for Solana devnet." lede="An Anchor program enforces every rule. The TypeScript SDK and the watchtower service sit on top. Tests act out each attack against the program." />
      <div className={styles.bento}>
        <figure className={styles.code}>
          <figcaption><span><CodeXml size={18} aria-hidden="true" /> @veto/sdk</span><span>TypeScript</span></figcaption>
          <pre><code>{SDK_SNIPPET}</code></pre>
        </figure>
        <div className={styles.address}><span className={styles.eyebrow}>ON-CHAIN PROGRAM</span><Braces size={28} aria-hidden="true" /><span>Devnet address: coming with deploy</span></div>
        <div className={styles.links}>
          <button className={styles.chip} disabled><GitBranch size={20} aria-hidden="true" />GitHub · soon</button>
          <button id="demo" className={styles.chip} disabled><Play size={20} aria-hidden="true" />Demo video · soon</button>
        </div>
      </div>
    </LandingSection>
  );
}
