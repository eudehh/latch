import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LogoMark } from './LogoMark';
import { Icon, type IconName } from './Icon';
import { shared, theme } from '../theme';

export function PanelHeader({ title, subtitle = 'Latch Guardian', onPress, icon = 'bell', actionLabel = 'View pending requests', onBack }: {
  title: string; subtitle?: string; onPress: () => void; icon?: IconName; actionLabel?: string; onBack?: () => void;
}) {
  return <View style={shared.spread}>
    {onBack ? <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} style={styles.circle}><Icon name="back" color={theme.colors.white} /></Pressable> :
      <View style={styles.circle}><LogoMark size={24} /></View>}
    <View style={shared.grow}><Text style={shared.darkMuted}>{subtitle}</Text><Text style={styles.title}>{title}</Text></View>
    <Pressable accessibilityRole="button" accessibilityLabel={actionLabel} onPress={onPress} style={styles.circle}><Icon name={icon} color={theme.colors.white} /></Pressable>
  </View>;
}
const styles = StyleSheet.create({
  circle: { width: theme.target, height: theme.target, borderRadius: theme.radius.pill, backgroundColor: theme.colors.card, alignItems: 'center', justifyContent: 'center' },
  title: { color: theme.colors.white, fontSize: theme.type.body, fontWeight: '500' },
});
