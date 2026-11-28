# Local design tokens

All new tokens are scoped by `.theme` in
[`casa-tokens.module.css`](casa-tokens.module.css:1), applied by `HomeCasaPage`
(`apps/web/src/pages/home-casa/HomeCasaPage.tsx:17`). No shared token file changes
are required. Sizes use rem unless stated otherwise; 1rem is 16px at the default
browser setting.

| Name | Value |
| --- | --- |
| `--casa-white` | `#fff` |
| `--casa-ink` | `#15151c` |
| `--casa-muted` | `#60607c` |
| `--casa-warm` | `#f6f5f3` |
| `--casa-gray` | `#f1f1f4` |
| `--casa-button-soft` | `#e9e7e4` |
| `--casa-dark` | `#0c0c11` |
| `--casa-dark-card` | `#18181f` |
| `--casa-violet` | `#6d20da` |
| `--casa-violet-light` | `#ac7eec` |
| `--casa-inverse-body` | `rgb(255 255 255 / 0.8)` |
| `--casa-inverse-muted` | `rgb(255 255 255 / 0.64)` |
| `--casa-inverse-faint` | `rgb(255 255 255 / 0.48)` |
| `--casa-line` | `rgb(21 21 28 / 0.12)` |
| `--casa-serif` | `"Century Schoolbook", "TeX Gyre Schola", Georgia, serif` |
| `--casa-display` | `clamp(2.75rem, 6.67vw, 6rem)` |
| `--casa-heading` | `clamp(2rem, 3.1vw, 2.75rem)` |
| `--casa-card-title` | `1.875rem` |
| `--casa-accordion-title` | `clamp(1.25rem, 2vw, 1.75rem)` |
| `--casa-nav-size` | `0.875rem` |
| `--casa-weight-semibold` | `600` |
| `--casa-weight-bold` | `700` |
| `--casa-display-leading` | `0.9167` |
| `--casa-heading-leading` | `1.091` |
| `--casa-card-leading` | `1.05` |
| `--casa-body-leading` | `1.6` |
| `--casa-lede-leading` | `1.667` |
| `--casa-ui-leading` | `1.25` |
| `--casa-code-leading` | `1.8` |
| `--casa-mono` | `ui-monospace, SFMono-Regular, Consolas, monospace` |
| `--casa-display-tracking` | `-0.024em` |
| `--casa-eyebrow-tracking` | `0.35px` |
| `--casa-radius-hero` | `2rem` |
| `--casa-radius-card` | `1rem` |
| `--casa-radius-chip` | `0.75rem` |
| `--casa-radius-phone` | `3rem` |
| `--casa-pill` | `999px` |
| `--casa-max` | `90rem` |
| `--casa-gutter` | `clamp(1.5rem, 8.33vw, 7.5rem)` |
| `--casa-inset` | `clamp(0.75rem, 1.67vw, 1.5rem)` |
| `--casa-section-space` | `clamp(4rem, 7.2vw, 6.5rem)` |
| `--casa-hero-height` | `53.75rem` |
| `--casa-step-height` | `32.5rem` |
| `--casa-shadow-nav` | `0 12px 48px -16px rgb(0 0 0 / 0.08), 0 4px 120px rgb(47 44 54 / 0.07)` |
| `--casa-shadow-card` | `0 24px 80px -24px rgb(0 0 0 / 0.12)` |
| `--casa-focus` | `0 0 0 3px var(--casa-white), 0 0 0 5px var(--casa-violet)` |
| `--casa-phone-width` | `21.5rem` |
| `--casa-phone-height` | `42rem` |
| `--casa-phone-bezel` | `0.625rem` |
| `--casa-phone-fade` | `linear-gradient(to bottom, #000 78%, transparent 100%)` |
| `--casa-grid-fade` | `linear-gradient(to right, transparent, #000 50%)` |

The local page also aliases `--carbon` to `var(--casa-ink)` for the shared logo
(`apps/web/src/pages/home-casa/HomeCasaPage.module.css:10`).

Existing tokens reused: Geist via `--font-sans`; regular/medium weights via
`--weight-regular` / `--weight-medium`; sizes `--text-2xs`, `--text-xs`,
`--text-sm`, `--text-md`, `--text-lg`, `--text-xl`; tracking
`--tracking-ui` / `--tracking-title`; leading `--leading-snug`; spacing
`--space-1` through `--space-16` from the existing scale; `--dur-fast` for hover
transitions. See `apps/web/src/styles/tokens.css` for their definitions.

The phone and grid gradients are alpha masks, not surface backgrounds. The
page's SVG line hatching and dotted textures are original decorative artwork;
all interface previews use the existing SampleBadge.
