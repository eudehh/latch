"use client";

import { SnowflakeIcon } from "lucide-react";

import { ActionButton } from "@/components/latch/ActionButton";
import { PageIntro } from "@/components/latch/PageIntro";
import { StatusPill } from "@/components/latch/StatusPill";
import { WalletIdentity } from "@/components/latch/WalletIdentity";
import type { ActivityItem, VaultModel } from "@/contracts/models";
import { shortAddress } from "@/domain/amount";
import type { VaultCapabilities } from "@/domain/capabilities";
import { HEADLINE, ROLE_TITLE } from "@/domain/overview";
import { PROTECTION_COPY, protectionState } from "@/domain/protection";
import { newestActivity } from "@/domain/withdrawal";
import { latestFreeze } from "@/views/emergency/latest-freeze";

const when = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });

export interface OverviewHeaderProps {
  vault: VaultModel;
  state: ReturnType<typeof protectionState>;
  activity: ActivityItem[] | undefined;
  watching: boolean;
  isOwner: boolean;
  caps: VaultCapabilities;
  gate: string | undefined;
  onDeposit: () => void;
  onWithdraw: () => void;
  onFreeze: () => void;
}

export function OverviewHeader({ vault, state, activity, watching, isOwner, caps, gate, onDeposit, onWithdraw, onFreeze }: OverviewHeaderProps) {
  const copy = PROTECTION_COPY[state];
  const headline = watching ? HEADLINE[state].replace("Your vault", "This vault") : HEADLINE[state];
  const freeze = vault.status === "frozen" && activity ? latestFreeze(vault, newestActivity(activity)) : null;

  return (
    <PageIntro
      title={headline}
      meta={
        <>
          <StatusPill tone={copy.tone} icon={vault.status === "frozen" ? "frozen" : undefined} size="sm">
            {copy.label}
          </StatusPill>
          {vault.status === "frozen" ? (
            <span>
              {freeze
                ? `Frozen by ${freeze.role ? ROLE_TITLE[freeze.role] : freeze.actor ? shortAddress(freeze.actor) : "an unknown key"}${freeze.blockTime ? ` · ${when.format(new Date(freeze.blockTime * 1_000))}` : ""}`
                : activity
                  ? "Who froze it isn't in recent events."
                  : "Reading who froze it…"}
            </span>
          ) : (
            <span>{copy.detail}</span>
          )}
          <span className="basis-full"><WalletIdentity kind="vault" address={vault.address} name="Vault" size="sm" /></span>
        </>
      }
      actions={
        <>
          <ActionButton variant="secondary" className="h-10 rounded-full px-4" onClick={onFreeze} disabledReason={gate ?? (caps.freeze.allowed ? undefined : caps.freeze.reason)}>
            <SnowflakeIcon className="size-4.5" />
            Freeze
          </ActionButton>
          <ActionButton
            variant="secondary"
            className="h-10 rounded-full px-4"
            onClick={onWithdraw}
            disabledReason={gate ?? (caps.withdrawTrusted.allowed ? undefined : caps.withdrawTrusted.reason)}
          >
            Withdraw
          </ActionButton>
          <ActionButton className="h-10 rounded-full px-5" onClick={onDeposit} disabledReason={gate ?? (isOwner ? undefined : "Connect this vault's owner to deposit from its token account.")}>
            Deposit
          </ActionButton>
        </>
      }
    />
  );
}
