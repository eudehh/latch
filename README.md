# Veto

**Self-custody with a freeze button.** Veto is a wallet-agnostic defense protocol for Solana: on-chain withdrawal policies, real-time threat monitoring and restricted emergency recovery. It protects assets deposited into its vaults without requiring users to abandon their existing wallets.

> Hackathon prototype. Not audited. Do not use with real funds.

## Status

| Component | State |
|---|---|
| `programs/veto`: Anchor program | ✅ implemented, 58 tests passing |
| `sdk/`: TypeScript SDK | ✅ implemented, 16 tests (11 e2e on a local validator) |
| `services/watchtower/`: event monitoring + auto-freeze | ✅ implemented, 39 tests (4 e2e on a local validator) |
| `apps/web`: owner app (`/app`) and guardian app (`/guardian`) | ✅ implemented, 153 tests |
| `scripts/demo`: attack replay for the demo | ✅ implemented, 8 tests |

## Devnet deployment

| | |
|---|---|
| Program ID | `CCGR17jqvyJUnk8TnwVVFuZoY8FToc1LpMZ84B3kZfG1` (deployed, SBPF v0) |
| Explorer | [program on devnet](https://explorer.solana.com/address/CCGR17jqvyJUnk8TnwVVFuZoY8FToc1LpMZ84B3kZfG1?cluster=devnet) |
| Demo token (USDC-dev, 6 decimals) | [`HcA9nKqmJ5YDkc8SDHhkfD2FURG1frpArnmBAVX6S2Fd`](https://explorer.solana.com/address/HcA9nKqmJ5YDkc8SDHhkfD2FURG1frpArnmBAVX6S2Fd?cluster=devnet) (classic SPL Token) |
| Smoke test | 10/10 on devnet: create, deposit, trusted withdrawal, attacks rejected, watchtower freeze, rescue |
| Live demo | pending |

Check the deployment yourself at any time; it uses throwaway keys and returns leftover SOL to the payer:

```bash
pnpm --filter @veto/demo smoke --rpc https://api.devnet.solana.com --mint HcA9nKqmJ5YDkc8SDHhkfD2FURG1frpArnmBAVX6S2Fd
```

## How it works

Funds live in a **vault**: an SPL token account whose authority is a PDA of the Veto program. The owner keeps their normal wallet as signer, but the program enforces destination, spending and timing rules that an owner signature alone cannot bypass.

| Role | Can | Can never |
|---|---|---|
| **Owner** (any wallet) | Withdraw instantly to whitelisted wallets within the cumulative limit; request other withdrawals; freeze; cancel; tighten policy; remove trusted addresses | Bypass policy, whitelist new addresses (and never its own address), relax limits, replace the guardian, or disable the watchtower |
| **Guardian** (second device) | Approve (strict mode), cancel, freeze, unfreeze, rescue to the safe address, tighten policy, revoke the watchtower | Send funds anywhere except the pre-registered safe address |
| **Watchtower** (opt-in, revocable) | Freeze, cancel | Withdraw, approve, unfreeze, rescue, change policy |

**Rule of thumb:** weakening protection needs owner + guardian; strengthening it needs either one alone.

### Withdrawal paths

- **Trusted (instant)**: destination token account's *on-chain* authority is whitelisted, its mint matches, and the amount fits the cumulative 24h window.
- **Delayed**: `request_withdrawal` records an immutable amount, destination, nonce and policy version, and reserves the funds. No tokens move. After the timelock, anyone can crank `execute_withdrawal` (funds can only go to the recorded destination). In **strict mode** the guardian must also approve that exact request.
- **Rescue**: only after a freeze, guardian only, and only to the safe address.

### Invalidation via `policy_version`

Every freeze, unfreeze and security-relevant change bumps `vault.policy_version` and releases all reservations. A request created under an older version is dead forever, so unfreezing can never revive it. Anyone can close dead requests, and the rent goes back to the owner.

## Architecture

```
programs/veto/src/
├── lib.rs                 # thin dispatch table, nothing else
├── state/                 # account types + pure domain rules (unit-tested, no VM)
│   ├── policy.rs          #   Policy, SecurityMode, SpendingWindow, relaxation detection
│   ├── vault.rs           #   Vault: roles, freeze, reservations, withdrawal flows
│   └── withdrawal_request.rs
├── instructions/          # one file per instruction: Accounts struct + thin `handle`
│   ├── lifecycle/         #   create_vault, deposit
│   ├── withdrawal/        #   withdraw_trusted, request/approve/execute/cancel_withdrawal
│   ├── admin/             #   add/remove_trusted_address, update/tighten_policy,
│   │                      #   rotate_guardian, authorize/revoke_watchtower
│   └── emergency/         #   freeze, freeze_all, unfreeze, rescue
├── events.rs              # public interface for off-chain consumers (Watchtower)
├── token.rs               # the ONLY code path that moves tokens out of a vault
├── error.rs
└── constants.rs
```

**Design decisions**

- **Layers.** Account validation is declarative in `#[derive(Accounts)]`, handlers only orchestrate, and business rules are plain methods on state types. That keeps the rules testable with `cargo test` in milliseconds, with no VM.
- **Scalability.** There is no global state account. Every vault and request is independent, so the Solana runtime can run instructions on different vaults in parallel. Each request lives in its own PDA (`[request, vault, nonce]`) instead of a growing list. The trusted list is bounded (10), so account size and compute stay O(1).
- **Single outflow path.** Every vault-signed transfer goes through `token::transfer_from_vault` (`transfer_checked`), which keeps the audit surface small.
- **Fail closed.** `freeze_all` is all-or-nothing, and `freeze` is idempotent so a racing guardian and watchtower never fail each other.
- **Restricted token surface.** Only the classic SPL Token program is accepted, which rules out Token-2022 extensions (transfer hooks, permanent delegate) in the MVP.

## Build and test

Prerequisites: Rust, Solana CLI, Anchor CLI 1.2.

```bash
make setup    # once after cloning: enables the secret-blocking pre-commit hook
make test     # anchor build --arch v0 + all tests (unit + LiteSVM integration)
make unit     # domain unit tests only (no build needed)
make lint     # fmt --check + clippy -D warnings
make secrets  # scan the repo for keypairs / tokens
make sdk      # SDK typecheck + unit + e2e against a throwaway local validator
make watchtower  # Watchtower typecheck + unit + live-chain e2e
```

> ⚠️ Always build with `--arch v0` (the Makefile does). Anchor 1.2 defaults to SBPF v3, which is **not active on devnet or mainnet** yet. A v3 binary can't be deployed.

Integration tests run the real compiled program and the real SPL Token program inside [LiteSVM](https://github.com/LiteSVM/litesvm), with a controllable clock. No validator is needed:

- `tests/withdrawals.rs`: instant limits, split withdrawals, destination substitution, timelock, replay, redirect, overcommit, strict-mode approval
- `tests/emergency.rs`: the full attack → freeze → rescue story, unfreeze-doesn't-revive, watchtower restrictions and revocation, `freeze_all`
- `tests/admin.rs`: stolen-key whitelist attempts, relax vs tighten, policy bounds, guardian rotation

## Web app

`apps/web` is the user-facing product, built on the SDK.

- **Owner app (`/app`)**: create a vault, deposit, withdraw (the app shows whether a withdrawal is instant or delayed before you sign), track requests through their timelock, edit policies, freeze, and read the vault's on-chain activity.
- **Guardian app (`/guardian`)**: open it on a second device. It holds a devnet demo key in that browser and shows every vault the key guards, with freeze, freeze all, cancel, approve, unfreeze, rescue and revoke-watchtower actions.
- **Co-signing**: actions that weaken protection (creating a vault, relaxing a policy, trusting a new address) need both keys. The owner signs first and the app hands the partially signed transaction to the guardian through a link or QR code (`/guardian/sign`). The guardian sees a plain-language summary, with a warning on every relaxation, before signing. The page refuses durable-nonce transactions, so a co-sign link can't be replayed later.

```bash
pnpm install
cp apps/web/.env.example apps/web/.env.local   # cluster, RPC, mint, watchtower key
pnpm --filter @veto/web dev                    # http://localhost:5173
pnpm --filter @veto/web check                  # typecheck + tests + build
```

## Attack demo

`scripts/demo` plays an attacker who holds the owner's stolen seed phrase. It talks to the program directly, with no UI involved, and shows each attempt failing on-chain: an untrusted instant withdrawal, disabling the watchtower, then a delayed request that the watchtower freezes before it can execute. See [`scripts/demo/README.md`](scripts/demo/README.md).

```bash
pnpm --filter @veto/demo attack --owner /path/outside/repo/owner.json --rpc <url> --mint <mint>
```

## SDK

`@veto/sdk` is wallet-agnostic: anything with `{ publicKey, signTransaction }` can sign, including wallet-adapter wallets, Seed Vault, or a server keypair via `keypairSigner`.

```ts
import { Veto } from "@veto/sdk";

const veto = new Veto(connection);
const { vault } = await veto.createVault(
  { mint, safeAddress, dailyLimit: 100_000_000n, delaySeconds: 86_400, mode: "strict", trustedAddresses: [trusted] },
  ownerWallet,
  guardianWallet, // the guardian co-signs creation
);
await veto.deposit(vault, ownerWallet, sourceTokenAccount, 1_000_000_000n);
```

Layers: `VetoInstructions` (pure builders that return `TransactionInstruction`s and need no wallet), `VetoAccounts` (reads, using server-side `memcmp` filters), `parseEvents` / `parseVetoError` (typed events and errors, shared with the Watchtower), and `Veto` (a thin facade that builds, signs, sends and confirms). Amounts are always `bigint`.

## Watchtower

`services/watchtower` watches the program's events and decides, with deterministic rules, whether to alert the guardian or freeze the vault. It can only freeze if the vault opted in by authorizing its restricted key, which can only freeze and cancel.

```
RPC websocket (live) ─┐
                      ├─> dedupe ─> per-vault serial queue ─> vault snapshot ─> rules ─> score ─> freeze / alert
RPC backfill (gaps) ──┘                                                              └─> checkpoint (backfill only)
```

| Rule | Fires on | Severity |
|---|---|---|
| `untrusted-destination` | request to a non-whitelisted wallet | high |
| `large-amount` | request ≥20% / 50% / 90% of the vault | medium / high / critical |
| `request-burst` | ≥3 requests on one vault in 10 min | high |
| `cross-vault` | requests on ≥2 vaults of one guardian in 10 min | critical (freezes all of them) |
| `defense-tampering` | the watchtower is revoked by anyone other than the guardian (tripwire: the program forbids it) | critical |
| `trusted-drain` | trusted withdrawals reach ≥90% of the daily limit | medium |

The score is the sum of severity weights (1/3/6/10): ≥3 alerts, ≥10 freezes. So an untrusted request for 50% or more of the vault freezes, while a small untrusted payment only alerts.

**Architecture** (hexagonal): `domain/` (events, pure rules, engine, no I/O) · `ports/` (interfaces) · `application/` (pipeline) · `adapters/` (Solana RPC, memory stores, webhook, HTTP) · `main.ts` (composition root).

**Correctness and scale**
- Ordered backfill advances the checkpoint, never the live stream, so gaps and crashes can't skip events. Dedupe makes the live/backfill overlap harmless.
- Each vault's events are processed in order, different vaults in parallel, with a concurrency cap and a bounded queue (backpressure).
- Horizontal scaling: `VETO_SHARD=i/n`, sharded by **guardian**, so the cross-vault rule sees all of one guardian's vaults on one instance.
- Rules use chain time and the service checks a request is still open before freezing, so replaying history never causes a wrongful freeze.
- `GET /healthz`, `GET /metrics` (counters plus detection-to-freeze p50/p95). Measured **~0.5 s** on a local validator.

```bash
cp services/watchtower/.env.example .env   # placeholders; .env is gitignored
pnpm --filter @veto/watchtower start
```

## Secrets policy

No keypair, wallet, `.env` file or API token is ever committed. `.gitignore` excludes them, and `.githooks/pre-commit` (`scripts/check-secrets.sh`) blocks any commit that contains key-shaped files or content, even if they're force-added. Program and deploy keypairs live in the gitignored `target/deploy/` or outside the repo; back them up offline. The Watchtower refuses to start if its keypair is inside a git working tree or readable by other users, and it never logs RPC or webhook URLs.

## Trust assumptions and out of scope

- Protection applies only to assets **in the vault**. Executed withdrawals can't be reversed.
- Trusted recipients, a compromised guardian key, the mint's freeze authority, and the program upgrade authority are separate trust assumptions.
- **Owner-key hardening:** a stolen owner key can't disable the watchtower (revocation is guardian-only) and can't route instant withdrawals to itself (the owner's address can never be trusted). It *can* still send up to the daily limit to existing trusted addresses, so only trust wallets that **don't share the owner's seed phrase**. The program can't detect sibling wallets of the same seed.
- **Guardian independence:** if the owner and guardian keys are both compromised (for example the same seed or the same device), Veto can't protect the funds. A compromised guardian alone can't steal, because rescue only goes to the safe address and changing it needs both keys.
- **Guardian loss:** there is deliberately no unilateral owner bypass. A recovery mechanism still has to be specified.
- In standard mode, if monitoring fails, a malicious request can execute after the timelock. Use strict mode for high-value vaults.

Inspired by [BTC Guard](https://devpost.com/software/btc-guard), adapted to Solana's programmable authorization instead of a mempool fee race.

## Built during the hackathon

All of this repository was written during the Dev3pack Global Hackathon (27–29 Nov 2026), as the commit history shows.

| Date | Built |
|---|---|
| 27 Nov | Anchor program (vaults, policies, timelocked requests, freeze and rescue), LiteSVM test suite, TypeScript SDK, Watchtower service |
| 28 Nov | Web app: owner app, guardian app, owner → guardian co-signing by link or QR, attack demo script, devnet deployment |

Before the hackathon there was only the idea and the reference above.

## License

MIT
