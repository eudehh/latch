import { useId } from "react";

import { MAX_TRUSTED, SAME_SEED_WARNING } from "@/domain/trusted";
import type { TrustedDestinationInput } from "@/domain/vault-form";
import { Button, Field } from "@/ui";

import styles from "./TrustedDestinations.module.css";

export interface TrustedDestinationsProps {
  destinations: TrustedDestinationInput[];
  onChange: (destinations: TrustedDestinationInput[]) => void;
  errors: (string | undefined)[];
  error?: string;
}

export function TrustedDestinations({ destinations, onChange, errors, error }: TrustedDestinationsProps) {
  const headingId = useId();
  const update = (index: number, patch: Partial<TrustedDestinationInput>) =>
    onChange(destinations.map((destination, current) => current === index ? { ...destination, ...patch } : destination));
  return (
    <section className={styles.section} aria-labelledby={headingId}>
      <h3 id={headingId}>Trusted destinations</h3>
      <p className={styles.hint}>Instant withdrawals can only go to these wallets, within your limit. Labels stay in this browser.</p>
      {destinations.length === 0 && <p className={styles.hint}>No trusted destinations. Every withdrawal will use the delayed request flow.</p>}
      {destinations.map((destination, index) => (
        <div key={index} className={styles.destination}>
          <Field label={`Destination ${index + 1} label (optional)`} value={destination.label} maxLength={40}
            onChange={(event) => update(index, { label: event.target.value })} />
          <Field label={`Destination ${index + 1} address`} value={destination.address} autoComplete="off" spellCheck={false}
            error={errors[index]} onChange={(event) => update(index, { address: event.target.value })} />
          <Button variant="ghost" size="sm" onClick={() => onChange(destinations.filter((_, current) => current !== index))}
            aria-label={`Remove destination ${index + 1}`}>Remove</Button>
        </div>
      ))}
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <Button size="sm" onClick={() => onChange([...destinations, { label: "", address: "" }])}
        disabledReason={destinations.length >= MAX_TRUSTED ? "A vault can have at most 10 trusted destinations." : undefined}>
        Add destination
      </Button>
      <p className={styles.hint}>{SAME_SEED_WARNING}</p>
    </section>
  );
}
