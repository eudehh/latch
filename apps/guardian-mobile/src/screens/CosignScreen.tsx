import { Text, View } from 'react-native';
import type { HandoffSummary } from '../domain/cosign';
import { DarkPanel } from '../components/DarkPanel';
import { PanelHeader } from '../components/PanelHeader';
import { Button } from '../components/Button';
import { shared } from '../theme';

export function CosignScreen({ summary, busy, onBack, onConfirm }: { summary: HandoffSummary; busy: boolean; onBack: () => void; onConfirm: () => void }) {
  return <><DarkPanel><PanelHeader title="Owner co-sign request" subtitle="Guardian · devnet" onBack={onBack} onPress={onBack} icon="close" actionLabel="Reject co-sign request" /><Text style={shared.heading}>{summary.title}</Text><Text style={shared.darkMuted}>Only sign if you recognize the owner and every proposed change.</Text></DarkPanel>
    <View style={shared.card}>{summary.warnings.map(warning => <Text key={warning} style={shared.body}>{warning}</Text>)}{summary.facts.map((fact, index) => <Text selectable key={`${index}:${fact}`} style={shared.code}>{fact}</Text>)}
      <Text style={shared.muted}>The owner pays fees. Their signature is preserved. If the link expires, ask for a fresh one.</Text><Button label="Co-sign with PIN" onPress={onConfirm} disabled={busy} /><Button label="Reject" onPress={onBack} secondary disabled={busy} /></View></>;
}
