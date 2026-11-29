import { useMemo } from 'react';
import { PublicKey, Transaction } from '@solana/web3.js';
import { useMobileWallet } from '@wallet-ui/react-native-web3js';
import type { TransactionSigner } from '@veto/sdk';
import { connection } from '../config';
import { acceptWalletSignature } from '../domain/signing';

export function useGuardianWallet() {
  const { account, signTransactions, connect, disconnect } = useMobileWallet();
  const publicKey = useMemo(() => account ? new PublicKey(account.address) : null, [account]);
  const signer = useMemo<TransactionSigner | null>(() => {
    if (!publicKey) return null;
    return {
      publicKey,
      async signTransaction<T extends Transaction>(transaction: T): Promise<T> {
        const reviewed = Transaction.from(transaction.serialize({ requireAllSignatures: false }));
        const payer = transaction.feePayer;
        if (!payer) throw new Error('The transaction has no fee payer.');
        const [fee, balance] = await Promise.all([
          connection.getFeeForMessage(transaction.compileMessage(), 'confirmed'),
          connection.getBalance(payer, 'confirmed'),
        ]);
        if (fee.value === null) throw new Error('The transaction blockhash expired.');
        if (balance < fee.value) throw new Error('Insufficient devnet SOL for transaction fees.');
        const signed = await signTransactions<T, T>(transaction);
        acceptWalletSignature(reviewed, signed, publicKey);
        return signed;
      },
    };
  }, [publicKey, signTransactions]);
  return {
    publicKey, signer,
    connect: async () => { await connect(); },
    disconnect,
  };
}
