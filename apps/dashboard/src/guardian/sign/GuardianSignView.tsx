"use client";

import Link from "next/link";

import { ActionButton } from "@/components/latch/ActionButton";
import { DashboardCard } from "@/components/latch/DashboardCard";
import { ErrorState } from "@/components/latch/ErrorState";
import { PageContainer } from "@/components/latch/PageContainer";
import { PageIntro } from "@/components/latch/PageIntro";
import { explorerUrl } from "@/integrations/config";
import { useIntegrations } from "@/integrations/providers";

import { SummaryItem } from "./SummaryItem";
import { useGuardianSign } from "./use-guardian-sign";

const REFUSALS = {
  empty: "This request contains no instructions.",
  "foreign-program": "This request includes an instruction for a program other than Latch. It was not built by the Latch app, so it will not be signed.",
  "durable-nonce": "This request uses a durable nonce, so it would never expire and could be replayed later. Latch refuses it. Ask the owner to start over from the app.",
  undecodable: "This request could not be read as a Latch instruction, so it will not be signed.",
} as const;

export function GuardianSignView() {
  const { config } = useIntegrations();
  const { tx, result, guardian, fresh, submit } = useGuardianSign();

  if (!tx || !result) {
    return (
      <PageContainer>
        <PageIntro title="Co-sign a request" meta={<span>The owner&apos;s co-sign link or QR code opens this page with the transaction to review.</span>} />
        <DashboardCard>
          <ErrorState title="This link does not hold a transaction">Ask the owner to open the co-sign step again and share the new link or QR code.</ErrorState>
        </DashboardCard>
      </PageContainer>
    );
  }
  if (!result.ok) {
    return (
      <PageContainer>
        <DashboardCard>
          <ErrorState title="Latch will not sign this">{REFUSALS[result.reason]}</ErrorState>
        </DashboardCard>
      </PageContainer>
    );
  }

  const { summary } = result;
  const forMe = summary.signers.includes(guardian);
  const blockedReason = !forMe
    ? "This request does not ask for this browser's guardian key."
    : !summary.ownerSigned
      ? "The owner has not signed this request yet."
      : fresh === false
        ? "This request expired. Ask the owner to start over."
        : undefined;

  if (submit.signature) {
    return (
      <PageContainer>
        <DashboardCard className="flex flex-col items-start gap-3">
          <h1 className="text-2xl font-normal">Signed and submitted</h1>
          <p className="text-sm text-muted-foreground">Both signatures are on chain. The owner&apos;s screen will update on its own.</p>
          <a className="inline-flex min-h-11 items-center rounded-md text-sm underline underline-offset-3 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none" href={explorerUrl(config, "tx", submit.signature)} target="_blank" rel="noreferrer">
            View transaction
          </a>
          <Link className="inline-flex min-h-11 items-center rounded-md text-sm underline underline-offset-3 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none" href="/guardian">
            Back to your vaults
          </Link>
        </DashboardCard>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <PageIntro
        title="Review before you sign"
        meta={
          <span>
            The owner asks for your signature. Check every line; once you sign and submit, it takes effect immediately. These details are read from the
            transaction itself, not from the owner&apos;s screen.
          </span>
        }
      />
      <section className="grid items-start gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(18rem,25rem)]">
        <ul className="flex min-w-0 flex-col gap-3">
          {summary.items.map((item, i) => (
            <SummaryItem key={i} item={item} />
          ))}
        </ul>
        <DashboardCard aria-label="Sign" className="relative flex flex-col gap-3">
          {!forMe ? (
            <p role="alert" className="text-sm text-emergency-ink">
              This request is for a different key. Your guardian key here is <code className="font-mono break-all">{guardian}</code>.
            </p>
          ) : null}
          {fresh === false ? (
            <p role="alert" className="text-sm text-emergency-ink">
              This request has expired. Ask the owner to press Start over and share the new link.
            </p>
          ) : null}
          {submit.error ? (
            <p role="alert" className="text-sm text-emergency-ink">
              {submit.error}
            </p>
          ) : null}
          <ActionButton className="min-h-11" loading={submit.isPending} disabledReason={blockedReason} onClick={submit.mutate}>
            Sign and submit
          </ActionButton>
          <p className="text-xs text-muted-foreground">Links expire after roughly a minute. If it does, nothing is lost: the owner starts again.</p>
        </DashboardCard>
      </section>
    </PageContainer>
  );
}
