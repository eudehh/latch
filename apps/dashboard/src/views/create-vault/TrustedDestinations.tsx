"use client";

import { useId } from "react";

import { ActionButton } from "@/components/latch/ActionButton";
import { Field } from "@/components/latch/Field";
import { Button } from "@/components/ui/button";
import { MAX_TRUSTED, SAME_SEED_WARNING } from "@/domain/trusted";
import type { TrustedDestinationInput } from "@/domain/vault-form";

export interface TrustedDestinationsProps {
  destinations: TrustedDestinationInput[];
  onChange: (destinations: TrustedDestinationInput[]) => void;
  errors: (string | undefined)[];
  error?: string;
}

export function TrustedDestinations({ destinations, onChange, errors, error }: TrustedDestinationsProps) {
  const headingId = useId();
  const update = (index: number, patch: Partial<TrustedDestinationInput>) =>
    onChange(destinations.map((destination, current) => (current === index ? { ...destination, ...patch } : destination)));
  return (
    <section className="flex flex-col gap-3" aria-labelledby={headingId}>
      <h3 id={headingId} className="text-sm font-medium">
        Trusted destinations
      </h3>
      <p className="-mt-2 text-xs text-muted-foreground">Instant withdrawals can only go to these wallets, within your limit. Labels stay in this browser.</p>
      {destinations.length === 0 ? <p className="text-xs text-muted-foreground">No trusted destinations. Every withdrawal will use the delayed request flow.</p> : null}
      {destinations.map((destination, index) => (
        <div key={index} className="grid gap-3 rounded-lg bg-muted p-3 sm:grid-cols-[10rem_1fr_auto] sm:items-end">
          <Field
            label={`Destination ${index + 1} label (optional)`}
            value={destination.label}
            maxLength={40}
            onChange={(event) => update(index, { label: event.target.value })}
          />
          <Field
            label={`Destination ${index + 1} address`}
            value={destination.address}
            autoComplete="off"
            spellCheck={false}
            error={errors[index]}
            onChange={(event) => update(index, { address: event.target.value })}
          />
          <Button
            variant="ghost"
            className="h-10"
            onClick={() => onChange(destinations.filter((_, current) => current !== index))}
            aria-label={`Remove destination ${index + 1}`}
          >
            Remove
          </Button>
        </div>
      ))}
      {error ? (
        <p role="alert" className="text-xs text-emergency-ink">
          {error}
        </p>
      ) : null}
      <div>
        <ActionButton
          variant="secondary"
          onClick={() => onChange([...destinations, { label: "", address: "" }])}
          disabledReason={destinations.length >= MAX_TRUSTED ? "A vault can have at most 10 trusted destinations." : undefined}
        >
          Add destination
        </ActionButton>
      </div>
      <p className="text-xs text-muted-foreground">{SAME_SEED_WARNING}</p>
    </section>
  );
}
