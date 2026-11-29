import type { PropsWithChildren } from 'react';
import type { GuardedRequest, GuardedVault } from '../data/models';
import type { ActionTarget, Confirmation, Route } from './types';
import { VaultDetailScreen } from '../screens/VaultDetailScreen';
import { RequestsScreen } from '../screens/RequestsScreen';
import { RequestDetailScreen } from '../screens/RequestDetailScreen';
import { ActionScreen } from '../screens/ActionScreen';
import { CosignScreen } from '../screens/CosignScreen';
import { PinConfirmScreen } from '../screens/PinConfirmScreen';
import { DataState } from '../components/DataState';

interface Props {
  route: Route; vaults: readonly GuardedVault[]; requests: readonly GuardedRequest[]; busy: boolean;
  back: () => void; push: (route: Route) => void; settings: () => void;
  action: (target: ActionTarget) => void; confirm: (confirmation: Confirmation, pin: string) => Promise<void>;
}
export function GuardianRoutes({ route, vaults, requests, busy, back, push, settings, action, confirm, children }: PropsWithChildren<Props>) {
  if (route.name === 'tabs') return children;
  if (route.name === 'pin') return <PinConfirmScreen title="Confirm guardian action" busy={busy} onBack={back}
    onComplete={pin => confirm(route.confirmation, pin)} />;
  if (route.name === 'cosign') return <CosignScreen summary={route.target.summary} busy={busy} onBack={back}
    onConfirm={() => push({ name: 'pin', confirmation: { kind: 'cosign', target: route.target } })} />;
  if (route.name === 'requests') return <RequestsScreen rows={route.vault ? requests.filter(row => row.vault.address.toBase58() === route.vault) : requests}
    onSelect={row => push({ name: 'request', address: row.request.address.toBase58() })} onBack={back} />;
  if (route.name === 'request') {
    const row = requests.find(item => item.request.address.toBase58() === route.address);
    if (!row) return <DataState title="Request unavailable" detail="It may have been executed or canceled. Go back and refresh chain data." />;
    const target = { vault: row.vault.address.toBase58(), request: row.request.address.toBase58() };
    return <RequestDetailScreen row={row} busy={busy} onBack={back}
      onApprove={() => action({ action: 'approve', ...target })} onCancel={() => action({ action: 'cancel', ...target })} />;
  }
  if (route.name === 'action') {
    const vault = route.target.action === 'freezeAll' ? undefined : vaults.find(row => row.vault.address.toBase58() === ('vault' in route.target ? route.target.vault : ''));
    return <ActionScreen action={route.target.action} vault={vault} busy={busy} onBack={back}
      onConfirm={() => push({ name: 'pin', confirmation: { kind: 'action', target: route.target } })} />;
  }
  const row = vaults.find(item => item.vault.address.toBase58() === route.address);
  if (!row) return <DataState title="Vault unavailable" detail="Go back and refresh chain data." />;
  return <VaultDetailScreen row={row} requests={requests.filter(item => item.vault.address.equals(row.vault.address))} onBack={back}
    onAction={next => action({ action: next, vault: route.address })} onRequest={item => push({ name: 'request', address: item.request.address.toBase58() })}
    onRequests={() => push({ name: 'requests', vault: route.address })} onMore={settings} />;
}
