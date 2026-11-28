import type { VaultFormErrors, VaultFormInput } from "@/domain/vault-form";
import { Button, Field } from "@/ui";

import { TrustedDestinations } from "./TrustedDestinations";
import { VaultPolicyFields } from "./VaultPolicyFields";
import styles from "./VaultForm.module.css";

export interface VaultFormProps {
  input: VaultFormInput;
  onChange: (input: VaultFormInput) => void;
  errors: VaultFormErrors;
  onSubmit: () => void;
  symbol: string;
  watchtowerConfigured: boolean;
  disabledReason?: string;
}

export function VaultForm({ input, onChange, errors, onSubmit, symbol, watchtowerConfigured, disabledReason }: VaultFormProps) {
  const change = (patch: Partial<VaultFormInput>) => onChange({ ...input, ...patch });
  return (
    <form className={styles.form} noValidate onSubmit={(event) => { event.preventDefault(); onSubmit(); }}>
      <section className={styles.section} aria-label="Vault keys">
        <Field label="Guardian address" value={input.guardian} onChange={(event) => change({ guardian: event.target.value })}
          error={errors.guardian} autoComplete="off" spellCheck={false}
          hint="Use a separate device and seed. The guardian approves, freezes and rescues only to your safe address." />
        <a className={styles.link} href="/guardian" target="_blank" rel="noopener noreferrer">Open the guardian app</a>
        <Field label="Safe address" value={input.safeAddress} onChange={(event) => change({ safeAddress: event.target.value })}
          error={errors.safeAddress} autoComplete="off" spellCheck={false}
          hint="The only wallet a rescue can send to. Keep its seed separate from the owner's seed." />
      </section>
      <VaultPolicyFields input={input} onChange={change} errors={errors} symbol={symbol} />
      <TrustedDestinations destinations={input.trusted} onChange={(trusted) => change({ trusted })}
        errors={errors.destinations} error={errors.trusted} />
      <section className={styles.section} aria-label="Watchtower opt-in">
        <label className={styles.check}>
          <input type="checkbox" checked={input.watchtower} disabled={!watchtowerConfigured}
            aria-describedby="create-watchtower-help" onChange={(event) => change({ watchtower: event.target.checked })} />
          <span>Authorize watchtower auto-freeze</span>
        </label>
        <p id="create-watchtower-help" className={styles.hint}>
          {watchtowerConfigured
            ? "A restricted key can freeze or cancel, never move funds. Only the guardian can revoke it. Authorization does not guarantee the service is online."
            : "No watchtower key is configured. Auto-freeze is unavailable; you can authorize a watchtower later with your guardian."}
        </p>
      </section>
      {errors.owner && <p role="alert" className={styles.error}>{errors.owner}</p>}
      <p className={styles.hint}>Creating a vault does not move tokens. Deposit after the guardian co-signs to start protecting assets.</p>
      {disabledReason && <p className={styles.hint}>{disabledReason}</p>}
      <Button variant="primary" type="submit" disabledReason={disabledReason}>Create vault · guardian co-sign required</Button>
    </form>
  );
}
