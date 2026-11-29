# Latch — working guide for coding agents

> Latch was code-named **Veto**. Packages (`@veto/*`), the Anchor program (`programs/veto`), env vars (`VETO_*`) and storage keys keep that name on purpose; everything users see says Latch.

> Identical in content to [`AGENTS.md`](AGENTS.md). Keep both in sync.

Read [`PRODUCT.md`](PRODUCT.md) before touching the web app: brand, voice, visual direction and what must never be faked live there.

## Commands

```bash
pnpm install
pnpm --filter @veto/dashboard dev    # deployed Next.js app, http://localhost:3000
pnpm --filter @veto/dashboard check  # typecheck + lint + tests + build — must pass before you report done
pnpm --filter @veto/web check        # earlier Vite app
make test                          # program tests (needs Rust, Solana CLI, Anchor 1.2)
```

## Non-negotiable rules

1. **Never commit, push, tag or deploy.** Leave changes in the working tree. Commits are made by the owner, with no co-author or tool signature.
2. **English only** in code, comments, UI strings, docs and commit messages.
3. **Comments only for non-obvious decisions or constraints.** No narration ("// set state", "// render list"), no JSDoc restating a name, no commented-out code.
4. **Stay inside the files you own** (see your task). Shared files — `router.tsx`, `app-routes.tsx`, `shell/nav.ts`, `ui/index.ts`, `queries/hooks.ts`, `queries/use-transaction.ts`, `styles/tokens.css`, any `package.json` — are edited only by the integrator. If you need a change there, list it in your final report instead.
5. **Never fake chain data.** UI state comes from the program via the SDK. Anything that is sample data is visibly labelled with `SampleBadge`.

## Web app conventions (`apps/web`, the earlier Vite app)

The deployed app is `apps/dashboard` (Next.js, https://latch-lilac.vercel.app); see [its notes](apps/dashboard/AGENTS.md). `apps/guardian-mobile` uses npm and is excluded from the pnpm workspace; see [its README](apps/guardian-mobile/README.md).

- **Componentization:** one component per file, PascalCase file name, named export. Pages live in `src/pages/<area>/` with their subcomponents next to them. Extract a component once JSX passes ~80 lines or a piece repeats.
- **Styling:** one `.module.css` per component. Colors, spacing, radii, shadows and type come from the CSS custom properties in `src/styles/tokens.css` — never literal values. No Tailwind, no inline styles, no global CSS, no gradients beyond what `tokens.css` already defines.
- **Reuse the design system** in `src/ui` (`Button`, `Dialog`, `Field`, `Surface`, `StatusPill`, `EmptyState`, `ErrorState`, `Skeleton`, `WalletIdentity`, …) before writing a new primitive.
- **Data:** reads go through TanStack Query hooks (`src/queries/hooks.ts`). Every on-chain write goes through `useTransaction()` with an SDK call — never build a `Connection` or call RPC from a component.
- **Domain logic** (formatting, permissions, state derivation) is pure functions in `src/domain/`, with a colocated `*.test.ts`. Components stay thin.
- **Types:** reuse `src/contracts/models.ts` and the SDK types. No `any`, no non-null `!` to silence the compiler.
- **Amounts** are `bigint` base units end to end; format only at the edge with `src/domain/amount.ts`.
- **Every state is designed:** loading (`Skeleton`), empty (`EmptyState`), error (`ErrorState`), disabled-with-reason (say who can act and why not).
- **Accessibility:** real buttons and labels, visible focus, status never conveyed by color alone.
- **Tests:** Vitest + Testing Library, colocated (`Foo.tsx` → `Foo.test.tsx`). Test behavior, not markup.

## Program conventions (`programs/veto`)

- Every security rule is enforced on-chain; the UI and SDK are never the defense.
- New instructions get LiteSVM tests that act out the attack they prevent.
- Build for SBPF v0 (`make build`); Anchor 1.2 defaults to v3, which devnet does not support.
