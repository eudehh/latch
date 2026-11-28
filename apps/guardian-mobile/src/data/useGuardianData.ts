import { useCallback, useEffect, useState } from 'react';
import type { PublicKey } from '@solana/web3.js';
import type { Veto } from '@veto/sdk';
import type { ActivityItem, GuardedRequest, GuardedVault, TokenInfo } from './models';
import { createGuardianGateway } from './gateway';
import { messageFor } from '../domain/guardian';

interface GuardianData {
  vaults: GuardedVault[];
  requests: GuardedRequest[];
  activity: ActivityItem[];
  loading: boolean;
  ready: boolean;
  error: string | null;
  activityError: string | null;
  activityReady: boolean;
}
const EMPTY: GuardianData = { vaults: [], requests: [], activity: [], loading: false, ready: false, error: null, activityError: null, activityReady: false };

export function useGuardianData(veto: Veto, mint: PublicKey, token: TokenInfo, guardian: PublicKey | null) {
  const [data, setData] = useState<GuardianData>(EMPTY);
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision(value => value + 1), []);
  useEffect(() => {
    let current = true;
    if (!guardian) { setData(EMPTY); return; }
    const gateway = createGuardianGateway(veto, mint, token);
    setData({ ...EMPTY, loading: true });
    async function load() {
      try {
        if (!guardian) return;
        const vaults = await gateway.vaults(guardian);
        const requests = await gateway.requests(vaults);
        if (!current) return;
        setData({ ...EMPTY, vaults, requests, loading: false, ready: true });
        try {
          const activity = await gateway.activity(vaults);
          if (current) setData(previous => ({ ...previous, activity, activityReady: true }));
        } catch (error) {
          if (current) setData(previous => ({ ...previous, activityError: messageFor(error) }));
        }
      } catch (error) {
        if (current) setData({ ...EMPTY, error: messageFor(error) });
      }
    }
    void load();
    return () => { current = false; };
  }, [veto, mint, token, guardian, revision]);
  return { ...data, refresh };
}
