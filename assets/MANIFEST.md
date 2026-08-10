# Asset Manifest

Source comp: `verdent-design/stage1/comp-3-clinical-ledger.png` (Clinical Ledger direction).

## Images
No raster images were required. The Clinical Ledger direction is typographic and
hairline-driven (serif masthead, ledger table, thin rules) — every visual element is
reproduced faithfully with CSS/SVG rather than generated raster art, per the "code
substitutes" rule for decorative elements that don't need real pictorial content.

## Icons
Hand-authored SVG, `fill`/`stroke="currentColor"`, under `src/icons/index.tsx`:
flask/flask-mark, search, calendar, plus, file, lock, globe, users, test-tube,
clipboard, card, chart, settings, chevron-down, chevron-right, sign-out, check-seal,
alert, arrow-left, clock.

## Decorative graphic
| File | Source | Purpose |
|---|---|---|
| `src/components/StampSeal.tsx` | hand-authored SVG (registrar-style circular stamp, referencing comp-3's stamp motif) | Patient file expanded-row seal graphic |

## Logo
No separate logo lockup was in the comp beyond the flask mark + "Al-Shifa Laboratory"
wordmark, both rebuilt as live SVG/text so translations (AR/EN) render correctly.
`public/favicon.svg` uses the same flask mark on the registrar-red accent color.
