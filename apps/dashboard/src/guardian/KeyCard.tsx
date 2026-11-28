"use client";

import { DropletsIcon } from "lucide-react";

import { ActionButton } from "@/components/latch/ActionButton";
import { CardHeader } from "@/components/latch/CardHeader";
import { CopyButton } from "@/components/latch/CopyButton";
import { DashboardCard } from "@/components/latch/DashboardCard";
import { shortAddress } from "@/domain/amount";

import { getGuardianKey } from "./guardian-key";
import { airdropMessage, useAirdrop, useSolBalance } from "./hooks";

const LAMPORTS_PER_SOL = 1_000_000_000;

export function KeyCard() {
  const { keypair, persisted } = getGuardianKey();
  const address = keypair.publicKey.toBase58();
  const balance = useSolBalance(address);
  const airdrop = useAirdrop(address);
  const sol = balance.data === undefined ? null : balance.data / LAMPORTS_PER_SOL;

  return (
    <DashboardCard aria-labelledby="guardian-key-title" className="relative flex flex-col gap-4">
      <CardHeader
        className="flex-col items-start sm:flex-row sm:items-center xl:flex-col xl:items-start [&>div]:max-w-full [&>div]:shrink"
        title={<span id="guardian-key-title">This device&apos;s guardian key</span>}
        action={
          <span className="rounded-full border border-dashed border-pending px-2.5 py-0.5 text-xs text-pending-ink">
            {persisted ? "Demo key, stored in this browser" : "Demo key, lost when this tab closes"}
          </span>
        }
      />
      <div className="flex min-w-0 items-center gap-2 rounded-lg bg-muted px-3 py-2 [&>button]:min-h-11 [&>button]:min-w-11">
        <code className="min-w-0 flex-1 font-mono text-sm [overflow-wrap:anywhere]" title={address}>
          {address}
        </code>
        <CopyButton value={address} label="Copy guardian address" />
      </div>
      <p className="text-sm text-muted-foreground">
        Give <strong className="font-medium text-foreground">{shortAddress(address)}</strong> to the vault owner as their guardian. Anyone who can read this
        browser&apos;s storage can act as this guardian, so never use it with real funds.
      </p>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4">
        <p className="text-sm">
          <span className="text-muted-foreground">Fee balance </span>
          <span className="font-medium">{sol === null ? "Checking" : `${sol.toLocaleString("en-US", { maximumFractionDigits: 4 })} SOL`}</span>
        </p>
        <ActionButton className="min-h-11 w-full sm:w-auto" variant="secondary" loading={airdrop.isPending} onClick={() => airdrop.mutate()}>
          <DropletsIcon aria-hidden />
          Get test SOL
        </ActionButton>
      </div>
      {airdrop.isError ? (
        <p role="alert" className="text-sm text-emergency-ink">
          {airdropMessage(airdrop.error)}
        </p>
      ) : null}
    </DashboardCard>
  );
}
