# ADR 001: Isolate the second public landing page

Date: 2026-11-28
Status: Accepted; left in the working tree for the owner to commit.

## Context

The new visual direction needs an independent public header, footer, serif
headings, violet actions, and warm panels. Existing public routes are wrapped in
`PublicLayout` (`apps/web/src/router.tsx:18`). The task prohibits changes to that
shell, the original landing, shared tokens, and routing.

## Decision

`HomeCasaPage` owns its entire public layout
(`apps/web/src/pages/home-casa/HomeCasaPage.tsx:15`). Mount it as a sibling `/v2`
route outside `PublicLayout`. Its CSS Module theme class scopes all new design
tokens to this page (`apps/web/src/pages/home-casa/casa-tokens.module.css:1`).
Keep shared `Logo`, `Icon`, `ContourGlyph`, and `SampleBadge`; adapt the original
landing's copy and section order to local components. Original SVG engravings
reuse `ContourGlyph` (`apps/web/src/ui/ContourGlyph.tsx:13`), without importing
reference-site assets or copying the original landing's rail layout.

`GuardianSection` holds one active feature and uses native button interaction
(`apps/web/src/pages/home-casa/GuardianSection.tsx:9`). No automatic advance is
needed. The phone is a labelled illustration, with no wallet connections or
transaction controls. Its feature content has one source
(`apps/web/src/pages/home-casa/guardian-features.ts:3`).

The SDK implements guardian freeze and rescue (`sdk/src/client.ts:143`,
`sdk/src/client.ts:167`). No native Seeker app or Duress PIN implementation was
found in the repository. The page explicitly describes the native app as an
unshipped concept and Duress PIN as planned, not implemented. Native functionality
outside this repository remains unverified.

## Alternatives rejected

- Changing the shared public shell or token file: violates ownership and changes
  the established landing and other public routes.
- Reusing styled original landing sections unchanged: carries over the rails,
  typography, and palette that this task explicitly replaces.
- Promoting the new theme to the shared design system now: premature; extraction
  is a later step after this variant has been reviewed.
- Simulating actionable phone transactions: would obscure the distinction between
  sample interfaces and actual on-chain protection.

## Consequences

The integrator needs to add one route. Page-local components intentionally retain
some copy duplication until the later design-system work. The existing global
reset, Geist font, and spacing scale remain dependencies. Mask gradients are used
only for the requested phone and grid fades. Browser layout and real-device
native behavior remain unverified; sandboxed Chrome launch failed.
