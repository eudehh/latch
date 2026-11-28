import { RefreshControl, ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useGuardianController } from './useGuardianController';
import { UnlockScreen } from './screens/UnlockScreen';
import { TabBar } from './components/TabBar';
import { DataState } from './components/DataState';
import { GuardianTabs } from './navigation/GuardianTabs';
import { GuardianRoutes } from './navigation/GuardianRoutes';
import { shared } from './theme';

export function GuardianApp() {
  const c = useGuardianController();
  const { data, nav } = c;
  if (!c.unlocked || !c.wallet.publicKey) return <SafeAreaView style={shared.screen}>
    <ScrollView contentContainerStyle={shared.grow} keyboardShouldPersistTaps="handled">
      <UnlockScreen connected={Boolean(c.wallet.publicKey)} busy={c.busy} error={c.error} onConnect={c.connect} onUnlock={c.unlock} />
    </ScrollView>
  </SafeAreaView>;
  const requests = () => nav.push({ name: 'requests' });
  const back = () => { if (!c.busy) nav.back(); };
  return <SafeAreaView style={shared.screen}>
    <ScrollView contentContainerStyle={shared.content} keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={data.loading} onRefresh={data.refresh} enabled={!c.busy} />}>
      {c.error && <Text accessibilityRole="alert" selectable style={shared.body}>{c.error}</Text>}
      {c.notice && <Text accessibilityRole="status" accessibilityLiveRegion="polite" selectable style={shared.body}>{c.notice}</Text>}
      {c.busy && <DataState title="Waiting for wallet or devnet confirmation" detail="Keep this app open. Nothing is marked successful before confirmation." loading />}
      {data.loading && <DataState title="Reading devnet vaults" loading />}
      {data.error && <DataState title="Chain data unavailable" detail={data.error} onRetry={data.refresh} />}
      {nav.tab === 'activity' && data.activityError && <DataState title="Activity unavailable" detail={data.activityError} onRetry={data.refresh} />}
      {nav.tab === 'activity' && data.ready && !data.activityReady && !data.activityError && <DataState title="Reading confirmed activity" loading />}
      <GuardianRoutes route={nav.route} vaults={data.vaults} requests={data.requests} busy={c.busy} back={back} push={nav.push}
        settings={() => nav.changeTab('settings')} action={c.action} confirm={c.confirm}>
        <GuardianTabs tab={nav.tab} data={data} address={c.wallet.publicKey.toBase58()} busy={c.busy} onRequests={requests}
          onFreeze={() => c.action({ action: 'freezeAll' })} onVaults={() => nav.changeTab('vaults')}
          onRequest={row => nav.push({ name: 'request', address: row.request.address.toBase58() })}
          onVault={row => nav.push({ name: 'vault', address: row.vault.address.toBase58() })}
          onDisconnect={c.disconnect} onLock={c.lock} onReview={c.onReview} />
      </GuardianRoutes>
    </ScrollView>
    {!c.busy && <TabBar active={nav.tab} onChange={nav.changeTab} />}
  </SafeAreaView>;
}
