1. Prepare a funded, active demo vault on the selected RPC; keep its owner keypair outside the repo and fund the owner with SOL for fees and attacker token-account/request rent.
2. Run `pnpm install` and `pnpm --filter @veto/demo check`.
3. Start the watchtower on the same RPC (`VETO_RPC_URL`), authorize its key with owner + guardian, and keep the vault visible beside a color-capable terminal for the video.
4. Record `pnpm --filter @veto/demo attack --owner /absolute/path/outside/repo/owner.json --rpc http://127.0.0.1:8899 --mint <mint> [--attacker <untrusted-wallet-pubkey>]`; omit `--attacker` to generate a disposable public destination (no secret is saved).
5. Narrate the five real outcomes: `UntrustedDestination` (the program's name for DestinationNotTrusted), `Unauthorized`, request + UTC unlock time, observed freeze after five seconds, then execution blocked; exit 1 means an unexpected result or missing freeze, so inspect/cancel the request and unfreeze with the guardian before another take.
6. To build the whole scenario from scratch (mint, funded vault, trusted "savings" wallet, safe address, authorized watchtower), put `owner`, `guardian`, `watchtower`, `savings`, `safe` and `mint-authority` keypairs in `~/.config/latch-demo/`, fund the owner with SOL, then run `pnpm --filter @veto/demo seed --rpc <url>`. It prints the mint and vault; re-running reuses an existing vault when `--mint` is passed.

## Devnet smoke test

`smoke.ts` runs the whole protection flow against a deployed program with throwaway owner, guardian and watchtower keys. Only the payer is read from disk (default `~/.config/solana/id.json`, or `--payer`); it must be the mint authority of `--mint`. Leftover SOL goes back to the payer.
