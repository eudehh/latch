# Veto Guardian for Android

Implementation in progress. The native screen and SDK adapter sources are present, but the official Solana Mobile template, Mobile Wallet Adapter provider integration, dependency installation, and Android verification are **pending network approval**. This directory is not yet a runnable or verified official-template app.

## Current sources

- `src/components`: native React Native controls, Veto SVG mark, dark panels, exact token balances, PIN pad, and floating tab bar.
- `src/screens`: Unlock, Home, Vaults, Vault detail, Requests, withdrawal review, action confirmations, Activity, Settings, PIN confirmation, and owner co-sign review.
- `src/domain`: exact bigint amount formatting, request eligibility, factual risk reasons, PIN routing, and guarded transaction handoff inspection.
- `src/data`: SDK vault/request/event reads and guardian instruction composition. SPL account and balance reads use the SDK client's connection in this adapter; screens do not access RPC.

The app will use `@veto/sdk` as a workspace dependency. No root manifest or workspace configuration has been edited. App package configuration and the Metro workspace strategy must be finalized against the retrieved official template.

## Demo PINs

Planned local demo PINs are `1234` for normal unlock and `9999` for duress. These constants currently route the domain decision only; persistent device storage and the unlock controller are not integrated yet. They are a demo device lock, not wallet security. No private key is generated or stored by the mobile sources.

Duress must route to real SDK freeze instructions instead of approving a withdrawal. MWA still requires wallet authorization and signing, and Android may display that wallet interaction. A silent, guaranteed freeze under coercion is **not** possible with this flow. Refused signatures, unavailable RPC, insufficient fee funds, or a locked wallet can prevent a freeze. Chain status must remain truthful; no fake approval or protected state is displayed.

## Chain behavior designed in the adapters

Once connected to the official MWA provider and a devnet wallet, the adapters support guardian freeze, unfreeze, sequential freeze-all batches, strict-mode withdrawal approval, cancellation, and rescue. Each action must re-read chain state and use SDK instruction builders. Rescue derives the associated token account of the current policy's safe wallet and creates it idempotently; there is no editable destination.

Freeze all targets every active vault naming the connected guardian, across mints. Vault listing and balances target the configured devnet mint. Balances are bigint token base units; no USD pricing is used. The configured classic SPL mint's decimals are fetched from chain and its demo symbol is USDC-dev. Unknown balances remain unavailable.

Activity decodes actual SDK program events from recent transactions; it is not a Watchtower alert feed. Risk reasons describe request facts without a fabricated score.

The handoff inspector accepts the existing `/guardian/sign?tx=<base64url>` link or its payload. It allows one reconstructed SDK instruction for create vault, update policy, or add trusted address. It verifies the owner signature and expected guardian, owner, mint, accounts, and permissions. Durable nonces, unrelated instructions and unsupported operations are rejected. Runtime blockhash checks, MWA co-signing, submission and confirmation remain to be integrated.

## Verification so far

The seven `src/domain/guardian.test.ts` tests were run with the existing web Vitest binary and passed. They cover exact large token amounts, invalid precision, happy-path and rejected approval, factual risk reasons, PIN routing, and unknown/reserved balances. They were first run before implementation and failed because the module was missing.

Co-sign tests were added using real SDK instruction builders. Their first run failed because the implementation was missing. Their post-implementation run is pending: the shared root `node_modules/.pnpm` directory became unavailable during this task. The MWA dependency has not been mocked or verified on a device.

Required completion checks are still pending: app `npx tsc --noEmit`, template lint/tests, Android Expo export or prebuild, and the repository web check. No Android emulator, Seeker device, wallet signing session, or chain transaction has been verified. There is no Gradle build, deployment, commit, push or tag.

## Next integration step

With network approval, run the official `npx solana-mobile@latest create` workflow into a temporary directory, then merge the official scaffold into this app without overwriting these sources. If the CLI cannot run, retrieve `solana-mobile/solana-mobile-expo-template` and record its exact revision and retrieval steps here. Preserve its MWA provider/hooks and native polyfills. Finalize the app package name as `@veto/guardian-mobile`, SDK workspace dependency, local Metro resolution, native entrypoint, local demo PIN persistence, and devnet configuration.

Emulator/Seeker setup commands will be recorded after observing the template's actual scripts and native requirements. A native Android development build and an installed devnet wallet supporting MWA are required; Expo Go or a web wrapper does not satisfy the mobile track.
