import type { Vault, WithdrawalRequest } from '@veto/sdk';

type ApprovalVault = Pick<Vault, 'status' | 'policyVersion'> & {
  policy: Pick<Vault['policy'], 'mode' | 'dailyLimit'>;
};
type ApprovalRequest = Pick<WithdrawalRequest, 'status' | 'policyVersion' | 'amount'>;

export const PIN_LENGTH = 4;
export const DEMO_PINS = { normal: '1234', duress: '9999' } as const;
export const SECONDS_PER_HOUR = 3_600;
export const MILLISECONDS_PER_SECOND = 1_000;

export function formatUnits(raw: bigint, decimals: number): string {
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 255) throw new Error('Invalid token precision');
  const magnitude = raw < 0n ? -raw : raw;
  const base = 10n ** BigInt(decimals);
  const whole = (magnitude / base).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const fraction = (magnitude % base).toString().padStart(decimals, '0').replace(/0+$/, '').padEnd(Math.min(2, decimals), '0');
  return `${raw < 0n ? '−' : ''}${whole}${decimals ? `.${fraction}` : ''}`;
}

export function shortAddress(address: string): string {
  return `${address.slice(0, 4)}…${address.slice(-4)}`;
}

export function approvalBlockReason(vault: ApprovalVault, request: ApprovalRequest): string | null {
  if (vault.status === 'frozen') return 'This vault is frozen. Only its guardian can unfreeze it.';
  if (request.policyVersion !== vault.policyVersion) return 'This request is stale after a freeze or policy change.';
  if (vault.policy.mode === 'standard') return 'Standard mode uses the timelock and does not accept guardian approval.';
  if (request.status === 'approved') return 'This request is already approved. Its timelock still applies.';
  return null;
}

export function riskReasons(vault: ApprovalVault, request: ApprovalRequest, trusted: boolean | null): string[] {
  return [
    ...(trusted === null ? ['Destination owner could not be verified.'] : []),
    ...(trusted === false ? ['Destination owner is outside the trusted list.'] : []),
    ...(request.amount > vault.policy.dailyLimit ? ['Amount exceeds the full daily instant limit.'] : []),
    ...(vault.policy.mode === 'strict' ? ['Strict mode requires guardian approval.'] : []),
    ...(request.policyVersion !== vault.policyVersion ? ['Request is stale after a freeze or policy change.'] : []),
  ];
}

export function unlockIntent(pin: string, pins: { normal: string; duress: string }): 'unlock' | 'freeze' | 'reject' {
  if (pin === pins.duress) return 'freeze';
  if (pin === pins.normal) return 'unlock';
  return 'reject';
}

export function availableBalance(balance: bigint | null, outstanding: bigint): bigint | null {
  if (balance === null) return null;
  if (outstanding > balance) throw new Error('Reservations exceed the vault balance. Refresh chain data.');
  return balance - outstanding;
}

export function messageFor(error: unknown): string {
  return error instanceof Error ? error.message : 'The action could not be completed. Try again.';
}
