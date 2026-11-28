import type { PropsWithChildren } from 'react';
import { View, StyleSheet } from 'react-native';
import { theme } from '../theme';

export function DarkPanel({ children }: PropsWithChildren) {
  return <View style={styles.panel}>{children}</View>;
}
const styles = StyleSheet.create({
  panel: { backgroundColor: theme.colors.panel, borderRadius: theme.radius.panel, padding: theme.space.lg, gap: theme.space.lg },
});
