import { LandingSection } from "./LandingSection";
import { SectionHeading } from "./SectionHeading";
import styles from "./PermissionMatrix.module.css";

const COLUMNS = ["Withdraw anywhere", "Freeze", "Unfreeze", "Rescue to safe address", "Change rules alone"] as const;
const PERMISSIONS = [
  { role: "Owner key", cells: ["✓ After timelock*", "✓ Yes", "✕ No", "✕ No", "✓ Tighten only†"] },
  { role: "Guardian key", cells: ["✕ Cannot initiate", "✓ Yes", "✓ Yes", "✓ Frozen vault only", "✓ Tighten only†"] },
  { role: "Watchtower key", cells: ["✕ Cannot initiate", "✓ If authorized", "✕ No", "✕ No", "✕ No"] },
] as const;

export function PermissionMatrix() {
  return (
    <LandingSection id="security" titleId="permissions-title" tone="tint">
      <SectionHeading id="permissions-title" eyebrow="The security model" title="Every key has limits." lede="Three keys, deliberately different powers. Losing one is a problem you can recover from, not the end." />
      <div className={styles.scroll} role="region" aria-label="Scrollable key permissions" tabIndex={0}>
        <table className={styles.table} aria-label="Vault key permissions" aria-describedby="permissions-note">
          <thead><tr><th scope="col">One key alone</th>{COLUMNS.map((column) => <th key={column} scope="col">{column}</th>)}</tr></thead>
          <tbody>{PERMISSIONS.map((row) => <tr key={row.role}><th scope="row">{row.role}</th>
            {row.cells.map((cell, index) => <td key={COLUMNS[index]} data-label={COLUMNS[index]}><span>{cell}</span></td>)}
          </tr>)}</tbody>
        </table>
      </div>
      <p id="permissions-note" className={styles.note}>* Strict mode also requires guardian approval. † Relaxing rules requires both keys.</p>
    </LandingSection>
  );
}
