import { useCallback, useEffect, useRef, useState } from 'react';
import { PublicKey } from '@solana/web3.js';
import { config, mint, token, veto } from './config';
import { DEMO_PINS, unlockIntent } from './domain/guardian';
import { decodeHandoff, inspectHandoff } from './domain/cosign';
import { walletError } from './domain/wallet-error';
import { executeGuardianAction, freezeGuardedVaults } from './data/actions';
import { sendHandoff } from './data/cosign';
import { useGuardianData } from './data/useGuardianData';
import { useGuardianWallet } from './wallet/useGuardianWallet';
import { useGuardianNavigation } from './navigation/useGuardianNavigation';
import { useIncomingHandoff } from './navigation/useIncomingHandoff';
import type { ActionTarget, Confirmation } from './navigation/types';

export function useGuardianController() {
  const wallet = useGuardianWallet();
  const [unlocked, setUnlocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const working = useRef(false);
  const data = useGuardianData(veto, mint, token, wallet.publicKey);
  const nav = useGuardianNavigation(unlocked, busy);
  const { push } = nav;
  const { pending, clear, error: handoffError } = useIncomingHandoff();

  const run = useCallback(async (operation: () => Promise<void>) => {
    if (working.current) return;
    working.current = true;
    setBusy(true); setError(null); setNotice(null);
    try { await operation(); }
    catch (failure) { setError(walletError(failure)); }
    finally { working.current = false; setBusy(false); }
  }, []);

  const readHandoff = useCallback(async (input: string) => {
    const guardian = wallet.publicKey;
    if (!guardian) throw new Error('Connect the guardian wallet before reviewing a co-sign request.');
    const transaction = decodeHandoff(input);
    const summary = await inspectHandoff(veto, transaction, guardian, mint);
    if (!transaction.recentBlockhash || !(await veto.connection.isBlockhashValid(transaction.recentBlockhash, { commitment: 'confirmed' })).value) throw new Error('The owner transaction blockhash expired.');
    return { transaction, summary };
  }, [wallet.publicKey]);

  const review = useCallback(async (input: string) => {
    const target = await readHandoff(input);
    push({ name: 'cosign', target });
  }, [readHandoff, push]);

  useEffect(() => {
    if (!unlocked || busy || !pending) return;
    let current = true;
    readHandoff(pending).then(target => {
      if (!current) return;
      clear();
      push({ name: 'cosign', target });
    }).catch(failure => {
      if (!current) return;
      clear();
      setError(walletError(failure));
    });
    return () => { current = false; };
  }, [unlocked, busy, pending, clear, readHandoff, push]);

  async function perform(target: ActionTarget) {
    const signer = wallet.signer;
    if (!signer) throw new Error('Connect your guardian wallet.');
    if (target.action === 'freezeAll') {
      const signatures = await freezeGuardedVaults(veto, signer);
      setNotice(signatures.length ? `${signatures.length} freeze batch(es) confirmed on devnet.` : 'No active vaults registered to this guardian need freezing.');
      return;
    }
    const result = await executeGuardianAction(veto, signer, target.action, new PublicKey(target.vault), target.request ? new PublicKey(target.request) : undefined);
    setNotice(`Confirmed on devnet: ${result.signature}`);
  }

  async function unlock(pin: string) {
    const intent = unlockIntent(pin, DEMO_PINS);
    if (intent === 'reject') throw new Error('Incorrect demo PIN.');
    if (!wallet.publicKey) throw new Error('Connect a guardian wallet first.');
    setUnlocked(true);
    if (intent === 'freeze') await run(async () => {
      try { await perform({ action: 'freezeAll' }); }
      finally { data.refresh(); }
    });
  }

  async function confirm(confirmation: Confirmation, pin: string) {
    const intent = unlockIntent(pin, DEMO_PINS);
    if (intent === 'reject') throw new Error('Incorrect demo PIN.');
    await run(async () => {
      try {
        if (intent === 'freeze') {
          try { await perform({ action: 'freezeAll' }); }
          finally { nav.home(); }
          return;
        }
        if (confirmation.kind === 'action') await perform(confirmation.target);
        if (confirmation.kind === 'cosign') {
          if (!wallet.signer) throw new Error('Connect your guardian wallet.');
          const signature = await sendHandoff(veto, wallet.signer, confirmation.target.transaction);
          setNotice(`Co-sign confirmed on devnet: ${signature}`);
        }
        nav.home();
      } finally { data.refresh(); }
    });
  }

  const connect = () => { void run(wallet.connect); };
  const disconnect = () => { void run(async () => { await wallet.disconnect(); setUnlocked(false); nav.home(); }); };
  const lock = () => { if (!busy) { setUnlocked(false); nav.home(); setNotice(null); setError(null); } };
  const action = (target: ActionTarget) => nav.push({ name: 'action', target });
  const onReview = (input: string) => { void run(() => review(input)); };
  return { config, wallet, data, nav, unlocked, busy, error: error ?? handoffError, notice, connect, disconnect, lock, unlock, confirm, action, onReview };
}
