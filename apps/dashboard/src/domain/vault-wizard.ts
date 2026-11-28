import type { VaultFormErrors } from "./vault-form";

export const WIZARD_STEPS = [
  { id: "guardian", title: "Guardian", fields: ["guardian"] },
  { id: "rules", title: "Rules", fields: ["dailyLimit", "delaySeconds", "mode"] },
  { id: "safety", title: "Safety nets", fields: ["safeAddress", "trusted", "destinations"] },
  { id: "review", title: "Review", fields: ["owner"] },
] as const satisfies readonly { id: string; title: string; fields: readonly (keyof VaultFormErrors)[] }[];

export type WizardStepId = (typeof WIZARD_STEPS)[number]["id"];

export const LIMIT_PRESETS = ["50", "100", "250", "1000"] as const;
export const DELAY_PRESETS = [3_600, 86_400, 259_200, 604_800] as const;

/** Only the errors that belong to one step, so later steps don't nag before the user reaches them. */
export function errorsForStep(errors: VaultFormErrors, step: number): VaultFormErrors {
  const fields: readonly (keyof VaultFormErrors)[] = WIZARD_STEPS[step]?.fields ?? [];
  const scoped: VaultFormErrors = { destinations: fields.includes("destinations") ? errors.destinations : [] };
  for (const field of fields) {
    if (field !== "destinations") scoped[field] = errors[field];
  }
  return scoped;
}

export function stepHasErrors(errors: VaultFormErrors, step: number): boolean {
  const scoped = errorsForStep(errors, step);
  return Object.entries(scoped).some(([key, value]) => key !== "destinations" && !!value) || scoped.destinations.some(Boolean);
}
