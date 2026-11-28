# ADR 003: Landing illustration presentation

Status: accepted, 2026-11-28. Left uncommitted at the owner's request.

## Context

The attack comparison explains two outcomes on a shared clock. The owner requested continuous playback, quieter colors and smaller section headings. The isometric figures illustrate interactions without account data.

## Decision

Keep one clock for both attack cards, with a 2.5-second final hold before wrapping (`sample-data.ts:11`, `AttackComparison.tsx:41`). Reduced motion renders the final state without a timer (`AttackComparison.tsx:22`). The ordered lists remain accessible, and playback has no live announcements (`TimelineCard.tsx:54`, `AttackComparison.tsx:49`).

Use the landing heading token for section headings, including the closing CTA, with balanced wrapping (`landing-tokens.module.css:22`, `SectionHeading.module.css:2`). Use the shared dark hairline token for proof borders (`landing-tokens.module.css:11`, `landing-tokens.module.css:157`).

Remove sample labels from the isometric figures (`IsoPlate.tsx:19`). This supersedes ADR 002's decision to badge every plate. Retain the badges where the attack cards present illustrative balances (`TimelineCard.tsx:47`).

## Alternatives rejected

- Independent clocks or CSS animation delays: risk separating the displayed balance from the active step.
- Replay and hover/focus pause controls: conflict with the requested continuous illustration.
- Forced heading breaks: constrain wrapping at narrow widths.
- Removing all sample badges: would leave the illustrative balances unlabeled.

## Consequences

Timing and motion preferences remain testable with fake timers. Proof text colors are unchanged. Browser screenshots and wrapping at the requested widths remain unverified because localhost is unreachable and Chrome cannot launch in this sandbox; native font measurements are only an approximation.
