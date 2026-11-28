import { Text, View } from 'react-native';
import type { ActivityItem } from '../data/models';
import { DarkPanel } from '../components/DarkPanel';
import { PanelHeader } from '../components/PanelHeader';
import { ActivityList } from '../components/ActivityList';
import { SectionHeader } from '../components/SectionHeader';
import { shared } from '../theme';

export function ActivityScreen({ rows, ready, onRequests }: { rows: readonly ActivityItem[]; ready: boolean; onRequests: () => void }) {
  return <><DarkPanel><PanelHeader title="Activity" subtitle="Confirmed on devnet" onPress={onRequests} /><Text style={shared.heading}>{'Every intervention.\nOn the record.'}</Text><Text style={shared.darkMuted}>Recent program events for the vaults you guard. RPC history may be incomplete.</Text></DarkPanel><View style={shared.section}><SectionHeader title="Recent activity" />{ready && <ActivityList rows={rows} />}</View></>;
}
