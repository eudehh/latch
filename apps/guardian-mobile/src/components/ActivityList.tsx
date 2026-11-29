import { View } from 'react-native';
import type { ActivityItem } from '../data/models';
import { formatUnits, MILLISECONDS_PER_SECOND, shortAddress } from '../domain/guardian';
import { ListRow } from './ListRow';
import { DataState } from './DataState';

export function ActivityList({ rows }: { rows: readonly ActivityItem[] }) {
  if (!rows.length) return <DataState title="No recent activity" detail="Confirmed Latch events from recent vault transactions will appear here. This is not an alert feed." />;
  return <View>{rows.map(row => <ListRow key={row.id} title={row.title} icon={row.status === 'Frozen' ? 'freeze' : 'activity'}
    subtitle={`${shortAddress(row.vault)} · ${row.timestamp === null ? 'Time unavailable' : new Date(row.timestamp * MILLISECONDS_PER_SECOND).toLocaleString()}`}
    amount={row.amount === null ? undefined : `${formatUnits(row.amount, row.token.decimals)} ${row.token.symbol}`} status={row.status} />)}</View>;
}
