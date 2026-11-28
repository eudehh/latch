import { View } from 'react-native';
import { isRequestLive } from '@veto/sdk';
import type { GuardedRequest } from '../data/models';
import { formatUnits, MILLISECONDS_PER_SECOND, shortAddress } from '../domain/guardian';
import { ListRow } from './ListRow';
import { DataState } from './DataState';

export function RequestList({ rows, onSelect }: { rows: readonly GuardedRequest[]; onSelect: (row: GuardedRequest) => void }) {
  if (!rows.length) return <DataState title="No pending requests" detail="Withdrawal requests for the vaults you guard will appear here." />;
  return <View>{rows.map(row => <ListRow key={row.request.address.toBase58()} title={`To ${shortAddress(row.destinationOwner ?? row.request.destination.toBase58())}`}
    subtitle={`${row.destinationOwner ? 'Wallet' : 'Token account'} · ${new Date(row.request.requestedAt * MILLISECONDS_PER_SECOND).toLocaleString()}`}
    amount={`${formatUnits(row.request.amount, row.token.decimals)} ${row.token.symbol}`}
    status={!isRequestLive(row.request, row.vault) ? 'Stale' : row.request.status === 'approved' ? 'Approved' : 'Waiting'}
    onPress={() => onSelect(row)} />)}</View>;
}
