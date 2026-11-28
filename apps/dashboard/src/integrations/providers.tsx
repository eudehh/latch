"use client";

//! Composition root for integrations: config, RPC connection, SDK, wallet
//! adapter (Wallet Standard auto-detection, no per-wallet packages), gateways.

import { ConnectionProvider, WalletProvider, useConnection } from "@solana/wallet-adapter-react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Veto } from "@veto/sdk";
import { createContext, useContext, useMemo, type ReactNode } from "react";

import { readConfig, type AppConfig } from "./config";
import { createVetoGateway, type VetoReadGateway } from "./veto-gateway";
import { createSampleAlertFeed, createWatchtowerGateway, type AlertFeed, type WatchtowerGateway } from "./watchtower-gateway";

export interface Integrations {
  config: AppConfig;
  veto: Veto;
  reads: VetoReadGateway;
  watchtower: WatchtowerGateway;
  alerts: AlertFeed;
}

const IntegrationsContext = createContext<Integrations | null>(null);

export function useIntegrations(): Integrations {
  const ctx = useContext(IntegrationsContext);
  if (!ctx) throw new Error("useIntegrations must be used inside <AppProviders>");
  return ctx;
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 10_000, retry: 1, refetchOnWindowFocus: true },
  },
});

export function AppProviders({ children, config = readConfig() }: { children: ReactNode; config?: AppConfig }) {
  return (
    <QueryClientProvider client={queryClient}>
      <ConnectionProvider endpoint={config.rpcUrl} config={{ commitment: "confirmed", wsEndpoint: config.wsUrl }}>
        {/* Empty list: Wallet Standard wallets (Phantom, Solflare, Backpack, Seed Vault) register themselves. */}
        <WalletProvider wallets={[]} autoConnect>
          <IntegrationsBridge config={config}>{children}</IntegrationsBridge>
        </WalletProvider>
      </ConnectionProvider>
    </QueryClientProvider>
  );
}

function IntegrationsBridge({ config, children }: { config: AppConfig; children: ReactNode }) {
  const { connection } = useConnection();
  const value = useMemo<Integrations>(() => {
    const veto = new Veto(connection);
    return {
      config,
      veto,
      reads: createVetoGateway(veto, connection, { decimals: config.mintDecimals, symbol: config.mintSymbol }),
      watchtower: createWatchtowerGateway(config.watchtowerHttp, config.watchtower !== null),
      alerts: createSampleAlertFeed(),
    };
  }, [connection, config]);
  return <IntegrationsContext.Provider value={value}>{children}</IntegrationsContext.Provider>;
}
