# Latch Guardian for Android

A native Android guardian for Latch on **Solana devnet**. Existing React Native screens are wired to Expo Router, Android back navigation, safe areas, the official template's Mobile Wallet Adapter provider, and `@veto/sdk`. There is no WebView or embedded website. Connecting a wallet does not protect its tokens: only tokens deposited in a Latch vault are protected. Unaudited; no production security claim.

## Official template provenance

Source: [solana-mobile/templates, mobile/expo-web3js-minimal](https://github.com/solana-mobile/templates/tree/fd9c8e58d1fc608ae2ab0346ebfdeb5874a5b9d3/mobile/expo-web3js-minimal), commit `fd9c8e58d1fc608ae2ab0346ebfdeb5874a5b9d3`. This is the current official template selected by `solana-mobile` CLI **0.6.0** (`npx solana-mobile@latest create` at retrieval time). It was fetched as a **tarball of that commit**, rather than by invoking the interactive CLI. It was inspected locally before integration. The superseded `solana-mobile-expo-template` repository was not used.

The template's `index.js`, crypto installation, Metro cache configuration, Expo Router, wallet provider approach, and dependency versions are retained. Its package scripts were inspected; no template install lifecycle script was present. Template licensing is preserved in [LICENSE.solana-mobile-template](LICENSE.solana-mobile-template) (Apache-2.0).

The dependency ranges remain those supplied by the official template: Expo 58, React 19.3.0, React Native 0.88.0 and `@wallet-ui/react-native-web3js` 4.4.1. SDK runtime dependencies, native SVG and Vitest were added on top. The lockfile resolves one `@solana/web3.js` 1.99.0 and one `@anchor-lang/core` 1.2.2. This SDK uses `@anchor-lang/core`, not `@coral-xyz/anchor`. Unused template dependency declarations remain to preserve the provided lockfile; unused template screens/assets were not brought into the app.

## Install and run

Use **Node 22.13+** within the Node 22 release line and npm. From the repository root:

```bash
cd apps/guardian-mobile
npm ci
npm start
```

Use a native Android development build with an installed MWA-compatible Android wallet, configured for devnet. Expo Go cannot load the wallet adapter and crypto native modules. On a machine that already has the Android build toolchain:

```bash
npm run android
```

The app is named **Latch Guardian**, package `xyz.latch.guardian`, scheme `latchguardian`, portrait only. Its launcher, adaptive icon and splash use the repository's `docs/media/logo.svg`, rendered in ink `#010110` on white. MWA identity is `Latch Guardian`, URI `https://latch-lilac.vercel.app`.

## Independent package boundary

This app is excluded from pnpm with exactly `- '!apps/guardian-mobile'` in `pnpm-workspace.yaml`. Install with npm **inside this directory**. Its own `package-lock.json` is included; the root `package.json` and `pnpm-lock.yaml` are unchanged.

No SDK build or root install is needed. Metro watches `../../sdk`, resolves `@veto/sdk` directly to `../../sdk/src/index.ts`, translates the SDK's relative NodeNext `.js` specifiers to their `.ts` source files, and resolves SDK bare imports through this app's node_modules. TypeScript and Vitest use corresponding aliases. No SDK dependency symlink is required. `polyfill.js` installs native crypto and the shared Buffer global before the router imports web3.js. Anchor's browser bundle retains a filesystem-wallet branch; its `fs` import is mapped to a shim that throws if that unsupported branch is invoked. Wallet signing remains in MWA.

## Public configuration

All values are public build-time settings; safe defaults work without an `.env` file. See [.env.example](.env.example).

| Variable | Default |
| --- | --- |
| `EXPO_PUBLIC_RPC_URL` | `https://api.devnet.solana.com` |
| `EXPO_PUBLIC_MINT` | `274taBRjCiKgJJBxuuDout9PKPVWkx4qw3QhwUgLU8dk` |
| `EXPO_PUBLIC_TOKEN_SYMBOL` | `USDC-dev` |
| `EXPO_PUBLIC_TOKEN_DECIMALS` | `6` |

A custom endpoint must serve devnet. The wallet provider always authorizes `solana:devnet`. The program ID is imported from the SDK. The mint must use classic SPL Token, and its fetched precision must match configuration. Balances remain bigint base units until display, with exact token amounts and no USD values. Never put an RPC key, private key or other secret in `EXPO_PUBLIC_*`; these values ship in the APK.

## Demo lock and wallet flow

1. Connect the guardian's Android wallet through MWA.
2. Unlock with demo PIN **1234**.
3. Navigate Home, Vaults, Activity and Settings; pull to refresh chain data.
4. Open a vault or withdrawal request, review the action, enter the demo PIN, then authorize and sign in the wallet.

Demo duress PIN **9999** routes to a real freeze-all attempt instead of the requested approval or co-sign. These PINs are public constants built into the app, stored nowhere sensitive. They are a demonstration device lock, not wallet security. The app never creates, imports or stores a wallet private key. The template provider caches wallet authorization and account metadata through AsyncStorage, and reauthorizes its MWA session before signing. Disconnect clears the app's cached authorization; wallet-side permission management remains in the wallet.

**Duress is not silent or guaranteed.** MWA may show an Android wallet authorization/signing prompt. A refusal, unavailable wallet/RPC, insufficient SOL or expired blockhash can prevent freezing. The UI shows a normal Home screen after the attempt, with truthful confirmation or failure information. It never simulates approval or protection.

A wallet with no supported vault registered to it sees an explicit empty state and can switch wallets in Settings. Missing-wallet, declined-signature, fee-funding, expired-blockhash and RPC/confirmation failures display actionable errors. Nothing is reported successful before confirmation. On a confirmation timeout, inspect devnet Activity or the transaction before retrying.

## Real chain flows

- Reads: vaults registered to the connected guardian, configured-mint token balances, withdrawal requests, policy/status and recent confirmed SDK program events. Activity is not a fabricated Watchtower alert feed. No illustrative chain data is shipped.
- Writes: approve a current strict-mode request, cancel a request, freeze, unfreeze, freeze all and rescue. The existing action adapter re-reads vault/request state before constructing SDK instructions. Each write uses MWA `transact`/`signTransactions` through the template hook, then the app's own devnet connection sends and confirms it through the SDK.
- Freeze all: sequential SDK batches target every active vault registered to the guardian across mints. Partial failures report how many batches confirmed; each batch requires wallet signing.
- Rescue: only a frozen vault's entire balance to the associated token account of its registered safe wallet. The destination cannot be edited. The guardian pays fees and any safe token account creation.
- Co-sign: Settings accepts the owner's link/payload; `latchguardian://sign?tx=<base64url>` opens the same native review after wallet connection and local unlock. Review permits one reconstructed SDK create-vault, update-policy or add-trusted-address instruction. It verifies the owner signature, required guardian, mint, accounts and permissions. Extra instructions, durable nonces and unsupported operations are rejected. The only exception is a compute budget price or limit, the priority fee wallets such as Phantom add. A guardian wallet may add one to its own transactions, never to one the owner already signed. Blockhash validity is checked before and after MWA signing; the owner signature and reviewed message are preserved. Submission waits for confirmed/finalized status and reports expiry/failure/timeout honestly. The owner pays co-sign fees.

These are integrated code paths, not device-tested claims. They require the SDK program and configured mint to exist on devnet, a funded fee payer and an existing registered guardian relationship (except a reviewed create-vault co-sign). The program and the default mint were confirmed on devnet over RPC on 2026-11-28.

## APK and build checks

The manual-only [.github/workflows/guardian-apk.yml](../../.github/workflows/guardian-apk.yml) uses Ubuntu, Node 22, Temurin 17, `npm ci`, typecheck/tests/export, Expo Android prebuild and:

```bash
cd android
./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a
```

It uploads `app-release.apk` as **latch-guardian-apk**. Run that workflow manually after the owner makes the changes available in the repository. The generated template debug keystore signs this hackathon release; no keystore or signing secret is included in tracked source. This is not production signing. `node_modules/`, `android/`, `.expo/` and `dist/` are ignored.

Verified locally on 2026-11-28, with no network during integration:

| Command | Result |
| --- | --- |
| `npm ci --offline --cache=/tmp/latch-guardian-ci-cache` | Exit 0; clean reinstall, 1,215 packages, 0 reported vulnerabilities. |
| `./node_modules/.bin/tsc --noEmit` | Exit 0. Covers app/router, source and imported SDK source. |
| `./node_modules/.bin/vitest run` | Exit 0; 5 domain suites, 21 tests. |
| `./node_modules/.bin/eslint app src metro.config.js polyfill.js vitest.config.ts` | Exit 0; no errors or warnings. |
| `EXPO_OFFLINE=1 CI=1 ./node_modules/.bin/expo export --platform android` | Exit 0; Android Hermes bundle exported to `dist`. |
| `EXPO_OFFLINE=1 CI=1 ./node_modules/.bin/expo prebuild --platform android --no-install` | Exit 0; generated ignored `android/`, correct package/scheme, native module configuration and template release signing. No dependency changes. |
| `npm ls @solana/web3.js @anchor-lang/core --all` | Exit 0; single deduplicated versions 1.99.0 and 1.2.2. |
| `npm exec --offline --cache=/tmp/latch-guardian-ci-cache --yes --package=expo-doctor -- expo-doctor` | Unavailable: `ENOTCACHED` for expo-doctor. No network fetch was made. |

Observed non-blocking warnings: optional bigint native bindings fall back to JavaScript in Node tests; Metro falls back to file resolution for `rpc-websockets` and `@noble/hashes/crypto.js`; Expo recommends React Native 0.88.1 while the official template specifies 0.88.0. Template versions were preserved.

**CI:** the [Latch Guardian APK run](https://github.com/eudehh/latch/actions/runs/46204273755) on commit `731778c` passed typecheck, tests, export, prebuild and Gradle release assembly, and uploaded the APK (2026-11-28).

**Not verified:** installation on an Android device, MWA wallet interaction, Android back/deep-link behaviour on hardware, or any live chain transaction. No Android SDK, Java or Gradle was installed locally.
