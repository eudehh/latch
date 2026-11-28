import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Button } from './Button';
import { theme } from '../theme';

export function DataState({ title, detail, loading = false, onRetry }: { title: string; detail?: string; loading?: boolean; onRetry?: () => void }) {
  return <View style={styles.card} accessibilityLiveRegion="polite">
    {loading && <ActivityIndicator accessibilityLabel={title} color={theme.colors.ink} />}
    <Text style={styles.title}>{title}</Text>{detail && <Text style={styles.detail}>{detail}</Text>}
    {onRetry && <Button label="Try again" onPress={onRetry} secondary />}
  </View>;
}
const styles = StyleSheet.create({
  card: { backgroundColor: theme.colors.white, borderRadius: theme.radius.md, padding: theme.space.lg, gap: theme.space.sm },
  title: { color: theme.colors.ink, fontSize: theme.type.body, fontWeight: '600' }, detail: { color: theme.colors.muted, fontSize: theme.type.small, lineHeight: 21 },
});
