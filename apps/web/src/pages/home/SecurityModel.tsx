import { LandingSection } from "./LandingSection";
import styles from "./SecurityModel.module.css";

const KEY_PERMISSIONS = [
  {
    key: "Owner key",
    device: "Your everyday wallet",
    can: "Withdraw to trusted destinations within the limit. Request delayed withdrawals. Freeze or tighten policy.",
    cannot: "Bypass the timelock or strict-mode approval. Add trusted destinations or relax policy alone.",
  },
  {
    key: "Guardian key",
    device: "Your second device",
    can: "Approve or cancel requests. Freeze, unfreeze, revoke the watchtower, and rescue to the safe address.",
    cannot: "Rescue funds to an arbitrary address or sign owner withdrawals.",
  },
  {
    key: "Watchtower key",
    device: "Optional monitoring service",
    can: "Freeze the vault and cancel suspicious requests.",
    cannot: "Move funds, approve withdrawals, unfreeze, or change policy.",
  },
];

export function SecurityModel() {
  return (
    <LandingSection id="security-model" tinted eyebrow="The security model" title={<>What if they steal<br />{" "}one of your keys?</>} description="Different keys, deliberately different powers. Your policy determines what an exposed key can do.">
      <div className={styles.scroll} role="region" aria-label="Key permissions" tabIndex={0}>
        <table className={styles.table} aria-label="Key permissions and limits">
          <thead><tr><th scope="col">If they have your…</th><th scope="col">They can</th><th scope="col">They cannot</th></tr></thead>
          <tbody>{KEY_PERMISSIONS.map(({ key, device, can, cannot }) => (
            <tr key={key}><th scope="row">{key}{" "}<span>{device}</span></th><td>{can}</td><td>{cannot}</td></tr>
          ))}</tbody>
        </table>
      </div>
      <p className={styles.note}>A stolen owner key can still spend within your trusted list and limit. Without strict mode, a delayed withdrawal can execute after its timelock unless someone cancels or freezes it.</p>
    </LandingSection>
  );
}
