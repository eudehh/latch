import type { Vault, WithdrawalRequest } from '@veto/sdk';

export interface TokenInfo { decimals: number; symbol: string }
export interface GuardedVault {
  vault: Vault;
  balance: bigint | null;
  balanceError: string | null;
  token: TokenInfo;
}
export interface GuardedRequest {
  request: WithdrawalRequest;
  vault: Vault;
  token: TokenInfo;
  destinationOwner: string | null;
  trusted: boolean | null;
}
export interface ActivityItem {
  id: string;
  title: string;
  signature: string;
  vault: string;
  timestamp: number | null;
  amount: bigint | null;
  status: string;
  token: TokenInfo;
}
export type GuardianAction = 'freeze' | 'unfreeze' | 'rescue' | 'approve' | 'cancel';
