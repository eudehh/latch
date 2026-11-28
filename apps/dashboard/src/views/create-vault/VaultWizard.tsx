"use client";

import { useState } from "react";

import { ActionButton } from "@/components/latch/ActionButton";
import { Button } from "@/components/ui/button";
import { validateVaultForm, type ValidatedVaultForm, type VaultFormErrors, type VaultFormInput } from "@/domain/vault-form";
import { errorsForStep, stepHasErrors, WIZARD_STEPS } from "@/domain/vault-wizard";

import { GuardianStep } from "./GuardianStep";
import { ReviewStep } from "./ReviewStep";
import { RulesStep } from "./RulesStep";
import { SafetyStep } from "./SafetyStep";
import { WizardStepper } from "./WizardStepper";

export interface VaultWizardProps {
  owner: string;
  decimals: number;
  symbol: string;
  watchtowerConfigured: boolean;
  disabledReason?: string;
  onCancel: () => void;
  onReady: (form: ValidatedVaultForm) => void;
}

const INITIAL: VaultFormInput = {
  guardian: "",
  safeAddress: "",
  dailyLimit: "100",
  delaySeconds: 86_400,
  mode: "strict",
  trusted: [],
  watchtower: false,
};

export function VaultWizard({ owner, decimals, symbol, watchtowerConfigured, disabledReason, onCancel, onReady }: VaultWizardProps) {
  const [input, setInput] = useState<VaultFormInput>({ ...INITIAL, watchtower: watchtowerConfigured });
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<VaultFormErrors>({ destinations: [] });
  const last = step === WIZARD_STEPS.length - 1;
  const change = (patch: Partial<VaultFormInput>) => setInput((current) => ({ ...current, ...patch }));
  const shown = errorsForStep(errors, step);

  function next() {
    const result = validateVaultForm(input, owner, decimals);
    const found = result.ok ? { destinations: [] } : result.errors;
    if (stepHasErrors(found, step)) {
      setErrors(found);
      return;
    }
    if (last) {
      if (result.ok && !disabledReason) onReady(result.value);
      return;
    }
    goTo(step + 1);
  }

  function goTo(target: number) {
    setErrors({ destinations: [] });
    setStep(target);
  }

  return (
    <form
      className="relative flex min-w-0 flex-col gap-6 [&_input]:scroll-my-6"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        next();
      }}
    >
      <WizardStepper current={step} />
      {step === 0 ? <GuardianStep input={input} change={change} errors={shown} /> : null}
      {step === 1 ? <RulesStep input={input} change={change} errors={shown} symbol={symbol} /> : null}
      {step === 2 ? <SafetyStep input={input} change={change} errors={shown} watchtowerConfigured={watchtowerConfigured} /> : null}
      {last ? <ReviewStep input={input} errors={shown} symbol={symbol} /> : null}
      {last && disabledReason ? <p className="text-sm text-muted-foreground">{disabledReason}</p> : null}
      <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between [&>button]:min-h-11 [&>button]:w-full sm:[&>button]:w-auto">
        <Button type="button" variant="ghost" onClick={() => (step === 0 ? onCancel() : goTo(step - 1))}>
          {step === 0 ? "Cancel" : "Back"}
        </Button>
        <ActionButton type="submit" disabledReason={last ? disabledReason : undefined}>
          {last ? "Create and send to guardian" : "Continue"}
        </ActionButton>
      </div>
    </form>
  );
}
