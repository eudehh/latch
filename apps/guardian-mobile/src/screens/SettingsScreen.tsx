import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Button } from '../components/Button';
import { DarkPanel } from '../components/DarkPanel';
import { PanelHeader } from '../components/PanelHeader';
import { shared, theme } from '../theme';

export function SettingsScreen({ address, mint, rpc, symbol, busy, onDisconnect, onLock, onReview, onRequests }: {
  address: string; mint: string; rpc: string; symbol: string; busy: boolean; onDisconnect: () => void; onLock: () => void;
  onReview: (handoff: string) => void; onRequests: () => void;
}) {
  const [handoff, setHandoff] = useState('');
  return <>
    <DarkPanel><PanelHeader title="Settings" subtitle="Latch Guardian · devnet" onPress={onRequests} /><Text style={shared.heading}>{'Your key.\nYour control.'}</Text><Text style={shared.darkMuted}>Transactions are signed in your Android wallet through Mobile Wallet Adapter.</Text></DarkPanel>
    <View style={shared.card}><Text style={shared.title}>Guardian wallet</Text><Text selectable style={shared.code}>{address}</Text><Text style={shared.body}>Cluster · devnet</Text><Text selectable style={shared.code}>RPC · {rpc}</Text><Text style={shared.muted}>Supported token · {symbol}</Text><Text selectable style={shared.code}>{mint}</Text><Button label="Disconnect wallet" onPress={onDisconnect} secondary disabled={busy} /><Button label="Lock guardian app" onPress={onLock} disabled={busy} /></View>
    <View style={shared.card}><Text style={shared.title}>Co-sign with the owner</Text><Text style={shared.muted}>Paste the owner’s /guardian/sign?tx= link or transaction payload. Review it before opening your wallet. Links expire with their blockhash.</Text>
      <Text nativeID="handoff-label" style={shared.body}>Owner handoff</Text><TextInput accessibilityLabel="Owner handoff link or base64url transaction" accessibilityLabelledBy="handoff-label" autoCapitalize="none" autoCorrect={false} value={handoff} onChangeText={setHandoff} placeholder="Paste guardian sign link" placeholderTextColor={theme.colors.muted} multiline style={styles.input} />
      <Button label="Review co-sign request" onPress={() => onReview(handoff)} disabled={busy || !handoff.trim()} secondary />
    </View>
    <View style={shared.card}><Text style={shared.title}>Demo device lock</Text><Text style={shared.muted}>Demo PINs are built into this app. They do not secure the wallet or replace its authorization. Duress requests a freeze through your wallet, which may show a prompt. Demo setup and limitations are documented in the README.</Text><Text style={shared.muted}>Unaudited · No production security claim</Text></View>
  </>;
}
const styles = StyleSheet.create({
  input: { minHeight: 96, borderWidth: 1, borderColor: theme.colors.line, borderRadius: theme.radius.sm, padding: theme.space.md, fontSize: theme.type.small, color: theme.colors.ink, textAlignVertical: 'top' },
});
