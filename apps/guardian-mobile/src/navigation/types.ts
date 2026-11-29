import type { GuardianAction } from '../data/models';
import type { HandoffSummary } from '../domain/cosign';
import type { Transaction } from '@solana/web3.js';

export type ActionTarget = { action: 'freezeAll' } | { action: GuardianAction; vault: string; request?: string };
export interface CosignTarget { transaction: Transaction; summary: HandoffSummary }
export type Confirmation = { kind: 'action'; target: ActionTarget } | { kind: 'cosign'; target: CosignTarget };
export type Route =
  | { name: 'tabs' }
  | { name: 'vault'; address: string }
  | { name: 'requests'; vault?: string }
  | { name: 'request'; address: string }
  | { name: 'action'; target: ActionTarget }
  | { name: 'cosign'; target: CosignTarget }
  | { name: 'pin'; confirmation: Confirmation };
