import { Text, View } from 'react-native';
import type { GuardedRequest } from '../data/models';
import { DarkPanel } from '../components/DarkPanel';
import { PanelHeader } from '../components/PanelHeader';
import { RequestList } from '../components/RequestList';
import { shared } from '../theme';

export function RequestsScreen({ rows, onSelect, onBack }: { rows: readonly GuardedRequest[]; onSelect: (row: GuardedRequest) => void; onBack: () => void }) {
  return <><DarkPanel><PanelHeader title="Requests" onPress={onBack} onBack={onBack} icon="close" actionLabel="Close requests" subtitle="Guardian review · devnet" /><Text style={shared.heading}>{'Move only when\nyou allow it.'}</Text><Text style={shared.darkMuted}>Review the destination, amount and timelock. Approval never skips the timelock.</Text></DarkPanel><View style={shared.section}><RequestList rows={rows} onSelect={onSelect} /></View></>;
}
