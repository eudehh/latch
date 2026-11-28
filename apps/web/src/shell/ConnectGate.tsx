import { Wallet } from "lucide-react";
import { useState } from "react";

import { useIntegrations } from "@/integrations/providers";
import { Button, ContourGlyph, Icon, Surface } from "@/ui";

import { ConnectDialog } from "./ConnectDialog";
import styles from "./ConnectGate.module.css";

/** Disconnected state for every app page. Honest about what connecting does and doesn't do. */
export function ConnectGate() {
  const [open, setOpen] = useState(false);
  const { config } = useIntegrations();
  return (
    <Surface className={styles.gate}>
      <ContourGlyph seed="veto-gate" size={88} rings={4} strokeWidth={1.8} className={styles.art} />
      <h2 className={styles.title}>Connect to see your vaults</h2>
      <p className={styles.body}>
        Latch reads vaults you own or guard. Connecting a wallet doesn't protect it: only assets you deposit into a
        vault move under its rules.
      </p>
      <Button variant="primary" size="lg" onClick={() => setOpen(true)} icon={<Icon as={Wallet} />}>
        Connect wallet
      </Button>
      {config.issues.length > 0 && (
        <div className={styles.setup} role="note">
          <p className={styles.setupTitle}>Setup needed</p>
          <ul>
            {config.issues.map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ul>
        </div>
      )}
      <ConnectDialog open={open} onClose={() => setOpen(false)} />
    </Surface>
  );
}
