import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from './Icon';
import { theme } from '../theme';

export const TABS = [
  { key: 'home', label: 'Home', icon: 'home' }, { key: 'vaults', label: 'Vaults', icon: 'vault' },
  { key: 'activity', label: 'Activity', icon: 'activity' }, { key: 'settings', label: 'Settings', icon: 'settings' },
] as const satisfies ReadonlyArray<{ key: string; label: string; icon: IconName }>;
export type Tab = typeof TABS[number]['key'];
export function TabBar({ active, onChange }: { active: Tab; onChange: (tab: Tab) => void }) {
  return <View style={styles.bar} accessibilityRole="tablist">{TABS.map(tab => {
    const selected = active === tab.key;
    return <Pressable key={tab.key} onPress={() => onChange(tab.key)} accessibilityRole="tab" accessibilityState={{ selected }} accessibilityLabel={tab.label} style={[styles.tab, selected && styles.active]}>
      <Icon name={tab.icon} size={19} color={selected ? theme.colors.white : theme.colors.muted} /><Text style={[styles.label, selected && styles.light]}>{tab.label}</Text>
    </Pressable>;
  })}</View>;
}
const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignSelf: 'center', backgroundColor: theme.colors.white, borderRadius: theme.radius.pill, padding: theme.space.xs, margin: theme.space.sm, elevation: 8, shadowColor: theme.colors.ink, shadowOpacity: 0.12, shadowRadius: 16, shadowOffset: { width: 0, height: 6 } },
  tab: { flex: 1, minHeight: theme.target, alignItems: 'center', justifyContent: 'center', gap: theme.space.xxs, borderRadius: theme.radius.pill, paddingVertical: theme.space.xs },
  active: { backgroundColor: theme.colors.panelDeep }, label: { fontSize: theme.type.tiny, color: theme.colors.muted }, light: { color: theme.colors.white },
});
