export function walletError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  if (/wallet.not.found|no.*wallet|activitynotfound|found no installed wallet|could not find.*wallet/i.test(message)) {
    return 'Install an Android wallet supporting Mobile Wallet Adapter, switch it to devnet, then connect again.';
  }
  if (/declin|reject|cancel|authorization failed|not signed/i.test(message)) return 'Wallet request declined. No success has been confirmed. You can try again.';
  if (/insufficient|no.*funds|debit.*credit/i.test(message)) return 'The fee payer needs devnet SOL for fees and any token account creation. Fund it and try again.';
  if (/blockhash|block height exceeded|expired/i.test(message)) return 'The transaction expired. Refresh chain data, or ask the owner for a fresh co-sign link, then try again.';
  if (/network|fetch|timeout|timed out|429|503|rpc|socket/i.test(message)) return 'Devnet RPC is unavailable or confirmation timed out. Check Activity or the transaction on devnet before retrying.';
  if (/auth.*token|reauthoriz/i.test(message)) return 'Wallet authorization expired. Disconnect and reconnect your guardian wallet.';
  return message;
}
