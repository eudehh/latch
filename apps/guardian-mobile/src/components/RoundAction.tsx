import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from './Icon';
import { theme } from '../theme';

export function RoundAction({ icon, label, onPress, primary = false, disabled = false }: {
  icon: IconName; label: string; onPress: () => void; primary?: boolean; disabled?: boolean;
}) {
  return <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} style={[styles.action, disabled && styles.disabled]}>
    <View style={[styles.circle, primary && styles.primary]}><Icon name={icon} color={primary ? theme.colors.ink : theme.colors.white} /></View>
    <Text style={styles.label}>{label}</Text>
  </Pressable>;
}
const styles = StyleSheet.create({
  action: { flex: 1, alignItems: 'center', gap: theme.space.xs, minHeight: theme.target },
  circle: { height: 58, width: 58, borderRadius: theme.radius.pill, backgroundColor: theme.colors.card, justifyContent: 'center', alignItems: 'center' },
  primary: { backgroundColor: theme.colors.white }, label: { color: theme.colors.white, fontSize: theme.type.small }, disabled: { opacity: 0.4 },
});
