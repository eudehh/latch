import { Pressable, StyleSheet, Text, View } from 'react-native';
import { shared, theme } from '../theme';

export function SectionHeader({ title, onSeeAll }: { title: string; onSeeAll?: () => void }) {
  return <View style={shared.spread}><Text style={styles.title}>{title}</Text>{onSeeAll &&
    <Pressable accessibilityRole="button" accessibilityLabel={`See all ${title.toLowerCase()}`} onPress={onSeeAll} style={styles.link}><Text style={shared.muted}>See all</Text></Pressable>}</View>;
}
const styles = StyleSheet.create({
  title: { color: theme.colors.ink, fontSize: theme.type.body, fontWeight: '600' }, link: { minHeight: theme.target, justifyContent: 'center', paddingHorizontal: theme.space.xs },
});
