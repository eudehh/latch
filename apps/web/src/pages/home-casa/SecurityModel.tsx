import { Fingerprint, Radar, Wallet } from "lucide-react";

import { Icon } from "@/ui/Icon";

import { CasaSection } from "./CasaSection";
import styles from "./SecurityModel.module.css";

const KEYS = [
  { key: "Owner key", device: "Your everyday wallet", icon: Wallet, can: "Withdraw to trusted destinations within the limit. Request delayed withdrawals. Freeze or tighten policy.", cannot: "Bypass the timelock or strict-mode approval. Add trusted destinations or relax policy alone." },
  { key: "Guardian key", device: "Your second device", icon: Fingerprint, can: "Approve or cancel requests. Freeze, unfreeze, revoke the watchtower, and rescue to the safe address.", cannot: "Rescue funds to an arbitrary address or sign owner withdrawals." },
  { key: "Watchtower key", device: "Optional monitoring service", icon: Radar, can: "Freeze the vault and cancel suspicious requests.", cannot: "Move funds, approve withdrawals, unfreeze, or change policy." },
];

export function SecurityModel() {
  return (
    <CasaSection id="security-model" tone="dark" eyebrow="The security model" title={<>What if they steal<br />{" "}one of your keys?</>} description="Different keys, deliberately different powers. Your policy determines what an exposed key can do.">
      <div className={styles.grid}>
        {KEYS.map(({ key, device, icon, can, cannot }) => (
          <article key={key} className={styles.card}>
            <Icon as={icon} size={32} />
            <p className={styles.device}>{device}</p><h3>{key}</h3>
            <div className={styles.permission}><h4>They can</h4><p>{can}</p></div>
            <div className={styles.permission}><h4>They cannot</h4><p>{cannot}</p></div>
          </article>
        ))}
      </div>
      <p className={styles.note}>A stolen owner key can still spend within your trusted list and limit. Without strict mode, a delayed withdrawal can execute after its timelock unless someone cancels or freezes it.</p>
    </CasaSection>
  );
}
