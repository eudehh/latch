import { PublicKey } from '@solana/web3.js';

interface PublicEnvironment { rpc?: string; mint?: string; symbol?: string; decimals?: string }
export const PUBLIC_DEFAULTS = {
  rpc: 'https://api.devnet.solana.com',
  mint: '274taBRjCiKgJJBxuuDout9PKPVWkx4qw3QhwUgLU8dk',
  symbol: 'USDC-dev', decimals: 6,
} as const;

export function parseConfig(environment: PublicEnvironment) {
  const rpc = environment.rpc ?? PUBLIC_DEFAULTS.rpc;
  try {
    const url = new URL(rpc);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error('Unsupported protocol');
    if (url.username || url.password) throw new Error('Credentials in URL');
  } catch { throw new Error('Configure a public devnet HTTP(S) RPC URL without credentials.'); }
  const mint = environment.mint ?? PUBLIC_DEFAULTS.mint;
  try { new PublicKey(mint); }
  catch { throw new Error('Configure a valid classic SPL token mint.'); }
  const decimals = Number(environment.decimals ?? PUBLIC_DEFAULTS.decimals);
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 255) throw new Error('Configure integer token precision between 0 and 255.');
  const symbol = environment.symbol ?? PUBLIC_DEFAULTS.symbol;
  if (!symbol.trim()) throw new Error('Configure a token symbol.');
  return { rpc, mint, symbol, decimals };
}
