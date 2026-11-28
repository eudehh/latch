<div align="center">
  <img src="docs/media/logo-badge.svg" alt="Latch logo" width="88" />
  <h1>Latch</h1>
  <p><strong>Your seed leaked. Your funds didn't.</strong></p>
  <p>
    <!-- TODO: live app URL -->
    Live app: coming soon
    &nbsp;·&nbsp;
    <!-- TODO: demo video URL -->
    Demo video: coming soon
    &nbsp;·&nbsp;
    <a href="#documentation">Docs</a>
  </p>
  <p>
    <img src="https://img.shields.io/badge/Solana-devnet-9945FF?style=flat-square" alt="Solana devnet" />
    <img src="https://img.shields.io/badge/Anchor-1.2.0-24221F?style=flat-square" alt="Anchor 1.2.0" />
    <img src="https://img.shields.io/badge/Rust_tests-58_defined-568B73?style=flat-square" alt="58 Rust tests defined" />
    <img src="https://img.shields.io/badge/Web_tests-166-568B73?style=flat-square" alt="166 web tests" />
    <img src="https://img.shields.io/badge/Dev3pack-Hackathon_2026-DDD4EC?style=flat-square" alt="Dev3pack Hackathon 2026" />
  </p>
</div>

<p align="center">
  <img src="docs/media/landing-hero.png" alt="Latch landing page introducing self-custody with a freeze button" width="760" />
</p>

## What it is

Latch is a wallet-agnostic defense protocol for assets deposited into Solana vaults. Your existing wallet remains the owner, while the program enforces trusted destinations, spending limits, withdrawal delays and guardian approval. A separate guardian can freeze a vault and rescue its funds to a pre-registered safe address. The codebase still uses the internal name `veto`.

| Role | What they do | Program instructions |
|---|---|---|
| **Owner** | Deposit; withdraw instantly to trusted wallets within the limit; request delayed withdrawals; cancel, freeze and tighten protection. Co-sign vault creation and sensitive changes with the guardian. | `deposit`, `withdraw_trusted`, `request_withdrawal`, `cancel_withdrawal`, `freeze`, `freeze_all`, `tighten_policy`, `remove_trusted_address`; joint `create_vault`, `update_policy`, `add_trusted_address`, `rotate_guardian`, `authorize_watchtower` |
| **Guardian** | Approve strict-mode requests; cancel, freeze, unfreeze and rescue; tighten protection and revoke the watchtower. Co-sign sensitive changes. | `approve_withdrawal`, `cancel_withdrawal`, `freeze`, `freeze_all`, `unfreeze`, `rescue`, `tighten_policy`, `remove_trusted_address`, `revoke_watchtower`; joint instructions above |
| **Watchtower** | Monitor events and alert; use an explicitly authorized, separate key to freeze vaults or cancel requests. Cannot initiate withdrawals, approve, unfreeze, rescue or change policy. | `freeze`, `freeze_all`, `cancel_withdrawal` |

**What makes it different:**

- Protection still applies after an owner key is stolen: the program checks the withdrawal policy even when the signature is valid. Pre-sign transaction scanning addresses an earlier stage; Latch creates an on-chain intervention window.
- Asymmetric roles separate spending from emergency recovery. One owner key cannot silently bypass the policy, and a guardian cannot initiate an arbitrary withdrawal. Trusted instant withdrawals remain possible and emit events.
- Wallet-agnostic signing: the SDK accepts a public key and `signTransaction`; users keep their existing wallet.
- Guardian rescue requires a frozen vault and can send funds only to a token account controlled by the pre-registered safe address. Changing that address requires both keys.
- A native guardian app is **in progress**, with demo PIN routing where a duress PIN selects a freeze intent. End-to-end duress protection and silent freezing are unverified.

**In standard mode, a stolen owner key can still withdraw after the timelock unless someone cancels the request or freezes the vault. Strict mode also requires guardian approval of that exact delayed request.** In either mode, existing trusted destinations remain eligible for instant withdrawals within the cumulative limit. Guardian rotation also requires the new guardian to sign.

> Hackathon prototype. Not audited. Do not use with real funds.

## Screens

