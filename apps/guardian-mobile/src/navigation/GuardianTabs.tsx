import { config } from '../config';
import type { Tab } from '../components/TabBar';
import type { GuardedRequest, GuardedVault } from '../data/models';
import type { useGuardianData } from '../data/useGuardianData';
import { HomeScreen } from '../screens/HomeScreen';
import { VaultsScreen } from '../screens/VaultsScreen';
import { ActivityScreen } from '../screens/ActivityScreen';
import { SettingsScreen } from '../screens/SettingsScreen';

interface Props {
  tab: Tab; data: ReturnType<typeof useGuardianData>; address: string; busy: boolean;
  onRequests: () => void; onFreeze: () => void; onVaults: () => void;
  onRequest: (row: GuardedRequest) => void; onVault: (row: GuardedVault) => void;
  onDisconnect: () => void; onLock: () => void; onReview: (input: string) => void;
}
export function GuardianTabs(props: Props) {
  const { tab, data, address, busy, onRequests, onFreeze, onVaults, onRequest, onVault, onDisconnect, onLock, onReview } = props;
  if (tab === 'home') return <HomeScreen vaults={data.vaults} requests={data.requests} decimals={config.decimals} symbol={config.symbol} ready={data.ready}
    onRequests={onRequests} onFreeze={onFreeze} onVaults={onVaults} onSelectRequest={onRequest} />;
  if (tab === 'vaults') return <VaultsScreen rows={data.vaults} ready={data.ready} onSelect={onVault} onRequests={onRequests} />;
  if (tab === 'activity') return <ActivityScreen rows={data.activity} ready={data.activityReady} onRequests={onRequests} />;
  return <SettingsScreen address={address} mint={config.mint} rpc={config.rpc} symbol={config.symbol} busy={busy}
    onDisconnect={onDisconnect} onLock={onLock} onReview={onReview} onRequests={onRequests} />;
}
