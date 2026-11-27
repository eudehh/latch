# Veto

**Self-custody with a freeze button.** Veto is a wallet-agnostic defense protocol for Solana: on-chain withdrawal policies, real-time threat monitoring and restricted emergency recovery. It protects assets deposited into its vaults without requiring users to abandon their existing wallets.

> Hackathon prototype. Not audited. Do not use with real funds.

## Status

| Component | State |
|---|---|
| `programs/veto`: Anchor program | ✅ implemented, 54 tests passing |
| `sdk/`: TypeScript SDK | ✅ implemented, 14 tests (9 e2e on a local validator) |
| `services/watchtower/`: event monitoring + auto-freeze | ⏳ planned |
| `apps/guardian`, `apps/demo` | ⏳ planned |

## How it works

Funds live in a **vault**: an SPL token account whose authority is a PDA of the Veto program. The owner keeps their normal wallet as signer, but the program enforces destination, spending and timing rules that an owner signature alone cannot bypass.

| Role | Can | Can never |
|---|---|---|
| **Owner** (any wallet) | Withdraw instantly to whitelisted wallets within the cumulative limit; request other withdrawals; freeze; cancel; tighten policy; remove trusted addresses | Bypass policy, whitelist new addresses, relax limits, or replace the guardian alone |
| **Guardian** (second device) | Approve (strict mode), cancel, freeze, unfreeze, rescue to the safe address, tighten policy | Send funds anywhere except the pre-registered safe address |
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
```

> ⚠️ Always build with `--arch v0` (the Makefile does). Anchor 1.2 defaults to SBPF v3, which is **not active on devnet or mainnet** yet. A v3 binary can't be deployed.

Integration tests run the real compiled program and the real SPL Token program inside [LiteSVM](https://github.com/LiteSVM/litesvm), with a controllable clock. No validator is needed:

- `tests/withdrawals.rs`: instant limits, split withdrawals, destination substitution, timelock, replay, redirect, overcommit, strict-mode approval
- `tests/emergency.rs`: the full attack → freeze → rescue story, unfreeze-doesn't-revive, watchtower restrictions and revocation, `freeze_all`
- `tests/admin.rs`: stolen-key whitelist attempts, relax vs tighten, policy bounds, guardian rotation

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

## Secrets policy

No keypair, wallet, `.env` file or API token is ever committed. `.gitignore` excludes them, and `.githooks/pre-commit` (`scripts/check-secrets.sh`) blocks any commit that contains key-shaped files or content, even if they're force-added. Program and deploy keypairs live in the gitignored `target/deploy/` or outside the repo; back them up offline.

## Trust assumptions and out of scope

- Protection applies only to assets **in the vault**. Executed withdrawals can't be reversed.
- Trusted recipients, a compromised guardian key, the mint's freeze authority, and the program upgrade authority are separate trust assumptions.
- **Guardian loss:** there is deliberately no unilateral owner bypass. A recovery mechanism still has to be specified.
- In standard mode, if monitoring fails, a malicious request can execute after the timelock. Use strict mode for high-value vaults.

Inspired by [BTC Guard](https://devpost.com/software/btc-guard), adapted to Solana's programmable authorization instead of a mempool fee race.

## License

MIT
