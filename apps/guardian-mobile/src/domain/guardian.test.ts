import { describe, expect, it } from 'vitest';
import { formatUnits, approvalBlockReason, riskReasons, unlockIntent, availableBalance } from './guardian';

const policy = { mode: 'strict' as const, dailyLimit: 100_000_000n };
const vault = { status: 'active' as const, policyVersion: 3n, policy };
const request = { status: 'pending' as const, policyVersion: 3n, amount: 250_000_001n };

describe('Guardian decisions', () => {
  it('shows exact token amounts beyond Number precision without rounding', () => {
    expect(formatUnits(18_446_744_073_709_551_615n, 6)).toBe('18,446,744,073,709.551615');
    expect(formatUnits(250_000_001n, 6)).toBe('250.000001');
    expect(formatUnits(0n, 6)).toBe('0.00');
  });
  it('rejects invalid mint precision at the formatting boundary', () => {
    expect(() => formatUnits(1n, -1)).toThrow('Invalid token precision');
  });
  it('lets a guardian approve a current pending request in an active strict vault', () => {
    expect(approvalBlockReason(vault, request)).toBeNull();
  });
  it('explains why frozen, stale, standard-mode and already approved requests cannot be approved', () => {
    expect(approvalBlockReason({ ...vault, status: 'frozen' }, request)).toMatch(/frozen/i);
    expect(approvalBlockReason(vault, { ...request, policyVersion: 2n })).toMatch(/stale/i);
    expect(approvalBlockReason({ ...vault, policy: { ...policy, mode: 'standard' } }, request)).toMatch(/standard/i);
    expect(approvalBlockReason(vault, { ...request, status: 'approved' })).toMatch(/already/i);
  });
  it('derives risk reasons from chain facts without inventing a risk score', () => {
    expect(riskReasons(vault, request, false)).toEqual([
      'Destination owner is outside the trusted list.',
      'Amount exceeds the full daily instant limit.',
      'Strict mode requires guardian approval.',
    ]);
    expect(riskReasons(vault, request, null)).toContain('Destination owner could not be verified.');
  });
  it('routes a duress PIN to freeze, never to the requested approval', () => {
    expect(unlockIntent('1234', { normal: '1234', duress: '9999' })).toBe('unlock');
    expect(unlockIntent('9999', { normal: '1234', duress: '9999' })).toBe('freeze');
    expect(unlockIntent('0000', { normal: '1234', duress: '9999' })).toBe('reject');
  });
  it('subtracts reservations without replacing an unknown balance with zero', () => {
    expect(availableBalance(500n, 200n)).toBe(300n);
    expect(availableBalance(null, 200n)).toBeNull();
    expect(() => availableBalance(100n, 200n)).toThrow('Reservations exceed');
  });
});
