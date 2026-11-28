# ADR 002: Isolated Expo package and MWA signer integration

Status: accepted, 2026-11-28. This completes the template and transport integration left pending in ADR 001. The decision is recorded in this change's working tree; the repository prohibits agent commits.

## Context

Root production installs use pnpm's frozen lockfile. Adding the mobile dependency graph to that workspace would affect unrelated deploys. The official source supplied by the lead is `solana-mobile/templates`, commit `fd9c8e58d1fc608ae2ab0346ebfdeb5874a5b9d3`, `mobile/expo-web3js-minimal`, retrieved as a tarball. Its package and provider example were opened locally. Its installed wallet hook, `useMobileWallet` (`node_modules/@wallet-ui/react-native-web3js/dist/index.native.mjs:288`), opens native MWA sessions and authorizes before `signTransactions`. These installed files were read, rather than assuming the API.

The SDK's `Veto.send` (`../../../../sdk/src/client.ts:46`) already builds a fresh transaction, signs, submits through its connection and waits for confirmation. `TransactionSigner` (`../../../../sdk/src/signer.ts:8`) is the existing transport boundary. SDK imports use NodeNext `.js` specifiers while the checkout contains TypeScript source.

## Decision

Exclude only this app from pnpm and use its own npm lockfile. Keep the supplied template versions. Metro's resolver (`../../metro.config.js:13`) maps the SDK entry and relative specifiers to source, and resolves SDK bare imports through the app's installed dependencies. TypeScript and Vitest mirror that package boundary. No SDK symlink, root install or SDK dist build is required.

Keep Expo Router and the official `MobileWalletProvider` (`../../app/_layout.tsx:13`) on `solana:devnet`. Supply the SDK with `useGuardianWallet` (`../../src/wallet/useGuardianWallet.ts:8`), which delegates signing to the real installed hook. `acceptWalletSignature` (`../../src/domain/signing.ts:3`) checks the exact reviewed message, guardian signature and preservation of existing signatures. SDK writes keep their existing send-and-confirm behavior. Owner co-sign uses `sendHandoff` (`../../src/data/cosign.ts:9`), with explicit blockhash checks and confirmation polling because it must preserve the owner's already signed message.

Keep the template's native crypto installation and set the shared Buffer global before router imports. Android export demonstrated that Anchor's browser bundle retains an `fs` import for `NodeWallet.local`; the scoped shim (`../../src/shims/nodeFilesystem.js:1`) rejects that unsupported path. It does not implement filesystem wallets.

## Alternatives rejected

- Entering the pnpm workspace or adding an npm file dependency on SDK build output: changes the root dependency boundary or requires absent generated SDK files on clean checkouts.
- Guessing an older Expo dependency combination: loses the official template's tested version baseline.
- Replacing SDK transport with a wallet-created private key or web wrapper: violates native MWA signing requirements.
- Calling wallet `signAndSendTransactions` and immediately reporting success: the app must observe confirmation before success, and its existing SDK path already does so.
- Rebuilding owner co-sign transactions with a fresh blockhash: invalidates the owner's signature.

## Consequences

The root manifest/lockfile stay unchanged. The app bundles independently and cleanly reinstalls from its own lockfile. Unused template dependency declarations remain to avoid changing the lead-supplied dependency resolution offline. The default wallet authorization cache contains account metadata and an authorization token, never a wallet private key; demo PINs remain public constants.

The manual workflow produces an arm64 Android release APK with generated template debug signing. Local checks cover typecheck, domain behavior, Android bundle generation and native prebuild. Gradle assembly, device wallet interaction, deep-link/back behavior on hardware and live devnet writes remain unverified; no device testing is required for this task. Duress still needs visible wallet authorization/signing and must never be represented as a silent guarantee.
