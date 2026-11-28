import { StyleSheet, Text, View } from 'react-native';
import { LogoMark } from '../components/LogoMark';
import { PinPad } from '../components/PinPad';
import { Button } from '../components/Button';
import { shared, theme } from '../theme';

export function UnlockScreen({ connected, busy, error, onConnect, onUnlock }: {
  connected: boolean; busy: boolean; error: string | null; onConnect: () => void; onUnlock: (pin: string) => Promise<void>;
}) {
  return <View style={styles.screen}><View style={styles.brand}><LogoMark size={48} /><Text style={styles.word}>Veto</Text><Text style={shared.darkMuted}>Guardian · devnet</Text></View>
    <Text style={styles.title}>Your second key.</Text><Text style={styles.subtitle}>{connected ? 'Enter your local demo PIN.' : 'Connect the guardian wallet to get started.'}</Text>
    {error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
    {connected ? <PinPad onComplete={onUnlock} busy={busy} /> : <Button label="Connect guardian wallet" onPress={onConnect} busy={busy} secondary />}
    <Text style={styles.footnote}>Demo device lock · Not wallet security\nHackathon prototype · Unaudited</Text>
  </View>;
}
const styles = StyleSheet.create({
  screen: { flex: 1, borderRadius: theme.radius.panel, margin: theme.space.sm, padding: theme.space.lg, backgroundColor: theme.colors.panelDeep, gap: theme.space.lg, justifyContent: 'center' },
  brand: { alignItems: 'center', gap: theme.space.sm }, word: { color: theme.colors.white, fontSize: theme.type.title, fontWeight: '600' },
  title: { color: theme.colors.white, fontSize: theme.type.heading, textAlign: 'center', fontWeight: '500', letterSpacing: -1 },
  subtitle: { color: theme.colors.onDarkMuted, textAlign: 'center', fontSize: theme.type.body }, error: { color: theme.colors.pending, fontSize: theme.type.small, textAlign: 'center' },
  footnote: { color: theme.colors.onDarkMuted, fontSize: theme.type.tiny, lineHeight: 18, textAlign: 'center' },
});
