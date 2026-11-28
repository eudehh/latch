"use client";

import { DashboardCard } from "@/components/latch/DashboardCard";
import { WalletIdentity } from "@/components/latch/WalletIdentity";
import { amount, formatAmount, formatDuration } from "@/domain/amount";
import { itemWeakenings, WEAKENING_COPY, type InstructionSummary } from "@/domain/cosign";
import { useIntegrations } from "@/integrations/providers";

import { PolicyCompare } from "./PolicyCompare";
import { SummaryRow as Row } from "./SummaryRow";

const TITLES: Partial<Record<InstructionSummary["kind"], string>> = {
  createVault: "Create a vault with you as guardian",
  updatePolicy: "Change the withdrawal policy",
  tightenPolicy: "Tighten the withdrawal policy",
  addTrustedAddress: "Add a trusted destination",
  removeTrustedAddress: "Remove a trusted destination",
  rotateGuardian: "Replace the guardian",
  authorizeWatchtower: "Authorize a watchtower",
};

export function SummaryItem({ item }: { item: InstructionSummary }) {
  const { config } = useIntegrations();
  const weakens = itemWeakenings(item);

  return (
    <li>
      <DashboardCard className="flex flex-col gap-3">
        <h3 className="text-lg font-medium">{TITLES[item.kind] ?? (item.kind === "other" ? item.name : "")}</h3>
        {weakens.length > 0 ? (
          <div role="alert" className="rounded-lg bg-pending-wash p-3 text-sm text-pending-ink">
            <p className="font-medium">This weakens the vault&apos;s protection</p>
            <ul className="mt-1 list-disc pl-5">
              {weakens.map((w) => (
                <li key={w}>{WEAKENING_COPY[w]}</li>
              ))}
            </ul>
          </div>
        ) : null}
        {item.kind === "createVault" ? (
          <dl>
            <Row label="Owner">
              <WalletIdentity kind="owner" address={item.owner} size="sm" />
            </Row>
            <Row label="Guardian (you)">
              <WalletIdentity kind="guardian" address={item.guardian} size="sm" />
            </Row>
            <Row label="Token mint">
              <WalletIdentity kind="mint" address={item.mint} size="sm" />
              {config.mint !== item.mint ? <span className="text-xs text-emergency-ink">Not the mint this app supports.</span> : null}
            </Row>
            <Row label="Safe address">
              <WalletIdentity kind="safe" address={item.policy.safeAddress} size="sm" />
            </Row>
            <Row label="Daily limit">{formatAmount(amount(item.policy.dailyLimit, { decimals: config.mintDecimals, symbol: config.mintSymbol }))}</Row>
            <Row label="Timelock">{formatDuration(item.policy.delaySeconds)}</Row>
            <Row label="Mode">{item.policy.mode === "strict" ? "Strict: you approve every non-trusted withdrawal" : "Standard"}</Row>
            <Row label="Trusted addresses">
              {item.trusted.length === 0 ? (
                "None"
              ) : (
                <ul className="flex flex-col gap-1">
                  {item.trusted.map((t) => (
                    <li key={t}>
                      <WalletIdentity kind="trusted" address={t} size="sm" />
                    </li>
                  ))}
                </ul>
              )}
            </Row>
          </dl>
        ) : null}
        {item.kind === "updatePolicy" || item.kind === "tightenPolicy" ? <PolicyCompare before={item.before} after={item.after} /> : null}
        {item.kind === "addTrustedAddress" || item.kind === "removeTrustedAddress" ? (
          <dl>
            <Row label="Address">
              <WalletIdentity kind="trusted" address={item.wallet} size="sm" />
            </Row>
          </dl>
        ) : null}
        {item.kind === "rotateGuardian" ? (
          <dl>
            <Row label="New guardian">
              <WalletIdentity kind="guardian" address={item.newGuardian} size="sm" />
            </Row>
          </dl>
        ) : null}
        {item.kind === "authorizeWatchtower" ? (
          <dl>
            <Row label="Watchtower key">
              <WalletIdentity kind="watchtower" address={item.watchtower} size="sm" />
            </Row>
          </dl>
        ) : null}
      </DashboardCard>
    </li>
  );
}
