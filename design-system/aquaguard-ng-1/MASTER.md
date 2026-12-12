# AquaGuard NG-1 — Design System (Master)

Source: UI/UX Pro Max skill database (closest product matches used because no
Python runtime was available to run `search.py --design-system` on this
machine — palette taken directly from the skill's `colors.csv` rows
"Smart Home/IoT Dashboard" and "Healthcare App", adapted to the app's
existing teal tokens). Rules: skill `references/quick-reference.md`
priorities 1–10.

## Product

- **Type:** IoT pond-monitoring dashboard (phone-first PWA, offline-capable)
- **Audience:** Nigerian fish farmers, outdoor use, bright sunlight, mixed literacy, 5 languages (EN/Pidgin/Hausa/Yorùbá/Igbo)
- **Style:** Clean card-based mobile UI, teal/water identity, warm orange primary action, light + dark paired themes

## Color tokens (already in `webapp/index.html` `:root` / `[data-theme="dark"]`)

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg-app` | #f3f7f7 | #081116 | app background |
| `--bg-card` | #ffffff | #0f1c22 | cards |
| `--text-main` | #0f272e | #f1f7f8 | primary text (≥4.5:1) |
| `--text-sub` | #4b5a60 | #9fb3b8 | secondary text (≥4.5:1) |
| `--brand` / `--brand-text` | #0f766e | #2dd4bf / #5eead4 | brand, active states, focus ring |
| `--warm` (primary CTA) | #c2410c | #fb923c | Feed/Connect/Upload |
| `--good-fg/bg`, `--warn-fg/bg`, `--bad-fg/bg` | green/amber/red pairs | desaturated dark variants | status (always icon+text, never color alone) |
| `--fc-warn` | #92400e | #fbbf24 | forecast text (≥4.5:1 on card) |

## Typography

- Plus Jakarta Sans (vendored variable font, `font-display: swap`)
- Base 16px body; helper/labels ≥12px; headings 600–800 weight hierarchy
- Tabular numbers (`.num`, stat/forecast classes) to prevent jitter

## Layout & navigation

- Mobile-first; bottom tab bar ≤4 items (Pond / 6h Watch / Guard / Unit), 54px+ targets, safe-area insets honored
- Desktop sidebar mirrors mobile nav; max-width container centered
- Cards: 20px radius, hairline border, one consistent shadow token per theme

## Interaction rules (skill priorities 1–3, applied)

- Touch targets ≥44px (`.pill-btn`, `.icon-btn`, `.mini-btn`, inputs `min-h-[44px]`)
- Visible `:focus-visible` rings (2px brand) on buttons/links/inputs/selects
- `touch-action: manipulation`; press feedback via `:active` scale/translate
- SVG icons only (no emoji-as-icon); decorative icons `aria-hidden`
- `prefers-reduced-motion` respected (CSS + JS `reduceMotion`)
- Offline support: service worker app-shell cache; live `/api` never cached

## Audit checklist applied (v2.2 UI pass)

- [x] Contrast: warn forecast token darkened to #92400e (light)
- [x] Touch: all pill/icon/mini buttons ≥44px
- [x] Focus: select/textarea/tabindex included in focus-visible rule
- [x] Icons: speaker emoji → inline SVG; predator thumbnail canvas `aria-hidden`
- [x] Type: 11px helpers → 12px; mobile nav labels 12px; score label 10px
- [x] Forms: visible labels on device name/relay URL inputs
