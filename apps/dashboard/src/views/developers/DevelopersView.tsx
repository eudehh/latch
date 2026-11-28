"use client";

import { VETO_PROGRAM_ID } from "@veto/sdk";
import { useMemo } from "react";

import { PageContainer } from "@/components/latch/PageContainer";
import { PageIntro } from "@/components/latch/PageIntro";
import { useIntegrations } from "@/integrations/providers";

import { ConnectCard } from "./ConnectCard";
import { ExampleCard } from "./ExampleCard";
import { absoluteUrl, buildSnippets } from "./snippets";
import { WalletFitNote } from "./WalletFitNote";

export function DevelopersView() {
  const { config } = useIntegrations();
  const programId = VETO_PROGRAM_ID.toBase58();
  const watchtowerUrl = absoluteUrl(config.watchtowerHttp, window.location.origin);
  const snippets = useMemo(
    () =>
      buildSnippets({
        programId,
        cluster: config.cluster,
        mint: config.mint,
        mintSymbol: config.mintSymbol,
        mintDecimals: config.mintDecimals,
        watchtowerUrl,
      }),
    [programId, config.cluster, config.mint, config.mintSymbol, config.mintDecimals, watchtowerUrl],
  );

  return (
    <PageContainer>
      <PageIntro title="Developers" meta="Add Latch to a wallet: the program, the token it protects, and the watchtower it reports to." />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-start">
        <div className="flex min-w-0 flex-col gap-4">
          <ConnectCard programId={programId} config={config} healthUrl={`${watchtowerUrl}/healthz`} />
          <WalletFitNote />
        </div>
        <ExampleCard snippets={snippets} />
      </div>
    </PageContainer>
  );
}
