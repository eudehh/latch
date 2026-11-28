import { formatVaultDelay, type VaultFormErrors, type VaultFormInput } from "@/domain/vault-form";
import { shortAddress } from "@/domain/amount";

import { StepHeading } from "./StepHeading";

export interface ReviewStepProps {
  input: VaultFormInput;
  errors: VaultFormErrors;
  symbol: string;
}

export function ReviewStep({ input, errors, symbol }: ReviewStepProps) {
  const trusted = input.trusted.filter((destination) => destination.address.trim());
  const rows: [string, string][] = [
    ["Guardian", shortAddress(input.guardian.trim())],
    ["Instant limit", `${input.dailyLimit} ${symbol} per day, trusted wallets only`],
    ["Everything else", `Waits ${formatVaultDelay(input.delaySeconds)}${input.mode === "strict" ? " and needs your guardian" : ""}`],
    ["Safe address", shortAddress(input.safeAddress.trim())],
    ["Trusted wallets", trusted.length ? trusted.map((destination) => destination.label || shortAddress(destination.address.trim())).join(", ") : "None yet"],
    ["Watchtower", input.watchtower ? "Can freeze suspicious withdrawals" : "Off"],
  ];
  return (
    <div className="flex flex-col gap-5">
      <StepHeading title="Review and create">
        Your wallet signs first, then your guardian co-signs from their device. Nothing moves until you deposit.
      </StepHeading>
      <dl className="divide-y divide-border rounded-xl border border-border">
        {rows.map(([term, value]) => (
          <div key={term} className="grid min-w-0 gap-1 px-4 py-3 sm:grid-cols-[8rem_minmax(0,1fr)] sm:items-baseline sm:gap-4">
            <dt className="text-sm text-muted-foreground">{term}</dt>
            <dd className="min-w-0 text-sm font-medium text-foreground [overflow-wrap:anywhere] sm:text-right">{value}</dd>
          </div>
        ))}
      </dl>
      {errors.owner ? (
        <p role="alert" className="text-sm text-emergency-ink">
          {errors.owner}
        </p>
      ) : null}
    </div>
  );
}
