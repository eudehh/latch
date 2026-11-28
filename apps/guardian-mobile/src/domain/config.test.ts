import { describe, expect, it } from 'vitest';
import { parseConfig } from './config';

describe('Public devnet configuration', () => {
  it('uses the submission devnet mint and public RPC without a secret', () => {
    expect(parseConfig({})).toEqual({
      rpc: 'https://api.devnet.solana.com',
      mint: '274taBRjCiKgJJBxuuDout9PKPVWkx4qw3QhwUgLU8dk',
      symbol: 'USDC-dev', decimals: 6,
    });
  });
  it('rejects malformed RPC URLs and token precision before creating the client', () => {
    expect(() => parseConfig({ rpc: 'not a URL' })).toThrow(/RPC/);
    expect(() => parseConfig({ rpc: 'file:///tmp/rpc' })).toThrow(/RPC/);
    expect(() => parseConfig({ decimals: '6.5' })).toThrow(/precision/);
    expect(() => parseConfig({ mint: 'invalid' })).toThrow(/mint/);
  });
});
