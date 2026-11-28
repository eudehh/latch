import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { PIN_LENGTH } from '../domain/guardian';
import { theme } from '../theme';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'delete'] as const;
export function PinPad({ onComplete, busy = false }: { onComplete: (pin: string) => Promise<void>; busy?: boolean }) {
  const [pin, setPin] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function press(key: typeof KEYS[number]) {
    if (busy || submitting) return;
    setError(null);
    if (key === 'clear') return setPin('');
    if (key === 'delete') return setPin(value => value.slice(0, -1));
    const next = pin + key;
    setPin(next);
    if (next.length !== PIN_LENGTH) return;
    setSubmitting(true);
    try { await onComplete(next); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'Could not verify PIN.'); }
    finally { setPin(''); setSubmitting(false); }
  }
  return <View style={styles.wrap}>
    <View style={styles.dots} accessible accessibilityLabel={`${pin.length} of ${PIN_LENGTH} PIN digits entered`}>
      {Array.from({ length: PIN_LENGTH }, (_, i) => <View key={i} style={[styles.dot, i < pin.length && styles.filled]} />)}
    </View>
    {busy || submitting ? <ActivityIndicator accessibilityLabel="Verifying PIN" color={theme.colors.white} /> : null}
    {error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
    <View style={styles.keys}>{KEYS.map(key => <Pressable key={key} disabled={busy || submitting} accessibilityRole="button" accessibilityLabel={key === 'delete' ? 'Delete last digit' : key === 'clear' ? 'Clear PIN' : key}
      onPress={() => { void press(key); }} style={({ pressed }) => [styles.key, pressed && styles.pressed]}>
      <Text style={[styles.number, key.length > 1 && styles.word]}>{key === 'delete' ? '⌫' : key === 'clear' ? 'Clear' : key}</Text>
    </Pressable>)}</View>
  </View>;
}
const styles = StyleSheet.create({
  wrap: { gap: theme.space.lg, alignItems: 'center', width: '100%' }, dots: { flexDirection: 'row', gap: theme.space.md },
  dot: { width: 12, height: 12, borderRadius: theme.radius.pill, backgroundColor: theme.colors.card, borderColor: theme.colors.onDarkMuted, borderWidth: 1 }, filled: { backgroundColor: theme.colors.white },
  keys: { flexDirection: 'row', flexWrap: 'wrap', width: '100%', maxWidth: 320 },
  key: { width: '33.333%', minHeight: 68, justifyContent: 'center', alignItems: 'center', borderRadius: theme.radius.md },
  number: { color: theme.colors.white, fontSize: theme.type.heading }, word: { fontSize: theme.type.body },
  pressed: { backgroundColor: theme.colors.card }, error: { color: theme.colors.pending, fontSize: theme.type.small, textAlign: 'center' },
});
