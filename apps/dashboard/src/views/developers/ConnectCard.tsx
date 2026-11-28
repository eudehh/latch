import { CardHeader } from "@/components/latch/CardHeader";
import { DashboardCard } from "@/components/latch/DashboardCard";
import type { AppConfig } from "@/integrations/config";

import { ConnectField } from "./ConnectField";

export interface ConnectCardProps {
  programId: string;
  config: Pick<AppConfig, "cluster" | "mint" | "mintSymbol" | "mintDecimals" | "watchtower">;
  healthUrl: string;
}

export function ConnectCard({ programId, config, healthUrl }: ConnectCardProps) {
  return (
    <DashboardCard className="flex flex-col gap-5">
      <CardHeader title="Connect" />
      <dl className="flex flex-col gap-4">
        <ConnectField label="Program ID" value={programId} />
        <ConnectField label="Network" value={config.cluster} />
        <ConnectField
          label="Supported token mint"
          value={config.mint}
          detail={`${config.mintSymbol}, ${config.mintDecimals} decimals`}
          missing="No mint is configured for this deployment (NEXT_PUBLIC_VETO_MINT), so vaults can't be created yet."
        />
        <ConnectField
          label="Watchtower public key"
          value={config.watchtower}
          missing="No watchtower is configured (NEXT_PUBLIC_WATCHTOWER_PUBKEY). Vaults still work; only the guardian can freeze."
        />
        <ConnectField label="Watchtower health URL" value={healthUrl} />
      </dl>
    </DashboardCard>
  );
}
