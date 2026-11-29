// Anchor's browser bundle retains NodeWallet.local; native signing must stay in MWA.
exports.readFileSync = () => {
  throw new Error('Filesystem wallets are unavailable in Latch Guardian. Connect an Android wallet through Mobile Wallet Adapter.');
};
