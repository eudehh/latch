import { StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme';

export function StatusPill({ status, dark = false }: { status: string; dark?: boolean }) {
  return <View style={[styles.pill, dark && styles.dark]}><Text style={[styles.label, dark && styles.light]}>{status}</Text></View>;
}
const styles = StyleSheet.create({
  pill: { backgroundColor: theme.colors.soft, borderRadius: theme.radius.pill, paddingHorizontal: theme.space.sm, paddingVertical: theme.space.xxs, alignSelf: 'flex-start' },
  dark: { backgroundColor: theme.colors.card }, label: { fontSize: theme.type.tiny, fontWeight: '600', color: theme.colors.ink }, light: { color: theme.colors.white },
});
