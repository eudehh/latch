import { useConnectedAddress } from "@/queries/hooks";
import { vaultCapabilities } from "@/domain/capabilities";

import { OwnVaultView } from "./OwnVaultView";
import { PolicyForm } from "./PolicyForm";
import { PolicySummary } from "./PolicySummary";
import styles from "./PoliciesPage.module.css";
import { TrustedList } from "./TrustedList";

export function PoliciesPage() {
  const wallet = useConnectedAddress();
  return (
    <OwnVaultView>
      {(vault) => {
        const caps = vaultCapabilities(wallet, vault);
        return (
          <div className={styles.page}>
            <PolicySummary vault={vault} />
            {/* Keyed by version so the form resets to the new on-chain policy after a change. */}
            <PolicyForm key={String(vault.policyVersion)} vault={vault} caps={caps} wallet={wallet} />
            <TrustedList vault={vault} caps={caps} wallet={wallet} />
          </div>
        );
      }}
    </OwnVaultView>
  );
}
