import { Text } from 'react-native';
import { DarkPanel } from '../components/DarkPanel';
import { PanelHeader } from '../components/PanelHeader';
import { PinPad } from '../components/PinPad';
import { shared } from '../theme';

export function PinConfirmScreen({ title, busy, onComplete, onBack }: { title: string; busy: boolean; onComplete: (pin: string) => Promise<void>; onBack: () => void }) {
  return <DarkPanel><PanelHeader title={title} subtitle="Local device check · devnet" onBack={onBack} onPress={onBack} icon="close" actionLabel="Cancel PIN check" /><Text style={shared.heading}>Confirm it’s you.</Text><Text style={shared.darkMuted}>Enter your local demo PIN, then confirm in your wallet.</Text><PinPad onComplete={onComplete} busy={busy} /></DarkPanel>;
}