| How it works | Guardian |
|:---:|:---:|
| <img src="docs/media/landing-how-it-works.png" alt="Landing page explaining deposits, withdrawal policies and guardian intervention" width="420" /> | <img src="docs/media/landing-guardian.png" alt="Landing page guardian concept showing strict-mode approval with labelled sample data" width="420" /> |

<p align="center"><em>Captured from the landing page (local build).</em></p>

The phone illustration uses labelled sample data. The working guardian interface is the web app at `/guardian`; the pictured native Seeker interface is illustrative, and the native app is in progress.

## How the pieces connect

```mermaid
flowchart TD
    subgraph People
        Owner
        Guardian
        Attacker[Attacker with stolen owner key]
    end
    Owner --> Web["Web app · apps/web · /app"]
    Guardian --> GuardianWeb["Guardian web app · apps/web · /guardian"]
    Guardian -.-> Mobile["Guardian app · apps/guardian-mobile · in progress"]
    Attacker --> SDK["@veto/sdk · sdk/"]
    Web --> SDK
    GuardianWeb --> SDK
    Mobile -.-> SDK
    SDK --> Program["Solana devnet · veto program<br/>Vault PDA · withdrawal requests"]
    Program -->|events| Watchtower["Watchtower service · services/watchtower"]
    Watchtower -->|SDK: freeze / freeze_all only| Program
```

The web app and Watchtower use the same SDK; enforcement lives in the program, so an attacker calling it directly faces the same rules. Each vault is a PDA with its own token account, and each delayed withdrawal has a separate request PDA. A separate authorized Watchtower key has only freeze and cancel permissions; the current service automates freezes and alerts. Dashed connections show the native guardian integration in progress at `apps/guardian-mobile`; a shipped Seeker build has not been verified.

## Live on Solana devnet

The existing deployment record, added on 28 November 2026, identifies the following program and demo mint. The program ID also matches [Anchor.toml](Anchor.toml) and the [program source](programs/veto/src/lib.rs). These are recorded deployment details, not a fresh RPC verification.

