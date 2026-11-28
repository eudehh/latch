# ADR 001: A continuous frame for the public landing page

Date: 2026-11-28
Status: Accepted; left in the working tree for the owner to commit.

## Context

The landing brief requires two continuous rails across the header, all content
sections, and the footer, with viewport-wide horizontal separators. The page
must reuse the existing light theme and leave router integration to its owner.

## Decision

`PublicLayout` owns one absolute, non-interactive frame spanning its full height
(`apps/web/src/shell/PublicLayout.module.css:13`). Its inherited `--public-width`
and `--public-inset` properties derive from existing tokens
(`apps/web/src/shell/PublicLayout.module.css:1`).

`LandingSection` provides full-width bands, aligned inner content, and intersection
markers (`apps/web/src/pages/home/LandingSection.tsx:14`). Landing components
remain presentational. The SDK snippet is displayed text, and example vault
states use `SampleBadge`; the page does not request or fabricate chain data.

## Alternatives rejected

- Separate borders on each section: easier to accidentally misalign or interrupt
  the rails when header, footer, or content padding changes.
- A fixed overlay: would frame the viewport rather than the complete document.
- Changes to shared tokens or routing: outside the landing task's ownership.

## Consequences

The public shell and landing sections must keep the inherited width contract.
Other public routes inherit the same rails. The integrator must import `HomePage`
and replace `HomePlaceholder` in the home route. Desktop/mobile browser inspection
is unverified because the sandbox blocks server binding and Chrome launch.
