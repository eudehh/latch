<div align="center">
  <img src="docs/media/logo-badge.svg" alt="Latch logo" width="88" />
  <h1>Latch</h1>
  <p><strong>Your seed leaked. Your funds didn't.</strong></p>
  <p>
    <a href="https://latch-lilac.vercel.app"><strong>Live app</strong></a>
    &nbsp;·&nbsp;
    <a href="https://latch-lilac.vercel.app/latch-demo.mp4"><strong>Demo video (2:43)</strong></a>
    &nbsp;·&nbsp;
    <a href="https://explorer.solana.com/address/CCGR17jqvyJUnk8TnwVVFuZoY8FToc1LpMZ84B3kZfG1?cluster=devnet"><strong>Program on devnet</strong></a>
    &nbsp;·&nbsp;
    <a href="#documentation">Docs</a>
  </p>
  <p>
    <img src="https://img.shields.io/badge/Solana-devnet-9945FF?style=flat-square" alt="Solana devnet" />
    <img src="https://img.shields.io/badge/Anchor-1.2.0-24221F?style=flat-square" alt="Anchor 1.2.0" />
    <img src="https://img.shields.io/badge/Rust_tests-58_defined-568B73?style=flat-square" alt="58 Rust tests defined" />
    <img src="https://img.shields.io/badge/Dashboard_tests-140-568B73?style=flat-square" alt="140 dashboard tests" />
    <img src="https://img.shields.io/badge/Dev3pack-Hackathon_2026-DDD4EC?style=flat-square" alt="Dev3pack Hackathon 2026" />
  </p>
</div>

<p align="center">
  <a href="https://latch-lilac.vercel.app/latch-demo.mp4">
    <img src="docs/media/latch-demo.gif" alt="Latch demo: a vault is created with a guardian, a stolen key attacks it, the watchtower freezes it and the guardian rescues the funds" width="820" />
  </a>
</p>

<p align="center">
  <strong><a href="https://latch-lilac.vercel.app/latch-demo.mp4">▶ Watch the full narrated demo (2:43)</a></strong><br />
  <em>The preview above is silent, shortened and sped up. Everything in it ran on Solana devnet.</em>
</p>

