import { Text, View } from 'react-native';
import type { GuardedRequest } from '../data/models';
import { approvalBlockReason, formatUnits, MILLISECONDS_PER_SECOND, riskReasons } from '../domain/guardian';
import { Button } from '../components/Button';
import { DarkPanel } from '../components/DarkPanel';
import { BalanceDisplay } from '../components/BalanceDisplay';
import { PanelHeader } from '../components/PanelHeader';
import { shared } from '../theme';

export function RequestDetailScreen({ row, busy, onBack, onApprove, onCancel }: { row: GuardedRequest; busy: boolean; onBack: () => void; onApprove: () => void; onCancel: () => void }) {
  const { request, vault, token } = row;
  const reason = approvalBlockReason(vault, request);
  return <>
    <DarkPanel><PanelHeader title="Review withdrawal" subtitle="Guardian · devnet" onBack={onBack} onPress={onBack} icon="close" actionLabel="Close request" />
      <BalanceDisplay label="Requested amount" amount={request.amount} decimals={token.decimals} symbol={token.symbol} /><Text style={shared.darkMuted}>Tokens stay in the vault until execution.</Text></DarkPanel>
    <View style={shared.card}>
      <Text style={shared.title}>Know this transfer?</Text><Text style={shared.muted}>Only approve a request you recognize from the owner.</Text>
      <Text style={shared.body}>Amount · {formatUnits(request.amount, token.decimals)} {token.symbol}</Text>
      <Text selectable style={shared.code}>{'Destination token account\n'}{request.destination.toBase58()}</Text>
      {row.destinationOwner && <Text selectable style={shared.code}>{'Destination wallet\n'}{row.destinationOwner}</Text>}
      <Text style={shared.body}>Timelock ends · {new Date(request.executableAt * MILLISECONDS_PER_SECOND).toLocaleString()}</Text>
      <Text style={shared.body}>Review reasons</Text>{riskReasons(vault, request, row.trusted).map(item => <Text key={item} style={shared.muted}>• {item}</Text>)}
      {reason && <Text style={shared.muted}>{reason}</Text>}
      <Button label="Approve with PIN" onPress={onApprove} disabled={busy || reason !== null} />
      <Button label="Cancel withdrawal" onPress={onCancel} disabled={busy} secondary />
    </View>
  </>;
}
