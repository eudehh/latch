import { Text, View } from 'react-native';
import type { GuardedVault } from '../data/models';
import { DarkPanel } from '../components/DarkPanel';
import { PanelHeader } from '../components/PanelHeader';
import { ListRow } from '../components/ListRow';
import { DataState } from '../components/DataState';
import { SectionHeader } from '../components/SectionHeader';
import { formatUnits, shortAddress } from '../domain/guardian';
import { shared } from '../theme';

export function VaultsScreen({ rows, ready, onSelect, onRequests }: { rows: readonly GuardedVault[]; ready: boolean; onSelect: (row: GuardedVault) => void; onRequests: () => void }) {
  return <>
    <DarkPanel><PanelHeader title="Your vaults" subtitle="Latch Guardian · devnet" onPress={onRequests} /><Text style={shared.heading}>{'A second key.\nA calmer day.'}</Text><Text style={shared.darkMuted}>You can intervene in these vaults. Their owners keep the everyday key.</Text></DarkPanel>
    <View style={shared.section}><SectionHeader title="Vaults you guard" />
      {ready && !rows.length && <DataState title="No protected vaults yet" detail="Connect the wallet registered as guardian. Only the configured devnet mint is listed." />}
      {rows.map(row => <ListRow key={row.vault.address.toBase58()} title={`Vault ${shortAddress(row.vault.address.toBase58())}`} subtitle={`Owner ${shortAddress(row.vault.owner.toBase58())}`}
        amount={row.balance === null ? 'Balance unavailable' : `${formatUnits(row.balance, row.token.decimals)} ${row.token.symbol}`}
        status={row.vault.status === 'frozen' ? 'Frozen' : 'Protected'} icon="vault" onPress={() => onSelect(row)} />)}
    </View>
  </>;
}
