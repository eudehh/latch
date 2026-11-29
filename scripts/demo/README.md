# Attack demo guide

[Back to the README](../../README.md) · [Watch the demo video](https://latch-lilac.vercel.app/latch-demo.mp4) · [Live app](https://latch-lilac.vercel.app)

The devnet recording uses mint `274taBRjCiKgJJBxuuDout9PKPVWkx4qw3QhwUgLU8dk` and the hosted watchtower.

1. Prepare a funded, active demo vault on the selected RPC; keep its owner keypair outside the repo and fund the owner with SOL for fees and attacker token-account/request rent.
2. Run `pnpm install` and `pnpm --filter @veto/demo check`.
3. Start the watchtower on the same RPC (`VETO_RPC_URL`), authorize its key with owner + guardian, and keep the vault visible beside a color-capable terminal for the video.
4. Record `pnpm --filter @veto/demo attack --owner /absolute/path/outside/repo/owner.json --rpc http://127.0.0.1:8899 --mint <mint> [--attacker <untrusted-wallet-pubkey>]`; omit `--attacker` to generate a disposable public destination (no secret is saved).
5. Narrate the five real outcomes: `UntrustedDestination` (the program's name for DestinationNotTrusted), `Unauthorized`, request + UTC unlock time, observed freeze after five seconds, then execution blocked; exit 1 means an unexpected result or missing freeze, so inspect/cancel the request and unfreeze with the guardian before another take.
6. To build the whole scenario from scratch (mint, funded vault, trusted "savings" wallet, safe address, authorized watchtower), put `owner`, `guardian`, `watchtower`, `savings`, `safe` and `mint-authority` keypairs in `~/.config/latch-demo/`, fund the owner with SOL, then run `pnpm --filter @veto/demo seed --rpc <url>`. It prints the mint and vault; re-running reuses an existing vault when `--mint` is passed.
7. To test the dashboard end to end in a real browser, run a local validator with the program and a long ledger (`--limit-ledger-size 50000000`), start the watchtower and the dashboard (`NEXT_PUBLIC_VETO_MINT` set to the `mint.json` key in the same folder), then run `pnpm --filter @veto/demo e2e`. It drives Chrome with a test wallet whose signatures are made in Node (keys never enter the page): create vault with guardian co-sign, deposit, instant and delayed withdrawals, guardian approval, a stolen-key attack frozen by the watchtower, and a guardian rescue, checking every step on chain. Screenshots land in `e2e-shots/`. It refuses to run against anything but localhost.

## Devnet smoke test

`smoke.ts` runs the whole protection flow against a deployed program with throwaway owner, guardian and watchtower keys. Only the payer is read from disk (default `~/.config/solana/id.json`, or `--payer`); it must be the mint authority of `--mint`. Leftover SOL goes back to the payer.
