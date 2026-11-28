import { StyleSheet, Text, View } from 'react-native';
import { formatUnits } from '../domain/guardian';
import { theme } from '../theme';

export function BalanceDisplay({ label, amount, decimals, symbol }: { label: string; amount: bigint | null; decimals: number; symbol: string }) {
  const [whole, fraction] = amount === null ? ['—'] : formatUnits(amount, decimals).split('.');
  return (
    <View style={styles.wrap} accessible accessibilityLabel={`${label}: ${amount === null ? 'unavailable' : `${formatUnits(amount, decimals)} ${symbol}`}`}>
      <Text style={styles.label}>{label}</Text>
      <Text adjustsFontSizeToFit numberOfLines={1} style={styles.number}>{whole}{fraction && <Text style={styles.fraction}>.{fraction}</Text>}</Text>
      <Text style={styles.symbol}>{symbol}</Text>
    </View>
  );
}
const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: theme.space.xs },
  label: { color: theme.colors.onDarkMuted, fontSize: theme.type.small },
  number: { color: theme.colors.white, fontSize: theme.type.balance, fontWeight: '500', letterSpacing: -2 },
  fraction: { opacity: 0.5 }, symbol: { color: theme.colors.onDarkMuted, fontSize: theme.type.body },
});
