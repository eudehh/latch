import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { theme } from '../theme';

export function Button({ label, onPress, disabled = false, busy = false, secondary = false }: {
  label: string; onPress: () => void; disabled?: boolean; busy?: boolean; secondary?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: disabled || busy, busy }}
      disabled={disabled || busy} onPress={onPress}
      style={({ pressed }) => [styles.button, secondary && styles.secondary, (disabled || busy) && styles.disabled, pressed && styles.pressed]}>
      {busy ? <ActivityIndicator color={secondary ? theme.colors.ink : theme.colors.white} /> :
        <Text style={[styles.label, secondary && styles.secondaryLabel]}>{label}</Text>}
    </Pressable>
  );
}
const styles = StyleSheet.create({
  button: { minHeight: theme.target, backgroundColor: theme.colors.ink, borderRadius: theme.radius.pill, padding: theme.space.md, alignItems: 'center', justifyContent: 'center' },
  secondary: { backgroundColor: theme.colors.white, borderColor: theme.colors.line, borderWidth: 1 },
  label: { color: theme.colors.white, fontSize: theme.type.body, fontWeight: '600' },
  secondaryLabel: { color: theme.colors.ink }, disabled: { opacity: 0.45 }, pressed: { opacity: 0.7 },
});
