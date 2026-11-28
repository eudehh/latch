# Landing design system

The page-scoped source is [landing-tokens.module.css](landing-tokens.module.css:1).
Apply its `theme` class once at the page boundary. Shared application tokens and
components remain untouched.

| Role | Token | Value |
| --- | --- | --- |
| Page / ink / muted | `--l-white`, `--l-ink`, `--l-muted` | `#FFFFFF`, `#15151C`, `#60607C` |
| Bento / hero | `--l-panel`, `--l-hero` | `#F6F5F3`, `#EEECE8` |
| Primary / hover | `--l-violet`, `--l-violet-hover` | `#6D20DA`, `#5818B5` |
| Proof / code / inverse copy | `--l-dark`, `--l-code`, `--l-inverse-muted` | `#0C0C11`, `#18181F`, `#B9B9C8` |
| Hairline / grid | `--l-line`, `--l-grid-line` | `#DEDDDA`, `#EDEDED` |
| Display font | `--l-serif` | Century Schoolbook, TeX Gyre Schola, Georgia, serif |
| UI / code font | inherited `--font-sans`, `--l-mono` | Geist / system monospace |
| Hero / section type | `--l-display`, `--l-heading` | `clamp(2.65rem, 6.4vw, 6rem)` / `clamp(2rem, 3.7vw, 3.5rem)` |
| Card title | inherited `--text-xl`, `--l-semibold` | 24px / 600 |
| Pill / bento / mini UI / hero radius | `--l-pill`, `--l-card`, `--l-widget`, `--l-hero-radius` | 999px / 16px / 12px / 32px |
| Frame / inset / section space | `--l-frame-max`, `--l-inset`, `--l-section` | 1200px / 20–64px / 64–104px |
| Navigation shadow | `--l-soft-shadow` | `0 12px 48px -16px rgb(0 0 0 / 8%)` |
| Floating card shadow | `--l-float-shadow` | `0 4px 120px 9px rgb(47 44 54 / 7%)` |
| Active tab shadow | `--l-tab-shadow` | `0 14px 64px rgb(0 0 0 / 9%)` |
| Motion | `--l-motion`, `--l-attack-cycle`, `--l-step-duration`, `--l-step-beat` | 300ms / 14s / 600ms / 450ms |

Use the existing 4px spacing scale. Component dimensions describe the reference
geometry; colors, radii, fonts and surface treatments use named tokens. Phone
metal, bezel, camera, layered shadows, grid mask and white fade are isolated
reference treatments; they are not decorative backgrounds for other sections.

One short serif headline per section. Visuals carry the explanation. Violet is
reserved for primary links, the final hero word and active icons. Body copy is
ink or muted; dark surfaces use white or inverse muted. Status always includes
words and a check, cross or lock. The 24px inactive guardian tab titles preserve
the reference's .51 opacity and meet the AA large-text threshold; smaller body
copy appears only on the opaque active card.

The inset hero precedes the rails. Full-width hairlines and square intersections
align to the same frame below it. Bentos and guardian content stack on mobile;
the permission table scrolls inside its own keyboard-focusable region.

All mock amounts and states carry `SampleBadge`. Amounts stay in bigint base
units until formatted by the existing amount helper. Phone controls are sample
illustrations, not transaction controls. Reduced motion shows complete static
states; the looping attack also has a pause control. Reduced transparency removes
fades, shadows and inactive-card opacity. Visible focus and a skip link are required.

Browser layout, composited contrast and assistive-technology behavior remain
unverified in this sandbox; the local server cannot bind and Chrome cannot launch.
