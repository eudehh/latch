"use client";

import { PublicKey } from "@solana/web3.js";
import { useState } from "react";

import { CosignDialog } from "@/cosign/CosignDialog";
import type { Address, SecurityMode, VaultModel } from "@/contracts/models";
import { formatAmount, parseAmount } from "@/domain/amount";
import type { VaultCapabilities } from "@/domain/capabilities";
import {
  FIELD_LABEL,
  SIGNER_COPY,
  classifyPolicyChange,
  hoursToSeconds,
  requiredSigners,
  validateDelay,
} from "@/domain/policy-change";
import { useIntegrations } from "@/integrations/providers";
import { qk } from "@/queries/hooks";
import { useTransaction } from "@/queries/use-transaction";
import { pushToast } from "@/state/app-state";
import { ActionButton } from "@/components/latch/ActionButton";
import { CardHeader } from "@/components/latch/CardHeader";
import { DashboardCard } from "@/components/latch/DashboardCard";
import { Field } from "@/components/latch/Field";
import { ModeChoice } from "@/views/create-vault/ModeChoice";

import { toSdkPolicy, toVaultRef } from "./vault-ref";

interface Props {
  vault: VaultModel;
  caps: VaultCapabilities;
  wallet: Address | null;
  gate: string | undefined;
}

export function PolicyForm({ vault, caps, wallet, gate }: Props) {
  const { veto } = useIntegrations();
  const { execute, busy } = useTransaction();
  const { policy } = vault;
  const initialHours = String(policy.delaySeconds / 3_600);

  const [limit, setLimit] = useState(formatAmount(policy.dailyLimit, { withSymbol: false, minFraction: 0 }));
  const [hours, setHours] = useState(initialHours);
  const [mode, setMode] = useState<SecurityMode>(policy.mode);
  const [cosigning, setCosigning] = useState(false);

  const limitRaw = parseAmount(limit, policy.dailyLimit.decimals);
  const delaySeconds = hours === initialHours ? policy.delaySeconds : hoursToSeconds(hours);
  const limitError = limitRaw === null ? `Enter an amount with at most ${policy.dailyLimit.decimals} decimals.` : undefined;
  const delayError = delaySeconds === null ? "Enter a whole number of hours." : (validateDelay(delaySeconds) ?? undefined);

  const next =
    limitRaw !== null && delaySeconds !== null && !delayError
      ? { safeAddress: policy.safeAddress, dailyLimit: limitRaw, delaySeconds, mode }
      : null;
  const change = next ? classifyPolicyChange(policy, next) : null;
  const signers = change ? requiredSigners(change) : null;

  const isOwner = wallet === vault.owner;
  const invalidate = [qk.vault(vault.address), qk.vaultsByOwner(vault.owner), qk.vaultsByGuardian(vault.guardian), qk.requests(vault.address)];

  const blocked = gate ??
    (!next || !change || change.kind === "none"
      ? "Change a value to continue."
      : change.kind === "tighten"
        ? caps.tightenPolicy.allowed
          ? undefined
          : caps.tightenPolicy.reason
        : !isOwner
          ? "Start from the owner's wallet. The guardian co-signs on its own device."
          : caps.relaxPolicy.allowed
            ? undefined
            : caps.relaxPolicy.reason);

  const apply = async () => {
    if (!next || !change || change.kind === "none") return;
    if (change.kind === "relax") {
      setCosigning(true);
      return;
    }
    await execute({
      title: "Tighten policy",
      run: async (signer) => {
        const ix = await veto.ix.tightenPolicy(toVaultRef(vault), signer.publicKey, toSdkPolicy(next));
        return veto.send([ix], [signer]);
      },
      invalidate,
    });
  };

  return (
    <DashboardCard className="relative flex flex-col gap-4">
      <CardHeader title="Change policy" />
      <p className="-mt-2 text-sm text-muted-foreground">
        Stricter rules take effect with one signature. Looser rules need the guardian too, so a stolen owner key can&apos;t weaken them.
      </p>
      <form
        className="flex min-w-0 flex-col gap-4 [&_input]:scroll-my-6"
        onSubmit={(e) => {
          e.preventDefault();
          void apply();
        }}
      >
        <Field
          label="Daily limit"
          inputMode="decimal"
          value={limit}
          onChange={(e) => setLimit(e.target.value)}
          suffix={policy.dailyLimit.symbol}
          error={limitError}
          hint="Most that can leave per 24 hours to trusted destinations."
        />
        <Field
          label="Timelock"
          inputMode="numeric"
          value={hours}
          onChange={(e) => setHours(e.target.value)}
          suffix="hours"
          error={delayError}
          hint="Between 1 hour and 30 days."
        />
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium">Security mode</legend>
          <ModeChoice name="policy-mode" value="standard" current={mode} onSelect={setMode} title="Standard">
            Executes after the timelock unless cancelled.
          </ModeChoice>
          <ModeChoice name="policy-mode" value="strict" current={mode} onSelect={setMode} title="Strict">
            The guardian must approve each request too.
          </ModeChoice>
        </fieldset>

        <div className="flex flex-col gap-3 border-t border-border/60 pt-4">
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {change && change.kind !== "none" && signers ? (
              <>
                <strong className="font-medium text-foreground">{describe(change)}</strong> {SIGNER_COPY[signers]}
              </>
            ) : (
              "Nothing to change yet."
            )}
          </p>
          <div>
            <ActionButton type="submit" className="min-h-11 w-full px-4 sm:w-auto" loading={busy} disabledReason={blocked}>
              {change?.kind === "relax" ? "Ask guardian to co-sign" : "Apply change"}
            </ActionButton>
          </div>
        </div>
      </form>

      {next && (
        <CosignDialog
          open={cosigning}
          title="Relax policy"
          guardian={new PublicKey(vault.guardian)}
          buildInstructions={async (owner) => [
            await veto.ix.updatePolicy({ ...toVaultRef(vault), owner }, new PublicKey(vault.guardian), toSdkPolicy(next)),
          ]}
          invalidate={invalidate}
          onConfirmed={() => {
            setCosigning(false);
            pushToast({ title: "Relax policy", phase: "confirmed", message: "Both signatures confirmed." });
          }}
          onClose={() => setCosigning(false)}
        />
      )}
    </DashboardCard>
  );
}

function describe(change: ReturnType<typeof classifyPolicyChange>): string {
  if (change.kind === "none") return "";
  const names = (fields: readonly (keyof typeof FIELD_LABEL)[]) => fields.map((f) => FIELD_LABEL[f].toLowerCase()).join(", ");
  return change.kind === "relax" ? `Loosens ${names(change.relaxed)}.` : `Tightens ${names(change.tightened)}.`;
}
