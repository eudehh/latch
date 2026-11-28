import { Connection, PublicKey } from '@solana/web3.js';
import { Veto } from '@veto/sdk';
import { parseConfig } from './domain/config';

export const config = parseConfig({
  rpc: process.env.EXPO_PUBLIC_RPC_URL,
  mint: process.env.EXPO_PUBLIC_MINT,
  symbol: process.env.EXPO_PUBLIC_TOKEN_SYMBOL,
  decimals: process.env.EXPO_PUBLIC_TOKEN_DECIMALS,
});
export const walletIdentity = { name: 'Latch Guardian', uri: 'https://latch-lilac.vercel.app' };
export const connection = new Connection(config.rpc, 'confirmed');
export const mint = new PublicKey(config.mint);
export const token = { symbol: config.symbol, decimals: config.decimals };
export const veto = new Veto(connection);
