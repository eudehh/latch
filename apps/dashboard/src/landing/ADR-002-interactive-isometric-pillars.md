# ADR 002: Interactive isometric pillar figures

Status: accepted for this working-tree change, 2026-11-28. Left uncommitted at the owner's request.

## Context

The landing pillars need operable technical figures that explain program behavior without presenting sample interactions as connected accounts or transactions. The requested method is defined in `apps/web/.preview-tmp/ISO-FIGURE-SKILL.md`.

## Decision

Use the method's projection equations with TypeScript tuple types (`iso.ts:4`), three opaque faces per box (`IsoBox.tsx:4`), and computed bounds with twelve percent margins (`iso.ts:25`). Place text, controls and marks in face-local coordinates. Use React state and CSS classes for presses (`IsoPress.tsx:17`), keeping both keyboard and pointer activation on the same handler. Each plate labels its output with the existing SampleBadge (`IsoPlate.tsx:28`). The interactive SVG uses `role="group"` so its button descendants remain discoverable; `role="img"` would flatten their semantics.

Use the landing's light theme only. Keep transitions in CSS, disable press movement under reduced motion, and retain the wallet's selected position without animating it. The wallet cards slide upward along their FRONT plane's vertical axis. Their framing includes both resting and fully raised box corners. The fourteen-unit movement envelope in `wallets.ts` matches `--iso-card-slide` in the landing tokens; these must remain in sync because inline CSS custom properties are prohibited.

The box table uses `(x, y, z, width, depth, height)`:

| Figure | Part | Box |
| --- | --- | --- |
| Vault | Base | (8, 4, 0, 196, 126, 8) |
| Vault | Body | (16, 12, 8, 180, 110, 106) |
| Vault | Three route keys | (24/82/140, 82, 114, 50, 28, 8) |
| Guardian | Base | (0, 0, 0, 196, 116, 10) |
| Guardian | Phone | (28, 16, 10, 140, 22, 164) |
| Guardian | Two keys | (22/104, 72, 10, 70, 32, 9) |
| Wallets | Body | (0, 20, 0, 208, 102, 32) |
| Wallets | Open flap | (0, 0, 0, 208, 20, 66) |
| Wallets | Phantom card | (3, 26, 18, 62, 3, 106) |
| Wallets | Solflare card | (73, 34, 18, 62, 3, 118) |
| Wallets | Backpack card | (143, 42, 18, 62, 3, 106) |

The vault's rejected instant path reflects `SpendingWindow::spend_within` (`programs/veto/src/state/policy.rs:85`). Guardian approval does not execute a request or bypass its timelock (`programs/veto/src/state/withdrawal_request.rs:55`). Freezing invalidates pending requests (`programs/veto/src/state/vault.rs:93`); approval therefore stays disabled after freezing. No figure calls the SDK or claims a live connection.

## Alternatives rejected

- Static illustrations: cannot demonstrate the requested policy outcomes.
- Hand-skewed polygons: diverge from the shared projection method and distort face details.
- A 3D engine or new dependency: unnecessary for three-face line drawings.
- Inline CSS transforms: violate the task's CSS Modules constraint.
- Real transactions: inappropriate for a labelled landing demonstration.

## Consequences

The figures share a small projection and interaction layer. Geometry, framing and program explanations are independently testable. Official wallet marks are the explicit owner-requested exception to the method's prohibition on trademarks; the compatibility caption avoids any partnership claim. This implementation adapts the method to React components rather than a standalone HTML file and does not add a dark theme.
