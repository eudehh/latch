# Integrator handoff

No shared files were edited. Apply this to `apps/web/src/router.tsx` to mount the
page at `/`; it includes its own header and footer. Keep `PublicLayout` for the
existing fallback route.

```diff
-import { HomePlaceholder } from "@/pages/HomePlaceholder";
+import { LandingPage } from "@/pages/landing/LandingPage";
@@
-  { element: <PublicLayout />, children: [{ path: "/", element: <HomePlaceholder /> }] },
+  { path: "/", element: <LandingPage /> },
```

No changes are needed in `app-routes.tsx`, `ui/index.ts`, `styles/tokens.css` or
any `package.json`.

Preview: <http://localhost:5179/.preview-tmp/landing.html>. The existing Vite server
can serve the new preview entry. If starting a server yourself, use
`pnpm --filter @veto/web exec vite --port 5179`.

Created files: `LandingPage`, `PageHeader`, `Hero`, `AttackCard`, `AttackComparison`,
`TimelineCard`, `GuardianSection`, `GuardianPhone`, `GuardianScreen`,
`PermissionMatrix`, `Proof`, `FinalCta`, `PageFooter`, `LandingSection` and
`LandingLink`, each with its own CSS Module; the local token module;
`guardian-tabs.ts`; `sample-data.ts`; `LandingPage.test.tsx`; `DESIGN.md`;
`PERMISSIONS.md`; this handoff; and the ADR. Preview files are
`apps/web/.preview-tmp/landing.html` and `landing.tsx`.

The repository marks devnet deployment pending. The page therefore uses “Built
for Solana devnet” and a non-link address placeholder instead of claiming a live
deployment. No Veto GitHub or demo-video URL was found in repository content;
those proof chips are disabled and explicitly say “soon”. The Seeker progress
line comes from the approved brief and was not independently verified.

Verification includes the full web check and a separate Vite build targeting
`.preview-tmp/landing.html`, because the default build does not include the
unmounted landing page. Browser appearance, actual scroll timing and assistive
technology remain unverified: sandbox server binding fails with `EPERM` and
Chrome launch fails. No devnet RPC or on-chain writes were performed.
