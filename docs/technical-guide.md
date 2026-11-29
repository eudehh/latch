# Technical guide

[Back to the README](../README.md)

Live app: [latch-lilac.vercel.app](https://latch-lilac.vercel.app) · [demo video](https://latch-lilac.vercel.app/latch-demo.mp4)

This guide describes the checked-in code. Source review does not establish that a deployed binary matches this checkout, and recorded measurements are not production guarantees.

## Program layout

```text
programs/veto/src/
├── lib.rs                 # instruction dispatch
├── state/
│   ├── policy.rs          # policy, modes and cumulative spending window
│   ├── vault.rs           # roles, freeze, reservations and withdrawal rules
│   └── withdrawal_request.rs
├── instructions/
│   ├── lifecycle/         # create_vault, deposit
│   ├── withdrawal/        # trusted, request, approve, execute, cancel
│   ├── admin/             # policies, trusted addresses, guardian, watchtower
│   └── emergency/         # freeze, freeze_all, unfreeze, rescue
├── events.rs
├── token.rs
├── error.rs
└── constants.rs
```

Existing implementation boundaries:

- **Validation and rules:** `CreateVault` uses declarative Anchor account constraints and a thin `handle`; policy validation and spending rules live on state types ([create_vault.rs:13](../programs/veto/src/instructions/lifecycle/create_vault.rs#L13), [policy.rs:39](../programs/veto/src/state/policy.rs#L39)).
- **Independent accounts:** `Vault` holds per-owner/mint state without a global state account; request PDAs derive from vault + nonce. The trusted list is bounded by `MAX_TRUSTED_ADDRESSES` (10) ([vault.rs:21](../programs/veto/src/state/vault.rs#L21), [pda.ts:18](../sdk/src/pda.ts#L18), [constants.rs:18](../programs/veto/src/constants.rs#L18)).
- **One outflow helper:** `transfer_from_vault` signs `transfer_checked` with vault PDA seeds ([token.rs:9](../programs/veto/src/token.rs#L9)).
- **Emergency behavior:** `Vault.freeze` is idempotent; `FreezeAll.handle` rejects an unauthorized account and fails the whole transaction ([vault.rs:93](../programs/veto/src/state/vault.rs#L93), [freeze_all.rs:18](../programs/veto/src/instructions/emergency/freeze_all.rs#L18)).
- **Token boundary:** `CreateVault.token_program` accepts classic SPL Token, excluding Token-2022 extension behavior in this version ([create_vault.rs:45](../programs/veto/src/instructions/lifecycle/create_vault.rs#L45)).

See the [README roles table](../README.md#what-it-is) for signer requirements and the [README withdrawal paths](../README.md#withdrawal-paths) for request invalidation.

## SDK

The exported `Veto` facade creates a vault with both owner and guardian signatures, then deposits exact base units ([client.ts:30](../sdk/src/client.ts#L30), [client.ts:80](../sdk/src/client.ts#L80)). This example assumes caller-provided connection, public keys, compatible signers and an existing funded source token account:

```ts
import { Veto } from "@veto/sdk";

const veto = new Veto(connection);
const { vault } = await veto.createVault(
  {
    mint,
    safeAddress,
    dailyLimit: 100_000_000n,
    delaySeconds: 86_400,
    mode: "strict",
    trustedAddresses: [trusted],
  },
  ownerWallet,
  guardianWallet,
);
await veto.deposit(vault, ownerWallet, sourceTokenAccount, 1_000_000_000n);
```

The amounts above are example base units, not live balances. `dailyLimit` is the cumulative instant-withdrawal limit; strict approval applies to delayed withdrawals.

| Layer | Responsibility | Source |
|---|---|---|
| `TransactionSigner` / `keypairSigner` | Public key plus transaction signing; adapt a server keypair without persisting it | [signer.ts:8](../sdk/src/signer.ts#L8) |
| `VetoInstructions` | Return composable instructions without sending | [instructions.ts:22](../sdk/src/instructions.ts#L22) |
| `VetoAccounts` | Fetch accounts and list them with server-side `memcmp` filters | [accounts.ts:12](../sdk/src/accounts.ts#L12) |
| `parseEvents` / `parseVetoError` | Typed events and program failures, also consumed by the Watchtower | [index.ts:6](../sdk/src/index.ts#L6) |
| `Veto.send` | Build, sign with each required signer, send and confirm | [client.ts:46](../sdk/src/client.ts#L46) |

The deployed app is `apps/dashboard`; `apps/web` is the earlier version. The web owner interface lives at `/app`; the browser guardian lives at `/guardian` and uses a browser-held devnet demo key. Co-sign links/QR codes send partially signed transactions to `/guardian/sign`, where the guardian reviews the action and any policy relaxation. The signer rejects durable-nonce transactions and extra instructions, except the compute budget instructions that wallets such as Phantom add for priority fees. See the [co-signing domain implementation](../apps/dashboard/src/domain/cosign.ts) and [guardian signing page](../apps/dashboard/src/app/guardian/sign/page.tsx).

## Watchtower

```text
RPC websocket (live) ─┐
                     ├─> dedupe ─> per-vault queue ─> snapshot ─> rules ─> score ─> freeze / alert
RPC backfill (gaps) ──┘                                                        └─> checkpoint
                                                                                  (backfill only)
```

The service is organized into pure `domain/` rules, `ports/` interfaces, an `application/` pipeline, and RPC/storage/notification/HTTP `adapters/`. `main.ts` composes them ([main.ts:22](../services/watchtower/src/main.ts#L22)).

### Default rules

The thresholds below come from `DEFAULT_RULE_CONFIG` and the exported rules ([rules/index.ts:21](../services/watchtower/src/domain/rules/index.ts#L21)).

| Rule | Fires on | Severity |
|---|---|---|
| `untrusted-destination` | Delayed request to a non-trusted wallet | high |
| `large-amount` | Request for at least 20% / 50% / 90% of vault balance | medium / high / critical |
| `request-burst` | At least 3 requests on one vault in 10 minutes | high |
| `cross-vault` | Requests on at least 2 vaults of one guardian in 10 minutes | critical |
| `defense-tampering` | Watchtower revocation by someone other than the guardian; a tripwire for behavior the checked-in program forbids | critical |
| `trusted-drain` | Trusted withdrawals reach at least 90% of the daily limit | medium |

Severity weights are low = 1, medium = 3, high = 6, critical = 10. `DEFAULT_ENGINE_CONFIG` alerts at a total score of 3 and recommends a freeze at 10. Auto-freeze requires an active vault that authorized this service's key; otherwise the service alerts. An untrusted request for at least 50% scores 12 and triggers a freeze, while a small untrusted request scores 6 and only alerts ([rules/types.ts:6](../services/watchtower/src/domain/rules/types.ts#L6), [engine.ts:29](../services/watchtower/src/domain/engine.ts#L29)).

The cross-vault rule can trigger a batch freeze of affected vaults. The service's `SolanaDefender` implements `freeze` and `freezeAll`; although the on-chain restricted role can also cancel requests, this adapter does not automate cancellation ([defender.ts:20](../services/watchtower/src/adapters/solana/defender.ts#L20)).

### Processing and operations

- Ordered backfill advances the checkpoint; the live stream is a fast path. Dedupe handles overlap. Rules use chain time, and the service checks a triggering request is still open before freezing ([watchtower.ts:79](../services/watchtower/src/application/watchtower.ts#L79), [watchtower.ts:164](../services/watchtower/src/application/watchtower.ts#L164)).
- Events run serially per vault, with parallel processing across vaults, a global concurrency cap and bounded pending queue ([keyed-executor.ts:8](../services/watchtower/src/application/keyed-executor.ts#L8)).
- `VETO_SHARD=i/n` assigns by guardian so one instance sees that guardian's cross-vault activity ([sharding.ts:22](../services/watchtower/src/application/sharding.ts#L22)).
- `GET /healthz` exposes service health/checkpoint; `GET /metrics` exposes counters and latency summaries. Neither is an alert-history API ([server.ts:8](../services/watchtower/src/adapters/http/server.ts#L8)).

The earlier README recorded approximately 0.5 seconds detection-to-freeze on a local validator. On 28 November 2026 the hosted service on devnet reported 10 freezes, p50 966 ms and maximum 1,051 ms. These are measurements from small samples, not a latency guarantee. The live-validator test logs a fresh latency sample when run ([watchtower.e2e.test.ts:76](../services/watchtower/test/watchtower.e2e.test.ts#L76)).

Export configuration in the shell before starting the service; `loadConfig` reads `process.env` and requires `VETO_RPC_URL`. Copying the template to `.env` alone does not load it. The optional `VETO_WATCHTOWER_KEYPAIR` must name a file outside any Git working tree with no group/other permission bits; omit it for alert-only operation ([config.ts:26](../services/watchtower/src/config.ts#L26), [config.ts:42](../services/watchtower/src/config.ts#L42)). See [the full template](../services/watchtower/.env.example).

## Build and test coverage

Use `make build` for SBPF v0. `make test` rebuilds and runs Rust unit and LiteSVM integration tests against the compiled program and SPL Token program, with a controllable clock. `make sdk` and `make watchtower` also build first, then run typechecking and tests, including end-to-end tests against a throwaway local validator ([Makefile](../Makefile), [validator.setup.ts](../sdk/test/validator.setup.ts)).

| Suite | Defined cases | How counted |
|---|---:|---|
| Program | 58 | `#[test]`: 17 in `src/state/`, 41 in `tests/` |
| SDK | 16 | `it(`: 5 unit, 11 validator end-to-end |
| Watchtower | 40 | `it(`: 36 unit, 4 validator end-to-end |
| Attack demo | 8 | 5 direct `test(` cases plus 3 generated by the error-case loop; confirmed by the Node test runner |
| Dashboard (deployed) | 140 | Vitest runner, 28 Nov 2026, all passing |
| Web app (earlier) | 166 | Vitest runner, including parameterized/generated cases (28 Nov 2026) |

Program, SDK and Watchtower totals are source counts, not passing-run claims. The web typecheck, Vitest suite and production build passed, as did the demo tests, on 28 November 2026. The badges distinguish defined Rust cases from the web runner total. Native guardian tests are outside these counts.

Program integration coverage is split into:

- [`withdrawals.rs`](../programs/veto/tests/withdrawals.rs): instant limits, split withdrawals, destination substitution, timelocks, replay, redirect, overcommit and strict approval.
- [`emergency.rs`](../programs/veto/tests/emergency.rs): attack → freeze → rescue, unfreeze invalidation, restricted/revoked Watchtower and `freeze_all`.
- [`admin.rs`](../programs/veto/tests/admin.rs): stolen-key trust-list attempts, relaxation versus tightening, policy bounds and guardian rotation.
