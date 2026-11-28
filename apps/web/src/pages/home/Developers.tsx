import { Braces } from "lucide-react";

import { Icon } from "@/ui";

import { LandingSection } from "./LandingSection";
import styles from "./Developers.module.css";

const FREEZE_EXAMPLE = `import { Veto } from "@veto/sdk";

// Use your configured Solana connection and guardian signer.
const veto = new Veto(connection);

// Freeze the vault and invalidate pending requests.
await veto.freeze(vaultAddress, guardian);`;

export function Developers() {
  return (
    <LandingSection id="developers" eyebrow="For developers" title={<>The same rules.<br />{" "}In your own interface.</>} description="Build with @veto/sdk. The Solana program enforces the policy; your interface makes the permissions clear.">
      <div className={styles.codeCard}>
        <div className={styles.toolbar}><span><Icon as={Braces} />@veto/sdk</span><span>TypeScript · integration example</span></div>
        <pre className={styles.code} tabIndex={0} aria-label="SDK freeze example"><code>{FREEZE_EXAMPLE}</code></pre>
        <p className={styles.note}>Call from your app with a configured Connection, a vault PublicKey, and an authorized TransactionSigner.</p>
      </div>
    </LandingSection>
  );
}
