import { describe, expect, it } from 'vitest';
import { walletError } from './wallet-error';

describe('Wallet failure guidance', () => {
  it('explains a declined signature and missing Android wallet', () => {
    expect(walletError(new Error('User declined authorization'))).toMatch(/declined/i);
    expect(walletError(new Error('ERROR_WALLET_NOT_FOUND'))).toMatch(/install.*wallet/i);
  });
  it('distinguishes fees, expired blockhash and unavailable RPC without claiming success', () => {
    expect(walletError(new Error('insufficient funds for fee'))).toMatch(/devnet SOL/i);
    expect(walletError(new Error('Blockhash not found'))).toMatch(/expired/i);
    expect(walletError(new Error('Network request failed'))).toMatch(/RPC/i);
    expect(walletError(new Error('Unexpected program failure'))).toBe('Unexpected program failure');
  });
});
