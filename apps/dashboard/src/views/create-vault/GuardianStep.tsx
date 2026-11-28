import { ExternalLink } from "lucide-react";

import { Field } from "@/components/latch/Field";
import type { VaultFormErrors, VaultFormInput } from "@/domain/vault-form";

import { StepHeading } from "./StepHeading";

export interface StepProps {
  input: VaultFormInput;
  change: (patch: Partial<VaultFormInput>) => void;
  errors: VaultFormErrors;
}

export function GuardianStep({ input, change, errors }: StepProps) {
  return (
    <div className="flex flex-col gap-5">
      <StepHeading title="Who is your guardian?">
        A second key on another device. It approves big withdrawals, freezes the vault and rescues funds, but can never send them anywhere except your safe address.
      </StepHeading>
      <Field
        label="Guardian address"
        placeholder="Paste a Solana address"
        value={input.guardian}
        onChange={(event) => change({ guardian: event.target.value })}
        error={errors.guardian}
        autoComplete="off"
        spellCheck={false}
        autoFocus
      />
      <a
        href="/guardian"
        target="_blank"
        rel="noopener noreferrer"
        className="flex min-h-11 items-center justify-between gap-3 rounded-xl bg-lavender px-4 py-3 text-sm motion-safe:transition-colors hover:bg-lavender-strong focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <span className="flex flex-col">
          <span className="font-medium text-foreground">No guardian yet?</span>
          <span className="text-muted-foreground">Open the guardian app on your phone or another browser and copy its address.</span>
        </span>
        <ExternalLink aria-hidden className="size-4 shrink-0 text-indigo" />
      </a>
    </div>
  );
}
