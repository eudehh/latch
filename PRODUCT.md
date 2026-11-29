# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Deployed frontend (`apps/dashboard`): Next.js 16 + React 19 + TypeScript, Tailwind CSS with Radix and shadcn primitives, TanStack Query, Solana wallet-adapter, Vitest + Testing Library; live at https://latch-lilac.vercel.app. Native guardian (`apps/guardian-mobile`): Expo with Mobile Wallet Adapter. Earlier frontend (`apps/web`): Vite + React 19 + TypeScript SPA, React Router, TanStack Query, Solana wallet-adapter (Wallet Standard), CSS Modules + CSS custom-property tokens, Vitest + Testing Library. Chosen by the user (2026-11-27). All consume `@veto/sdk` (web3.js v1) from the monorepo. Backend pieces already exist: Anchor program (`programs/veto`), SDK (`sdk/`), Watchtower service (`services/watchtower`).

## Users

Self-custody Solana users who keep meaningful value in their own wallets (Phantom, Solflare, Backpack, Seed Vault) and fear wallet drainers and stolen seed phrases. Two roles per vault:
- **Owner**: the everyday wallet. Withdraws instantly only to trusted destinations within a limit; everything else waits through a timelock.
- **Guardian**: a second device/key. Approves (strict mode), cancels, freezes, unfreezes, and rescues to a pre-registered safe address. One guardian can protect vaults owned by several wallets.

## Product Purpose

Latch is a security control center for self-custody, not a wallet, trading platform, or DeFi dashboard. Users protect assets by depositing them into programmable vaults, configure withdrawal policies, manage several wallets, monitor suspicious activity, freeze vaults, and run restricted emergency recovery. Success: an attacker holding the owner's seed phrase cannot move vault funds anywhere the user did not allow, and the user understands their protection state at a glance.

## Positioning

Protection enforced on-chain by the Latch program (`veto` in code): destination whitelist, cumulative limit, timelock, guardian approval, freeze and rescue-to-safe-address, which an owner signature alone cannot bypass. It is wallet-agnostic (users keep their wallet) and creates an intervention window instead of racing the attacker. A restricted Watchtower can auto-freeze but can never move funds.

## Operating Context

- Users connect an existing wallet; the guardian often uses a second device.
- Key moments: creating a vault (owner + guardian co-sign), depositing, reviewing a pending withdrawal, an emergency (freeze → rescue).
- Network: Solana devnet, program `CCGR17jqvyJUnk8TnwVVFuZoY8FToc1LpMZ84B3kZfG1`, with the Watchtower hosted. The active cluster must always be visible.

## Capabilities and Constraints

Real (backed by program/SDK): vault config, status, policy, trusted list; vaults by owner and by guardian; vault token balance; withdrawal requests (pending / approved / stale); per-vault activity from on-chain events; all program actions via the SDK; Watchtower service health (`/healthz`, `/metrics`) and per-vault opt-in (`vault.watchtower`).

Not available, must not be faked:
- **No USD values.** The protocol has no price data. Show exact token amounts (user decision 2026-11-27); a typed PriceSource port may come later.
- **No Watchtower alert-history API.** Alerts go to logs/webhook only. Any alert feed is a typed adapter with clearly labelled sample data.
- Wallet names are known only for the connected wallet; other addresses get user-set local labels.

Rules the UI must keep:
- Connecting a wallet never implies protection. Only assets deposited in a vault are protected.
- Distinguish: connected wallet · SDK/RPC status · configured vault · deposited assets · vault status · Watchtower monitoring · owner/guardian permissions.
- Unaudited. Never imply production readiness or an audit.
- MVP: one supported SPL mint, classic SPL Token program only.

## Brand Commitments

- Name: **Latch** (renamed from the code name VETO on 2026-11-28; code identifiers keep `veto`). Original logo reference: organic contour mark (`~/Downloads/Veto Flow Logo and Organic Contours.png`), user choice 2026-11-27.
- Voice: "Calm by design." "Your assets. Your rules. Your control." "Move only when you allow it." Tranquil, precise, confident. Never alarmist, never hype.
- Binding visual references from the user: VETO homepage and dashboard mockups (`~/Downloads/VETO Self-Custody Wallet Homepage.png`, `~/Downloads/VETO Pastel Crypto Security Dashboard.png`). Pinned brief: pearlescent atmospheric light theme, liquid-glass panels, palette Pearl #F2E8E6 · Lavender #DDD4EC · Peach #F5DCC9 · Mist #C3B8CB · Frost #FAF8F6 · Carbon #24221F; functional Protected #568B73 · Pending #C39A50 · Emergency #BA565C (state only); Geist; black pill primary buttons. Light mode only. Avoid neon, dark mode, heavy gradients, excess shields, decorative charts, card-grid SaaS templates.

## Evidence on Hand

No customers, testimonials, audits, TVL, or usage numbers exist; none may be invented. Measured: Watchtower detection-to-freeze ~0.5 s on a local validator; on devnet (2026-11-28, 10 freezes) p50 966 ms, maximum 1,051 ms. Not a mainnet guarantee.

## Product Principles

1. Truth over reassurance: show exactly what is protected, by what, and what is not.
2. Calm under pressure: emergencies are fast and legible, never frantic.
3. Permissions are visible: every action shows who can take it and why it is disabled.
4. The chain is the source of truth: UI state derives from on-chain data; mocks are labelled.

## Accessibility & Inclusion

WCAG 2.2 AA: text contrast ≥4.5:1 on every glass surface regardless of background, full keyboard operation, visible focus, `prefers-reduced-motion` and `prefers-reduced-transparency` respected, status never conveyed by color alone.
