import { Text, View } from 'react-native';
import { isRequestLive } from '@veto/sdk';
import type { GuardedRequest, GuardedVault } from '../data/models';
import { DarkPanel } from '../components/DarkPanel';
import { PanelHeader } from '../components/PanelHeader';
import { BalanceDisplay } from '../components/BalanceDisplay';
import { RoundAction } from '../components/RoundAction';
import { StatCard } from '../components/StatCard';
import { SectionHeader } from '../components/SectionHeader';
import { RequestList } from '../components/RequestList';
import { DataState } from '../components/DataState';
import { shared } from '../theme';

export function HomeScreen({ vaults, requests, decimals, symbol, onRequests, onFreeze, onVaults, onSelectRequest, ready }: {
  vaults: readonly GuardedVault[]; requests: readonly GuardedRequest[]; decimals: number; symbol: string; onRequests: () => void;
  onFreeze: () => void; onVaults: () => void; onSelectRequest: (request: GuardedRequest) => void; ready: boolean;
}) {
  const live = requests.filter(row => isRequestLive(row.request, row.vault) && row.request.status === 'pending');
  const balance = !ready || vaults.some(row => row.balance === null) ? null : vaults.reduce((sum, row) => sum + (row.balance ?? 0n), 0n);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  return <>
    <DarkPanel>
      <PanelHeader title={greeting} subtitle="Latch Guardian · devnet" onPress={onRequests} />
      <BalanceDisplay label="Protected balance" amount={balance} decimals={decimals} symbol={symbol} />
      <View style={shared.row}>
        <RoundAction icon="approve" label="Approve" onPress={onRequests} disabled={!ready || live.length === 0} />
        <RoundAction icon="freeze" label="Freeze" onPress={onFreeze} primary disabled={!ready || !vaults.some(row => row.vault.status === 'active')} />
        <RoundAction icon="more" label="More" onPress={onVaults} />
      </View>
      <View style={shared.row}><StatCard label="Pending" count={ready ? live.length : null} icon="arrow" amber /><StatCard label="Protected vaults" count={ready ? vaults.length : null} icon="vault" /></View>
      <Text style={shared.darkMuted}>Only tokens deposited in these vaults are protected.</Text>
    </DarkPanel>
    {ready && vaults.length === 0 && <DataState title="Your guardian key is ready" detail="No supported vault names this wallet as guardian yet. Share its address from Settings when the owner creates a vault." />}
    <View style={shared.section}><SectionHeader title="Pending requests" onSeeAll={onRequests} />{ready && <RequestList rows={live.slice(0, 4)} onSelect={onSelectRequest} />}</View>
    <Text style={shared.muted}>Devnet · Unaudited</Text>
  </>;
}