| | |
|---|---|
| **Live app** | [latch-lilac.vercel.app](https://latch-lilac.vercel.app): [owner app](https://latch-lilac.vercel.app/app) · [guardian console](https://latch-lilac.vercel.app/guardian) |
| **Demo video** | [docs/media/latch-demo.mp4](https://latch-lilac.vercel.app/latch-demo.mp4) (2:43, narrated) |
| **Program (devnet)** | [`CCGR17jqvyJUnk8TnwVVFuZoY8FToc1LpMZ84B3kZfG1`](https://explorer.solana.com/address/CCGR17jqvyJUnk8TnwVVFuZoY8FToc1LpMZ84B3kZfG1?cluster=devnet) |
| **Watchtower** | Hosted and running: [health](https://watchtower-production-a01e3d78.up.railway.app/healthz) · [metrics](https://watchtower-production-a01e3d78.up.railway.app/metrics) |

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
- A native Android guardian app (Expo + Mobile Wallet Adapter) builds to an APK in CI, with a demo PIN lock whose duress PIN attempts a real freeze instead of the requested approval. On-device signing and end-to-end duress protection are not verified, and the freeze is not silent.

**In standard mode, a stolen owner key can still withdraw after the timelock unless someone cancels the request or freezes the vault. Strict mode also requires guardian approval of that exact delayed request.** In either mode, existing trusted destinations remain eligible for instant withdrawals within the cumulative limit. Guardian rotation also requires the new guardian to sign.

> Not audited. Do not use with real funds.

## Screens

| Create a vault: rules and safety nets | Attack with the owner's stolen key |
|:---:|:---:|
| <img src="docs/media/demo-create.png" alt="Vault creation wizard with safe address, trusted destinations and watchtower permission" width="420" /> | <img src="docs/media/demo-attack.png" alt="Attack script blocked by the program on devnet" width="420" /> |
| **Frozen by the watchtower** | **Rescued by the guardian** |
| <img src="docs/media/demo-frozen.png" alt="Dashboard showing the vault frozen by the watchtower" width="420" /> | <img src="docs/media/demo-rescue.png" alt="Guardian console rescuing the vault balance to the safe address" width="420" /> |

<p align="center"><em>Frames from the demo video, recorded on devnet.</em></p>

## How the pieces connect

```mermaid
flowchart TD
    subgraph People
        Owner
        Guardian
        Attacker[Attacker with stolen owner key]
    end
    Owner --> Web["Web app · apps/dashboard · /app"]
    Guardian --> GuardianWeb["Guardian console · apps/dashboard · /guardian"]
    Guardian -.-> Mobile["Android guardian · apps/guardian-mobile"]
    Attacker --> SDK["@veto/sdk · sdk/"]
    Web --> SDK
    GuardianWeb --> SDK
    Mobile -.-> SDK
    SDK --> Program["Solana devnet · veto program<br/>Vault PDA · withdrawal requests"]
    Program -->|events| Watchtower["Watchtower service · services/watchtower"]
    Watchtower -->|SDK: freeze / freeze_all only| Program
```

The web app and Watchtower use the same SDK; enforcement lives in the program, so an attacker calling it directly faces the same rules. Each vault is a PDA with its own token account, and each delayed withdrawal has a separate request PDA. A separate authorized Watchtower key has only freeze and cancel permissions; the current service automates freezes and alerts. Dashed connections show the native guardian at `apps/guardian-mobile`: the APK builds, but signing on a device has not been verified.

## Live on Solana devnet

Checked over RPC on 28 November 2026. The program ID also matches [Anchor.toml](Anchor.toml) and the [program source](programs/veto/src/lib.rs).

| Item | Address |
|---|---|
| Program `veto` | [`CCGR17jqvyJUnk8TnwVVFuZoY8FToc1LpMZ84B3kZfG1`](https://explorer.solana.com/address/CCGR17jqvyJUnk8TnwVVFuZoY8FToc1LpMZ84B3kZfG1?cluster=devnet) (executable, SBPF v0) |
| USDC-dev mint, used by the live app | [`274taBRjCiKgJJBxuuDout9PKPVWkx4qw3QhwUgLU8dk`](https://explorer.solana.com/address/274taBRjCiKgJJBxuuDout9PKPVWkx4qw3QhwUgLU8dk?cluster=devnet) (6 decimals, classic SPL Token, a test token with no value) |
| Vault from the video | [`BagvsGKTWQHWD9ymGgDBvShfGnp1wSnE9rKBJAtnvmSm`](https://explorer.solana.com/address/BagvsGKTWQHWD9ymGgDBvShfGnp1wSnE9rKBJAtnvmSm?cluster=devnet) |
| Rehearsal vault, target of the attack script | [`B7kEpoWb5yFDKRgji9dkXo34KaU7TiZEtY3hBv18TUUw`](https://explorer.solana.com/address/B7kEpoWb5yFDKRgji9dkXo34KaU7TiZEtY3hBv18TUUw?cluster=devnet) |
| Restricted watchtower key | [`FQm3r2niGc54MruXXAQrvXqQ3JTYroC54HuaRcAkq4Gp`](https://explorer.solana.com/address/FQm3r2niGc54MruXXAQrvXqQ3JTYroC54HuaRcAkq4Gp?cluster=devnet) |

### Follow the video on-chain

Every step the video shows on its own vault is a devnet transaction. Open the [vault's history](https://explorer.solana.com/address/BagvsGKTWQHWD9ymGgDBvShfGnp1wSnE9rKBJAtnvmSm?cluster=devnet) and match them by time (28 November 2026):

| Time (UTC) | Step | Instruction |
|---|---|---|
| 22:43:45 | Owner and guardian create the vault and authorize the watchtower | `create_vault` + `authorize_watchtower` |
| 22:43:59 | Deposit 1,000 USDC-dev | `deposit` |
| 22:44:14 | 50 to a trusted wallet, instant | `withdraw_trusted` |
| 22:44:30 | 300 is above the limit, so it waits | `request_withdrawal` |
| 22:44:41 | The guardian approves that exact request | `approve_withdrawal` |
| 22:45:16 | Attack: 650 to an unknown address with the owner key | `request_withdrawal` |
| 22:45:17 | The watchtower freezes the vault, and both requests become invalid | `freeze` |
| 22:45:32 | The guardian rescues all 950 to the safe address | `rescue` |

### Try the live app

1. Open [latch-lilac.vercel.app/app](https://latch-lilac.vercel.app/app) with a wallet such as Phantom (used in the video) set to **devnet**, with some devnet SOL for fees.
2. Open [/guardian](https://latch-lilac.vercel.app/guardian) on a second device or browser profile. It holds a local devnet demo key; copy its address.
3. Create a vault naming that guardian, then co-sign it from the guardian device with the link or QR code.

Deposits need USDC-dev, which only the team can mint. To run the full flow with your own test token, use the [local setup](#quick-start) and the [seed script](scripts/demo/README.md).

### Smoke test

An earlier recorded smoke run on devnet passed 10/10 steps with a separate test mint ([`HcA9nKqmJ5YDkc8SDHhkfD2FURG1frpArnmBAVX6S2Fd`](https://explorer.solana.com/address/HcA9nKqmJ5YDkc8SDHhkfD2FURG1frpArnmBAVX6S2Fd?cluster=devnet)), covering creation, deposit, trusted withdrawal, rejected attacks, freeze and rescue.

The [smoke script](scripts/demo/smoke.ts) can repeat that flow. It needs a funded payer that is also the demo mint authority; it is not an anonymous read-only check. Leftover SOL is returned to the payer.

```bash
pnpm --filter @veto/demo smoke --rpc https://api.devnet.solana.com --mint HcA9nKqmJ5YDkc8SDHhkfD2FURG1frpArnmBAVX6S2Fd
```

## Quick start

Requirements: Node.js (24 was used for this checkout), pnpm 10.0.0 (pinned in `package.json`), Rust 1.89 or later, Solana CLI and Anchor CLI 1.2.0. Program integration tests use LiteSVM; SDK and Watchtower end-to-end tests start a throwaway `solana-test-validator`.

```bash
pnpm install
pnpm --filter @veto/sdk build
cp apps/dashboard/.env.example apps/dashboard/.env.local
```

Set these in `apps/dashboard/.env.local` to use the devnet deployment:

```bash
NEXT_PUBLIC_SOLANA_CLUSTER=devnet
NEXT_PUBLIC_RPC_URL=https://api.devnet.solana.com
NEXT_PUBLIC_VETO_MINT=274taBRjCiKgJJBxuuDout9PKPVWkx4qw3QhwUgLU8dk
NEXT_PUBLIC_WATCHTOWER_PUBKEY=FQm3r2niGc54MruXXAQrvXqQ3JTYroC54HuaRcAkq4Gp
VETO_WATCHTOWER_HTTP=https://watchtower-production-a01e3d78.up.railway.app
```

Everything prefixed `NEXT_PUBLIC_` ships to the browser: never put private keys or paid RPC credentials there. To use a paid RPC, set the server-only `SOLANA_RPC_URL` and point `NEXT_PUBLIC_RPC_URL` at `/api/rpc`. A localnet setup needs its own deployed program and mint.

```bash
pnpm --filter @veto/dashboard dev              # http://localhost:3000
```

Validate the apps and program with:

```bash
pnpm --filter @veto/dashboard check            # typecheck + lint + tests + build
pnpm --filter @veto/web check                  # earlier Vite app: typecheck + tests + build
make test                                    # SBPF v0 build + Rust unit / LiteSVM tests
make unit                                    # Rust domain tests only
make lint                                    # formatting + clippy
make secrets                                 # secret scan
make sdk                                     # SDK typecheck + unit / validator tests
make watchtower                              # Watchtower typecheck + unit / validator tests
```

`make build` uses `anchor build --arch v0`; keep that target for the devnet-compatible build. `make setup` optionally enables the repository's secret-blocking pre-commit hook.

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
| `apps/dashboard/` | Next.js app deployed at [latch-lilac.vercel.app](https://latch-lilac.vercel.app): landing page, owner app and guardian console |
| `apps/guardian-mobile/` | Native Android guardian: Expo, Mobile Wallet Adapter and the same SDK |
| `apps/web/` | Earlier Vite web app, kept in the repository; not the deployed one |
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

The hosted instance freezes on devnet. In the video the freeze landed about one second after the attack request (22:45:16 to 22:45:17 UTC); on 28 November 2026 its metrics showed 10 freezes with a p50 of 966 ms and a maximum of 1,051 ms. These are devnet measurements from a small sample, not a guarantee.

Health and counters are available at `GET /healthz` and `GET /metrics`, including detection-to-freeze p50/p95. There is no alert-history API or paid subscription service. See [rules, scoring and processing](docs/technical-guide.md#watchtower).

## Documentation

| Document | Covers |
|---|---|
| [Technical guide](docs/technical-guide.md) | Program layout, SDK example, Watchtower rules, build and test coverage |
| [Attack demo guide](scripts/demo/README.md) | Scenario setup, replay, exit conditions and devnet smoke test |
| [Demo video](https://latch-lilac.vercel.app/latch-demo.mp4) | Full flow on devnet, narrated, 2:43 |
| [Android guardian](apps/guardian-mobile/README.md) | Native app setup, wallet flow and build checks |
| [Product brief](PRODUCT.md) | Brand, voice, product constraints and boundaries |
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
- The MVP uses classic SPL Token; Token-2022 extensions, price feeds, audits and production guarantees are outside the current scope.

Inspired by [BTC Guard](https://devpost.com/software/btc-guard), adapted to Solana's programmable authorization instead of a mempool fee race.

## Built during the hackathon

The repository records the Dev3pack Global Hackathon as 27–29 November 2026. All commits available in this checkout are dated 27–28 November 2026. The existing project history states that before the hackathon there was only the idea and the BTC Guard reference; there is no pre-hackathon implementation in this repository's commit history.

| Date | Built |
|---|---|
| Before 27 Nov | Idea and reference only, according to the existing project account; no earlier implementation commits in this checkout. |
| 27 Nov | Anchor vault program, policy enforcement, freeze/rescue, LiteSVM tests, TypeScript SDK, Watchtower and owner-key hardening. |
| 28 Nov | Web shell and design system; owner and browser guardian flows; co-signing by link/QR; landing page; attack replay and seed scripts; devnet deployment and smoke test; Next.js dashboard deployed on Vercel; hosted Watchtower; Phantom co-signing support; native Android guardian built in CI; demo video. |

## Roadmap

- [x] Anchor program, wallet-agnostic SDK and restricted Watchtower.
- [x] Owner web app and browser guardian with co-signing.
- [x] Devnet deployment, hosted Watchtower, live app and demo video.
- [x] Native Android guardian building to an APK in CI.
- [ ] Validate the native guardian on a Seeker: wallet signing and the duress flow end to end.
- [ ] Independent security audits before production use.
- [ ] Operated Watchtower subscription service.
- [ ] SDK integrations in wallets; the SDK itself already exists.

## Team

| Author | GitHub |
|---|---|
| Kc1t | [@Kc1t](https://github.com/Kc1t) |
| eudehh | [@eudehh](https://github.com/eudehh) |

## License

[MIT](LICENSE)
