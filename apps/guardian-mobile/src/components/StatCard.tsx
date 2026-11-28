import { StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from './Icon';
import { theme } from '../theme';

export function StatCard({ label, count, icon, amber = false }: { label: string; count: number | null; icon: IconName; amber?: boolean }) {
  return <View style={styles.card} accessible accessibilityLabel={`${label}: ${count ?? 'unavailable'}`}>
    <View style={styles.row}><Text style={styles.label}>{label}</Text><Icon name={icon} size={18} color={amber ? theme.colors.pending : theme.colors.protected} /></View>
    <Text style={styles.count}>{count ?? '—'}</Text>
  </View>;
}
const styles = StyleSheet.create({
  card: { flex: 1, padding: theme.space.md, borderRadius: theme.radius.md, backgroundColor: theme.colors.card, gap: theme.space.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: theme.space.xs },
  label: { color: theme.colors.onDarkMuted, fontSize: theme.type.tiny, flexShrink: 1 },
  count: { color: theme.colors.white, fontSize: theme.type.title, fontWeight: '500' },
});
