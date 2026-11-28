# ADR 001: Native guardian transport and UI boundary

Status: accepted for the local implementation; official-template integration is pending network approval.

## Context

The mobile deliverable must be an Android native application with Mobile Wallet Adapter signing. A web wrapper cannot satisfy the requested track. The existing SDK already separates instruction construction from signing and transport: `Veto.send` in `sdk/src/client.ts:46` signs through the supplied transaction signers. `VetoInstructions.rescue` in `sdk/src/instructions.ts:216` builds the restricted rescue instruction. These symbols were read during implementation. Current official template APIs are unverified until the template can be retrieved.

## Decision

Keep native components and screens inside this app. Use the SDK in a data adapter rather than importing the web guardian's browser components or local burner key. `executeGuardianAction` (`src/data/actions.ts:7`) re-reads the vault and request at the action boundary and composes SDK instructions. `freezeGuardedVaults` (`src/data/actions.ts:28`) processes batches sequentially and reports partial confirmation on failure. Wallet signing will be integrated through the official template's MWA provider after its API is observed.

The owner handoff remains a short-lived partially signed transaction. `inspectHandoff` (`src/domain/cosign.ts:51`) verifies the owner signature and rebuilds the allowed instruction through the SDK before allowing review. It rejects arbitrary extra instructions, durable nonces, and unsupported operations. Blockhash validity and wallet signing must also be checked at runtime during the pending integration.

## Alternatives rejected

- A PWA or embedded web app: incompatible with the requested native mobile track.
- Copying the web burner key: does not demonstrate MWA signing with the connected guardian wallet.
- Mutating chain-derived statuses to simulate a discreet duress success: conflicts with the repository's chain-truth rule.
- Assuming MWA can sign silently: external wallet authorization is outside this app's control.

## Consequences

The UI and SDK boundaries can be developed offline, but the app cannot be declared complete until the official scaffold, provider, native dependencies, local PIN storage, controller, and Android checks are integrated. Duress can avoid an in-app alarm, but wallet interaction may still reveal the freeze attempt and a failed signature cannot be called a successful freeze. No ADR or source is committed by the agent, in accordance with the repository rules.
