"use client";

import { ArrowLeftRightIcon, RadarIcon, ShieldCheckIcon, TimerIcon } from "lucide-react";

import type { ActivityItem, RequestModel, VaultModel, WatchtowerService } from "@/contracts/models";
import { amount, formatAmount, formatCountdown } from "@/domain/amount";
import { dailyDeposits, dailyOutflows, lastWatchtowerDecision, openRequests, type InstantWindow } from "@/domain/overview";
import { relativeEventTime } from "@/domain/withdrawal";

import { KpiCard } from "./KpiCard";

export interface OverviewKpisProps {
  vault: VaultModel;
  window: InstantWindow | null;
  requests: RequestModel[] | undefined;
  activity: ActivityItem[] | undefined;
  service: WatchtowerService;
  knownWatchtower: string | null;
  now: number;
}

const plain = (raw: bigint, vault: VaultModel) => formatAmount(amount(raw, vault.policy.dailyLimit), { withSymbol: false });

export function OverviewKpis({ vault, window, requests, activity, service, knownWatchtower, now }: OverviewKpisProps) {
  const symbol = vault.policy.dailyLimit.symbol;
  const open = requests ? openRequests(requests) : null;
  const deposits = activity ? dailyDeposits(activity, now) : null;
  const outflows = activity ? dailyOutflows(activity, now) : null;
  const decision = activity ? lastWatchtowerDecision(vault, activity) : null;
  const ours = vault.watchtower !== null && vault.watchtower === knownWatchtower;
  const towerValue = !vault.watchtower ? "Off" : ours && service.state === "offline" ? "Unreachable" : "On";
  const towerDetail = !vault.watchtower
    ? "Not authorized for this vault"
    : decision
      ? `Last: ${decision.kind} the vault ${relativeEventTime(decision.blockTime, now)}`
      : ours
        ? service.state === "online"
          ? "Online · no action in recent events"
          : "Service not answering"
        : "External watchtower key";

  return (
    <section className="@container" aria-label="Key figures">
      <div className="grid grid-cols-1 gap-3 @min-[36rem]:grid-cols-2 @min-[72rem]:grid-cols-4">
        <KpiCard
          label="Protected balance"
          highlight
          icon={ShieldCheckIcon}
          value={vault.balance ? plain(vault.balance.raw, vault) : "Unavailable"}
          suffix={vault.balance ? symbol : undefined}
          detail={<span>{vault.balance ? "Inside the vault, under its policy" : "Balance could not be read"}</span>}
          bars={deposits ? { values: deposits, className: "bg-protected", label: "Deposits per day, last 6 days, from recent on-chain events" } : null}
        />
        <KpiCard
          label="Available instantly today"
          icon={TimerIcon}
          loading={window === null}
          value={window ? plain(window.available, vault) : null}
          suffix={symbol}
          detail={
            <span>
              {vault.status === "frozen"
                ? "Frozen: nothing can leave"
                : window?.resetsAt
                  ? `Resets ${formatCountdown(window.resetsAt, now)} · of ${plain(vault.policy.dailyLimit.raw, vault)}`
                  : `Full daily limit · trusted only`}
            </span>
          }
          bars={outflows ? { values: outflows, className: "bg-indigo", label: "Withdrawals per day, last 6 days, from recent on-chain events" } : null}
        />
        <KpiCard
          label="Open requests"
          icon={ArrowLeftRightIcon}
          loading={open === null}
          value={open?.length ?? null}
          detail={<span>Reserved {formatAmount(vault.outstanding)}</span>}
        />
        <KpiCard label="Watchtower" icon={RadarIcon} value={towerValue} detail={<span>{towerDetail}</span>} />
      </div>
    </section>
  );
}
