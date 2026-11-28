import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { GuardedRequest, GuardedVault, GuardianAction } from '../data/models';
import { DarkPanel } from '../components/DarkPanel';
import { PanelHeader } from '../components/PanelHeader';
import { LogoMark } from '../components/LogoMark';
import { StatusPill } from '../components/StatusPill';
import { BalanceDisplay } from '../components/BalanceDisplay';
import { RoundAction } from '../components/RoundAction';
import { RequestList } from '../components/RequestList';
import { SectionHeader } from '../components/SectionHeader';
import { availableBalance, formatUnits, SECONDS_PER_HOUR, shortAddress } from '../domain/guardian';
import { shared, theme } from '../theme';

export function VaultDetailScreen({ row, requests, onBack, onAction, onRequest, onRequests, onMore }: {
  row: GuardedVault; requests: readonly GuardedRequest[]; onBack: () => void; onAction: (action: GuardianAction) => void;
  onRequest: (row: GuardedRequest) => void; onRequests: () => void; onMore: () => void;
}) {
  const [showPolicy, setShowPolicy] = useState(false);
  const { vault, token, balance } = row;
  return <>
    <DarkPanel>
      <PanelHeader title="Vault detail" subtitle="Guardian · devnet" onBack={onBack} onPress={() => onAction(vault.status === 'frozen' ? 'unfreeze' : 'freeze')} icon={vault.status === 'frozen' ? 'vault' : 'freeze'} actionLabel={vault.status === 'frozen' ? 'Unfreeze vault' : 'Freeze vault'} />
      <View style={styles.vaultCard}><View style={shared.spread}><LogoMark /><Text style={styles.brand}>Latch</Text><StatusPill status={vault.status === 'frozen' ? 'Frozen' : 'Protected'} dark /></View>
        <Text style={styles.label}>Vault {shortAddress(vault.address.toBase58())}</Text><Text style={shared.darkMuted}>Owner {shortAddress(vault.owner.toBase58())} · {vault.policy.mode} mode</Text></View>
      <BalanceDisplay label="Available balance" amount={availableBalance(balance, vault.outstanding)} decimals={token.decimals} symbol={token.symbol} />
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: showPolicy }} accessibilityLabel={showPolicy ? 'Hide policy' : 'Show policy'} onPress={() => setShowPolicy(value => !value)} style={styles.policyButton}><Text style={shared.light}>{showPolicy ? 'Hide policy' : 'Show policy'}  ◉</Text></Pressable>
      {showPolicy && <View style={styles.policy}><Text style={shared.darkMuted}>Daily instant limit · {formatUnits(vault.policy.dailyLimit, token.decimals)} {token.symbol}</Text><Text style={shared.darkMuted}>Timelock · {vault.policy.delaySeconds / SECONDS_PER_HOUR} hours</Text><Text style={shared.darkMuted}>Mode · {vault.policy.mode}</Text><Text selectable style={shared.darkMuted}>Safe address · {vault.policy.safeAddress.toBase58()}</Text><Text selectable style={shared.darkMuted}>Vault · {vault.address.toBase58()}</Text></View>}
      <View style={shared.row}><RoundAction icon="approve" label="Approve" onPress={onRequests} disabled={vault.status === 'frozen'} /><RoundAction icon="rescue" label="Rescue" primary onPress={() => onAction('rescue')} disabled={vault.status !== 'frozen' || balance === null || balance === 0n} /><RoundAction icon="more" label="More" onPress={onMore} /></View>
      <Text style={shared.darkMuted}>{vault.status === 'frozen' ? 'Only the guardian can rescue to the registered safe address or unfreeze.' : 'Freeze this vault before a rescue. Guardian approval applies only in strict mode.'}</Text>
    </DarkPanel>
    {row.balanceError && <Text accessibilityRole="alert" style={shared.muted}>Balance unavailable: {row.balanceError}</Text>}
    <View style={shared.section}><SectionHeader title="Withdrawal requests" /><RequestList rows={requests} onSelect={onRequest} /></View>
  </>;
}
const styles = StyleSheet.create({
  vaultCard: { backgroundColor: theme.colors.card, borderRadius: theme.radius.md, padding: theme.space.lg, gap: theme.space.md },
  brand: { color: theme.colors.white, fontSize: theme.type.title, fontWeight: '600', flex: 1 }, label: { color: theme.colors.white, fontSize: theme.type.body },
  policyButton: { alignSelf: 'center', minHeight: theme.target, paddingHorizontal: theme.space.lg, borderRadius: theme.radius.pill, backgroundColor: theme.colors.card, justifyContent: 'center' },
  policy: { gap: theme.space.sm },
});
