import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MobileWalletProvider } from '@wallet-ui/react-native-web3js';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { config, walletIdentity } from '../src/config';

const queryClient = new QueryClient();

export default function RootLayout() {
  return <SafeAreaProvider>
    <QueryClientProvider client={queryClient}>
      <MobileWalletProvider chain="solana:devnet" endpoint={config.rpc} identity={walletIdentity} commitmentOrConfig="confirmed">
        <Stack screenOptions={{ headerShown: false }} />
        <StatusBar style="dark" />
      </MobileWalletProvider>
    </QueryClientProvider>
  </SafeAreaProvider>;
}