| Item | Address / status |
|---|---|
| Program `veto` | [`CCGR17jqvyJUnk8TnwVVFuZoY8FToc1LpMZ84B3kZfG1`](https://explorer.solana.com/address/CCGR17jqvyJUnk8TnwVVFuZoY8FToc1LpMZ84B3kZfG1?cluster=devnet) — recorded as deployed with SBPF v0 |
| Demo mint | [`HcA9nKqmJ5YDkc8SDHhkfD2FURG1frpArnmBAVX6S2Fd`](https://explorer.solana.com/address/HcA9nKqmJ5YDkc8SDHhkfD2FURG1frpArnmBAVX6S2Fd?cluster=devnet) — recorded as USDC-dev, 6 decimals, classic SPL Token; a test token |
| Demo vault and role accounts | Not published; smoke runs generate throwaway owner, guardian, watchtower and destination accounts. |
| Smoke test | Existing record: 10/10 steps on devnet, covering creation, deposit, trusted withdrawal, rejected attacks, freeze and rescue. |

<!-- TODO: publish stable demo vault and public role account addresses, if retained. -->

The [smoke script](scripts/demo/smoke.ts) can repeat that flow. It needs a funded payer that is also the demo mint authority; it is not an anonymous read-only check. Leftover SOL is returned to the payer.

```bash
pnpm --filter @veto/demo smoke --rpc https://api.devnet.solana.com --mint HcA9nKqmJ5YDkc8SDHhkfD2FURG1frpArnmBAVX6S2Fd
```

## Quick start

Requirements: Node.js (24 was used for this checkout), pnpm 10.0.0 (pinned in `package.json`), Rust 1.89 or later, Solana CLI and Anchor CLI 1.2.0. Program integration tests use LiteSVM; SDK and Watchtower end-to-end tests start a throwaway `solana-test-validator`.

```bash
pnpm install
pnpm --filter @veto/sdk build
cp apps/web/.env.example apps/web/.env.local
```

Before starting the web app, set the cluster, RPC URL, supported mint and public Watchtower key in `apps/web/.env.local`. The template defaults to localnet; for the recorded devnet deployment, select `devnet`, use a devnet RPC and the mint above. A localnet setup needs its own deployed program and mint. Everything prefixed `VITE_` is public: never put private keys or paid RPC credentials there.

```bash
pnpm --filter @veto/web dev                    # http://localhost:5173
```

Validate the web app and program with:

```bash
pnpm --filter @veto/web check                  # typecheck + tests + build
make test                                    # SBPF v0 build + Rust unit / LiteSVM tests
make unit                                    # Rust domain tests only
make lint                                    # formatting + clippy
make secrets                                 # secret scan
make sdk                                     # SDK typecheck + unit / validator tests
make watchtower                              # Watchtower typecheck + unit / validator tests
```

`make build` uses `anchor build --arch v0`; keep that target for the prototype's devnet-compatible build. `make setup` optionally enables the repository's secret-blocking pre-commit hook.

Start the Watchtower in another terminal, after building the SDK:

```bash
VETO_RPC_URL=https://api.devnet.solana.com pnpm --filter @veto/watchtower start
```

Without a key it runs in alert-only mode. To enable auto-freeze, export `VETO_WATCHTOWER_KEYPAIR` as an absolute path outside any Git working tree, restrict the file to mode `600`, fund the key for fees, and authorize its public key on the vault with owner + guardian signatures. See the [configuration template](services/watchtower/.env.example); export variables in the shell rather than assuming the service loads `.env` files.

## Repository map

| Path | Purpose |
|---|---|
| `programs/veto/` | Anchor program, pure policy rules and LiteSVM attack tests |
| `sdk/` | `@veto/sdk`: instruction builders, account reads, signing, typed events and errors |
| `apps/web/` | Vite web app: landing page, owner interface and browser guardian |
| `apps/dashboard/` | Next.js dashboard, vault-creation wizard and landing page (in progress, not yet merged) |
| `apps/guardian-mobile/` | Native guardian for Seeker (in progress, not yet merged) |
| `services/watchtower/` | Event monitoring, deterministic risk rules, restricted auto-freeze and alerts |
| `scripts/` | Secret scan and demo tooling: seed, smoke and attack replay |
| `docs/` | Technical guide and README media |

## Withdrawal paths

- **Trusted (instant):** the destination token account's on-chain authority is trusted, its mint matches, and the amount fits the cumulative 24-hour spending window and unreserved balance. This path exists in both modes.
- **Delayed:** `request_withdrawal` fixes the amount, destination, nonce and policy version and reserves funds without transferring tokens. After the timelock, anyone can call `execute_withdrawal`; funds can only go to the recorded destination. Strict mode also needs guardian approval of that request.
- **Rescue:** after a freeze, only the guardian can move the vault balance, and only to a token account owned by the pre-registered safe address.

### Invalidation via `policy_version`

Freezing an active vault, unfreezing it, and security-relevant policy, trust-list or guardian changes bump `vault.policy_version` and release reservations. Repeated freezes are idempotent. Requests from older versions stay invalid forever: unfreezing cannot revive them. Anyone can close stale requests through `cancel_withdrawal`, with rent refunded to the owner.

## Attack demo

[`scripts/demo`](scripts/demo/README.md) replays an attacker holding the owner's stolen seed. It calls the program directly: an untrusted instant withdrawal fails, owner-only Watchtower revocation fails, and a delayed request is frozen by the running Watchtower before execution. A missing freeze or unexpected success fails the demo.

Prepare a funded, active demo vault and run an authorized Watchtower on the same RPC. Keep the owner key outside the repository, then run:

```bash
pnpm --filter @veto/demo attack --owner /path/outside/repo/owner.json --rpc <url> --mint <mint>
```

The demo guide also covers `pnpm --filter @veto/demo seed --rpc <url>` to prepare the scenario and `pnpm --filter @veto/demo check` to validate the script.

## SDK

`@veto/sdk` accepts signers with `{ publicKey, signTransaction }`, including compatible wallet adapters and server keypairs through `keypairSigner`. It exposes `VetoInstructions` for composable builders, `VetoAccounts` for filtered reads, `parseEvents` / `parseVetoError` for typed results, and `Veto` for build → sign → send → confirm. Amounts stay `bigint` base units. See the [SDK example and internals](docs/technical-guide.md#sdk).

## Watchtower

The service consumes live RPC events and ordered backfill, evaluates deterministic rules, and sends alerts to logs or a webhook. Auto-freeze requires explicit per-vault authorization. The separate Watchtower key cannot initiate withdrawals, approve, unfreeze, rescue or change policy; the guardian can revoke it. Current automation freezes individual vaults or batches; cancellation is an on-chain permission, not an automated service action.

Health and counters are available at `GET /healthz` and `GET /metrics`, including detection-to-freeze p50/p95. There is no alert-history API or paid subscription service. See [rules, scoring and processing](docs/technical-guide.md#watchtower).

## Documentation

| Document | Covers |
|---|---|
| [Technical guide](docs/technical-guide.md) | Program layout, SDK example, Watchtower rules, build and test coverage |
| [Attack demo guide](scripts/demo/README.md) | Scenario setup, replay, exit conditions and devnet smoke test |
| [Product brief](PRODUCT.md) | Brand, voice, product constraints and prototype boundaries; its localnet-only deployment note predates the recorded devnet deployment |
| [Working guide](AGENTS.md) | Repository conventions and verification commands |

## Secrets policy

Never commit keypairs, wallets, `.env` files or API tokens. `.gitignore` excludes secret files; the optional `.githooks/pre-commit` hook runs `scripts/check-secrets.sh` to reject key-shaped filenames and content, including force-added files. Program/deploy keys belong in ignored `target/deploy/` or outside the repository, with offline backups. The Watchtower refuses keypairs inside a Git working tree or readable by other users, and does not log RPC or webhook URLs.

## Trust assumptions and out of scope

- Protection covers only assets **deposited in a vault**. Connecting a wallet does not protect its balance, and executed withdrawals cannot be reversed.
- In standard mode, a malicious delayed request can execute if nobody cancels or freezes before the timelock ends. Strict mode requires guardian approval for delayed withdrawals; trusted instant withdrawals still use their existing limit.
- A stolen owner key can still spend up to the instant limit to existing trusted destinations. The owner's own address cannot be trusted, but the program cannot detect sibling wallets sharing a seed. Trust only independently controlled destinations.
- Owner and guardian keys must be independent. If both are compromised, Latch cannot protect the funds. A compromised guardian alone can freeze or deny service, but rescue remains restricted to the safe address, whose replacement needs both keys.
- Watchtower authorization does not enforce key distinctness. Use a separate restricted key; reusing an owner or guardian key also gives it that role's permissions. Automation depends on RPC availability, service operation and fees.
- Trusted recipients, the safe address, the mint's freeze authority and the program upgrade authority remain trust assumptions.
- There is no unilateral owner bypass if the guardian is lost. A guardian-loss recovery mechanism remains unspecified.
- The MVP uses classic SPL Token; Token-2022 extensions, price feeds, audits and production guarantees are outside the current prototype.

Inspired by [BTC Guard](https://devpost.com/software/btc-guard), adapted to Solana's programmable authorization instead of a mempool fee race.

## Built during the hackathon

The repository records the Dev3pack Global Hackathon as 27–29 November 2026. All commits available in this checkout are dated 27–28 November 2026. The existing project history states that before the hackathon there was only the idea and the BTC Guard reference; there is no pre-hackathon implementation in this repository's commit history.

| Date | Built |
|---|---|
| Before 27 Nov | Idea and reference only, according to the existing project account; no earlier implementation commits in this checkout. |
| 27 Nov | Anchor vault program, policy enforcement, freeze/rescue, LiteSVM tests, TypeScript SDK, Watchtower and owner-key hardening. |
| 28 Nov | Web shell and design system; owner and browser guardian flows; co-signing by link/QR; landing page; attack replay and seed scripts; recorded devnet deployment and smoke test; Next.js dashboard and vault-creation wizard. |

## Roadmap

- [x] Anchor program, wallet-agnostic SDK and restricted Watchtower prototype.
- [x] Owner web app and browser guardian with co-signing.
- [x] Recorded devnet deployment and smoke flow.
- [ ] Publish the live app URL and demo video.
- [ ] Ship and validate the native Seeker guardian; demo duress PIN routing exists, with end-to-end protection unverified.
- [ ] Independent security audits before production use.
- [ ] Operated Watchtower subscription service.
- [ ] SDK integrations in wallets; the SDK itself already exists.

## Team

| Author | GitHub |
|---|---|
| Kc1t | [@Kc1t](https://github.com/Kc1t) |
| eudehh | [@eudehh](https://github.com/eudehh) |

## License

MIT
