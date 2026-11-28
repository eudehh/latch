import { Text, View } from 'react-native';
import type { GuardedVault, GuardianAction } from '../data/models';
import { formatUnits } from '../domain/guardian';
import { DarkPanel } from '../components/DarkPanel';
import { PanelHeader } from '../components/PanelHeader';
import { Button } from '../components/Button';
import { shared } from '../theme';

const COPY = {
  freezeAll: { title: 'Freeze all vaults', body: 'Freeze every active vault registered to this guardian, across all mints. Existing withdrawal requests become stale. Each batch needs a wallet signature.' },
  freeze: { title: 'Freeze vault', body: 'Stop withdrawals and invalidate existing requests. Only the guardian can unfreeze or rescue.' },
  unfreeze: { title: 'Unfreeze vault', body: 'Allow new withdrawals under the current policy. Old requests stay stale. The Watchtower authorization is preserved.' },
  rescue: { title: 'Rescue to safe address', body: 'Move the entire frozen vault balance to its pre-registered safe wallet. The destination cannot be edited.' },
  cancel: { title: 'Cancel withdrawal', body: 'Cancel this request and release its reserved balance. No tokens move.' },
  approve: { title: 'Approve withdrawal', body: 'Approve this exact request. Its timelock still applies.' },
} as const;
export function ActionScreen({ action, vault, busy, onBack, onConfirm }: {
  action: GuardianAction | 'freezeAll'; vault?: GuardedVault; busy: boolean; onBack: () => void; onConfirm: () => void;
}) {
  const copy = COPY[action];
  return <><DarkPanel><PanelHeader title={copy.title} subtitle="Guardian action · devnet" onBack={onBack} onPress={onBack} icon="close" actionLabel="Close confirmation" /><Text style={shared.heading}>{copy.title}</Text><Text style={shared.darkMuted}>{copy.body}</Text></DarkPanel>
    <View style={shared.card}>
      {vault && <><Text selectable style={shared.code}>{'Vault\n'}{vault.vault.address.toBase58()}</Text><Text style={shared.body}>Balance · {vault.balance === null ? 'Unavailable' : `${formatUnits(vault.balance, vault.token.decimals)} ${vault.token.symbol}`}</Text></>}
      {action === 'rescue' && vault && <><Text style={shared.body}>Registered safe wallet</Text><Text selectable style={shared.code}>{vault.vault.policy.safeAddress.toBase58()}</Text><Text style={shared.muted}>The guardian pays transaction fees and creates the safe token account if it does not exist.</Text></>}
      <Text style={shared.muted}>Your wallet will ask you to authorize and sign. We show success only after devnet confirms the transaction.</Text>
      <Button label={copy.title} onPress={onConfirm} busy={busy} /><Button label="Go back" onPress={onBack} disabled={busy} secondary />
    </View></>;
}
