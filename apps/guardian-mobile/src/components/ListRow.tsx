import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from './Icon';
import { StatusPill } from './StatusPill';
import { theme } from '../theme';

export function ListRow({ title, subtitle, amount, status, icon = 'arrow', onPress }: {
  title: string; subtitle: string; amount?: string; status?: string; icon?: IconName; onPress?: () => void;
}) {
  const content = <>
    <View style={styles.icon}><Icon name={icon} size={22} /></View>
    <View style={styles.main}><Text style={styles.title}>{title}</Text><Text style={styles.subtitle}>{subtitle}</Text></View>
    <View style={styles.end}>{amount && <Text style={styles.amount}>{amount}</Text>}{status && <StatusPill status={status} />}</View>
  </>;
  if (onPress) return <Pressable accessibilityRole="button" accessibilityLabel={[title, subtitle, amount, status].filter(Boolean).join(', ')} onPress={onPress} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>{content}</Pressable>;
  return <View style={styles.row}>{content}</View>;
}
const styles = StyleSheet.create({
  row: { minHeight: 80, paddingVertical: theme.space.md, flexDirection: 'row', alignItems: 'center', gap: theme.space.sm, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.colors.line },
  icon: { width: theme.target, height: theme.target, borderRadius: theme.radius.pill, backgroundColor: theme.colors.white, alignItems: 'center', justifyContent: 'center' },
  main: { flex: 1, gap: theme.space.xxs }, title: { color: theme.colors.ink, fontSize: theme.type.body, fontWeight: '500' },
  subtitle: { color: theme.colors.muted, fontSize: theme.type.tiny, lineHeight: 17 }, end: { alignItems: 'flex-end', gap: theme.space.xxs, flexShrink: 1 },
  amount: { color: theme.colors.ink, fontWeight: '500', fontSize: theme.type.small, textAlign: 'right' }, pressed: { opacity: 0.6 },
});
