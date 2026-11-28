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
        <div key={index} className="grid min-w-0 gap-3 rounded-lg bg-muted p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:items-end">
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
            className="min-h-11 sm:col-span-2 sm:justify-self-end"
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
          className="min-h-11 w-full sm:w-auto"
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
