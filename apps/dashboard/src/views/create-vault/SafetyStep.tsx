import { Field } from "@/components/latch/Field";

import type { StepProps } from "./GuardianStep";
import { StepHeading } from "./StepHeading";
import { TrustedDestinations } from "./TrustedDestinations";

export function SafetyStep({ input, change, errors, watchtowerConfigured }: StepProps & { watchtowerConfigured: boolean }) {
  return (
    <div className="flex flex-col gap-6">
      <StepHeading title="Add your safety nets">
        Where funds go in an emergency, which wallets you pay often, and who keeps watch while you sleep.
      </StepHeading>
      <Field
        label="Safe address"
        placeholder="A cold wallet with a different seed"
        value={input.safeAddress}
        onChange={(event) => change({ safeAddress: event.target.value })}
        error={errors.safeAddress}
        autoComplete="off"
        spellCheck={false}
        hint="The only place a rescue can ever send funds."
      />
      <TrustedDestinations destinations={input.trusted} onChange={(trusted) => change({ trusted })} errors={errors.destinations} error={errors.trusted} />
      <label className="relative flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-border p-4 has-[:checked]:border-indigo has-[:checked]:bg-lavender has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring">
        <input
          type="checkbox"
          className="mt-0.5 size-4 shrink-0 accent-foreground"
          checked={input.watchtower}
          disabled={!watchtowerConfigured}
          onChange={(event) => change({ watchtower: event.target.checked })}
        />
        <span className="flex flex-col gap-0.5">
          <span className="text-sm font-medium">Let the watchtower freeze suspicious withdrawals</span>
          <span className="text-xs text-muted-foreground">
            {watchtowerConfigured
              ? "It can freeze or cancel, never move funds. Only your guardian can switch it off."
              : "No watchtower is configured on this network. You can add one later with your guardian."}
          </span>
        </span>
      </label>
    </div>
  );
}
