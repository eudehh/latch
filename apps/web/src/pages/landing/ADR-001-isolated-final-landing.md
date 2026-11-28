# ADR 001: An isolated landing with a shared frame contract

Date: 2026-11-28
Status: Accepted; left in the working tree for the owner to commit.

## Context

The final public page combines the Casa hero and bentos, the existing public
page's continuous rails, and the Turnkey guardian demonstration. Routing and
application-wide styles are outside this task's ownership. The product requires
honest deployment and permission claims.

## Decision

`LandingPage` owns its header, main content and footer
([LandingPage.tsx:12](LandingPage.tsx:12)). It applies one local token scope and
does not require wallet providers or `PublicLayout`.

The inset hero sits above the rails. One absolute overlay draws the rails across
the sections ([LandingPage.module.css:4](LandingPage.module.css:4)); the footer
extends them with borders using the identical width contract. Sections draw
viewport-wide horizontal separators and aligned square markers
([LandingSection.module.css:1](LandingSection.module.css:1)). This preserves the
existing frame approach without editing its shared shell. The preview uses its
own wildcard router ([../../../.preview-tmp/landing.tsx:8](../../../.preview-tmp/landing.tsx:8)).

Guardian tabs retain the reference's roving focus, automatic activation, selected
white card, decorative grid, layered phone shadows and full-width white fade
([GuardianSection.tsx:12](GuardianSection.tsx:12)). No sample screen action sends
a transaction. Every illustration carries `SampleBadge`.

The public proof says “Built for Solana devnet” and shows a non-link deployment
placeholder ([Proof.tsx:11](Proof.tsx:11)). The repository explicitly marks program,
mint and demo deployment pending ([../../../../../README.md:21](../../../../../README.md:21)).
No deployed-program claim can be established from a program ID alone.

The matrix states the delayed owner withdrawal path and unilateral tightening,
instead of copying the wireframe's inaccurate denial cells
([PermissionMatrix.tsx:4](PermissionMatrix.tsx:4)). See [PERMISSIONS.md](PERMISSIONS.md)
for every cell's program constraints and corresponding SDK builders.

## Alternatives rejected

- Mounting inside `PublicLayout`: duplicates the owned header and footer and mixes
  the previous visual palette into the page.
- Editing global tokens or routing: outside task ownership and would affect other
  ongoing application work.
- Independent rail borders on every section: creates more opportunities for breaks
  or misalignment. The footer only extends the common frame at its boundary.
- Copying the wireframe's permissions or “Live” claim verbatim: contradicts the
  opened program and repository deployment evidence.
- Importing scratch reference modules at runtime: makes production depend on
  untracked preview files. The guardian treatment is ported into the owned folder;
  the existing engraving component is reused directly.

## Consequences

The integrator needs only the router change in [INTEGRATION.md](INTEGRATION.md).
No application dependency or shared token change is required. The standalone
preview must also be built explicitly: the default application build cannot
include an intentionally unmounted route. Browser appearance remains unverified
because local server binding fails with `EPERM` and Chrome cannot launch.
