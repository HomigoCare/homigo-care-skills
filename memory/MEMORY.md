# Project Memory — Persistent Engineering & Design Rules

This file stores the permanent rules extracted from the repository (`HomigoCare/homigo-care-skills`), specifically `raja-web-premium.skill`, `raja-web-skills.zip`, and `roznamcha-premium.html`.
**Re-read this file at every phase (Planning, UI/UX Design, Build, Motion, QA/Delivery).**

---

## 0. Brand Identity (HOMIGO CARE)
- **App / Brand Name**: `HOMIGO CARE`
- **Tagline**: `Because Care Begins at Home`
- **Logo Mark**: 3D house roof sheltering caring hands holding an orange heart with a golden curve inside (saved under `/assets/HOMIGO_assets/`).
- **Measured Brand Colors** (from `/assets/HOMIGO_assets/README.md`):
  - Teal: `#0B5764`
  - Orange: `#FB7A51`
  - Use white logo versions (`*-white.*`) on dark or teal backgrounds.
  - Accessibility note: Keep text/UI contrast >= `4.5:1` (body) and `3:1` (large/UI). Check orange `#FB7A51` contrast carefully before using it as text or filled button background.
- **Assets Location**: `/assets/HOMIGO_assets/`
  - `masters/` — Transparent PNG originals (color + white, icon, wordmark, tagline, horizontal & stacked lockups)
  - `website/` — WebP logos, SVG wordmark & tagline, favicons, PWA icons (`192`, `512`, `maskable-512`), `og-image-1200x630.jpg`
  - `android/res/` — Android drawable/mipmap launcher & splash assets + `play-store-512.png`
  - `flutter/assets/brand/` — Flutter 1x/2x/3x brand assets
  - `preview.png` & `README.md`
- **Important**: The 3D icon is raster (no official vector icon yet); SVG lettering is traced from supplied images.
- **Dual-Output Architecture**:
  - `/HTML/` — Standalone pure HTML/CSS/JS mobile-first project (auto-deployed via `.github/workflows/deploy-html.yml` to GitHub Pages).
  - Root (`/app/`, `/components/`, `/lib/`) — Primary **Next.js 15 + React 19 + TypeScript + Tailwind CSS v4 + Motion (`motion/react`) + Lucide React** web application/website.

---

## 1. Source Archives Saved in `/skill/`
- `/skill/raja-web-premium/` — Unified master skill (`SKILL.md`, 4 reference guides, transcripts, frame references, `slop_check.py`, `transitions-state.html`, `transitions-input.html`, `premium-sample.html`)
- `/skill/raja-web-skills/` — 4 modular skills (`web-design-terms`, `ai-slop-fixes`, `craft-transitions-state`, `craft-transitions-input`, and `README.md`)
- Note: `roznamcha-premium.html` at the repo root is byte-for-byte identical to `/skill/raja-web-premium/assets/premium-sample.html`. Use it strictly as the **quality bar**—never copy its brand, colors, or layout.

---

## 2. Raja Web Premium Core Rules
1. **Plan first**: Define subject, audience, one accent color, fluid type scale, and one memorable element before coding.
2. **Working hero**: The hero must show the real product working, not decorative shapes.
3. **Real assets**: Ask for client photos/logo. Without them, build real working UI. Never use emojis as icons.
4. **One icon system**: One SVG icon set (e.g., `lucide-react`) with consistent stroke width and sizing.
5. **Real typography**: Embed or properly load real typefaces; fluid sizes using `clamp()` with a `rem` base so zoom works.
6. **Purposeful motion**: Animate only in response to user actions (`transform`/`opacity` first). Respect `prefers-reduced-motion`. Every effect must have a keyboard path.
7. **Complete states**: Include loading, empty, error, offline (where applicable), and undo states. Every button must do what it says.
8. **Honesty / no fake proof**: Never invent reviews, numbers, testimonials, or client names presented as real.
9. **No dark patterns**: Never trick users. Accept and Reject must have equal prominence.

---

## 3. 15 AI-Slop Fixes (Checklist)
1. **Mono font only when needed** — code, IDs, aligned numbers only.
2. **No filler badges** — remove meaningless "New / Now 2.0" pills.
3. **No repeated labels** — state headings once; no redundant subtitles repeating them.
4. **No random italics** — never put decorative italic words inside headlines.
5. **One design system** — consistent radius, button styles, colors, and spacing tokens everywhere.
6. **Show the real product** — real UI, photo, or screenshot, never abstract filler shapes.
7. **Bigger main features** — the key number or feature gets the biggest tile.
8. **Group with spacing** — tight gap inside a group, generous gap between groups.
9. **Clear CTA hierarchy** — one filled primary button; secondary actions quiet (ghost/outline with 3:1 border).
10. **One accent color** — reserved strictly for selection and primary action.
11. **Matching icons** — one set, one stroke width, one size per context.
12. **Strong contrast** — at least `4.5:1` for body text, `3:1` for large text and UI/focus rings.
13. **Loading states** — buttons show spinner and disable while busy; skeletons match final dimensions (`aria-busy="true"`).
14. **Useful motion** — feedback to user actions only.
15. **Specific headlines** — concrete, useful value (e.g., "Ghar ka khana, desk pe by 1 PM.") instead of vague buzzwords ("Elevate", "Unlock", "Empower", "Seamless", "Revolutionize", "Supercharge").

---

## 4. 20 Website Design Terms (Implementation Notes)
1. **Above the fold**: Headline + main CTA visible at `360x640`.
2. **Hero section**: One message, one primary action; do not lazy-load hero image.
3. **Sticky header**: `position: sticky; top: 0` + `scroll-padding-top` so focus is not hidden.
4. **Breakpoint**: Mobile first (`@media (min-width: 48rem)`); adapt where content breaks.
5. **Skeleton screen**: Exact final size to prevent layout shift; `aria-busy="true"`.
6. **Bento grid**: Mixed-size tiles (`grid-column: span 2` for primary); 1 column on phones.
7. **Scrim**: Dark gradient layer (`linear-gradient(transparent, rgb(0 0 0 / .7))`) over images for readable text.
8. **Parallax**: `animation-timeline: scroll()` inside `@supports`; disabled for reduced motion.
9. **Fluid type**: `clamp(1.75rem, 1rem + 3vw, 3.5rem)` with `rem` component for zoom.
10. **Focus ring**: `:focus-visible { outline: 2px solid; outline-offset: 2px }` — never remove without replacement.
11. **Contrast ratio**: `4.5:1` body, `3:1` large text and UI/focus.
12. **Gutter**: `gap: clamp(.75rem, 2vw, 1.5rem)`.
13. **Breadcrumbs**: `<nav aria-label="Breadcrumb"><ol>` with `aria-current="page"`.
14. **Scroll snap**: `scroll-snap-type: x mandatory` + `scroll-snap-align: start`.
15. **Empty state**: Explain why it is empty + one clear next action.
16. **Visual hierarchy**: Order by size, weight, color, and space.
17. **Mega menu**: Grouped columns; click + keyboard open; `Esc` closes.
18. **Scroll-driven animation**: `animation-timeline: view()` inside `@supports`; content must stay visible without it.
19. **Ghost button**: Outline only for secondary actions; border needs `3:1` contrast.
20. **Dark pattern**: Strictly forbidden.

---

## 5. High-Craft Transitions Library (20 Effects)
Note: `transitions-state.html` and `transitions-input.html` are bare test benches — always restyle effects to match the product.

### Set A — State & Content (`craft-transitions-state`)
1. **Dark mode wipe** — 600ms ease-out (View Transitions; instant fallback)
2. **Number odometer** — 700ms (`tabular-nums`; real value in `aria-label`)
3. **Text decode** — ~800ms (once only; `aria-label` holds final text)
4. **Drag lift** — 150ms (must include Up/Down buttons for WCAG 2.5.7)
5. **Avatar fan-out** — 250ms (also `focus-within`; tap on touch)
6. **Toast stack** — 300ms (`role="status"`; do not auto-hide actions)
7. **Swipe actions** — 200ms (actions must also be reachable via button)
8. **Checkmark draw** — 500ms + 300ms (only after real success)
9. **Carousel depth** — 350ms (Previous/Next buttons required)
10. **Delete collapse** — 300ms (always offer Undo)

### Set B — Controls & Input (`craft-transitions-input`)
1. **Magnetic button** — 150ms (max ~6px; mouse only)
2. **Toggle squash** — 250ms (`role="switch"` + `aria-checked`)
3. **Tab pill glide** — 200ms / 350ms (`aria-pressed` or proper tab roles)
4. **Hold to confirm** — 1200ms hold (works with Space/Enter; offer dialog alternative)
5. **Button to progress** — real progress (disable while running)
6. **Search expand** — 300ms (focus input; `Esc` closes)
7. **Skeleton handoff** — 300ms (matching dimensions)
8. **Origin-aware menu** — 180ms (`transform-origin` at trigger; `Esc` closes)
9. **Velocity tilt** — spring back 200ms (cap ~15deg)
10. **Liquid heart** — 600ms (`aria-pressed`; update count)

---

## 6. Accessibility & QA Verification Before Delivery
- Check at **390px** (mobile) and **1360px** (desktop), in **light and dark** modes.
- Minimum tap target: **24x24 CSS px** (WCAG 2.2 AA), **44px** preferred/comfortable.
- Zero horizontal scroll (`overflow-x` clean) and zero console/runtime errors.
- Click and test every interactive control and keyboard path (`Tab`, `Focus`, `Esc`, `Enter`/`Space`).
- Run `python3 skill/raja-web-premium/scripts/slop_check.py <file>` on rendered HTML output as a mechanical sanity check, then review all 15 AI-slop rules manually.
- Honesty rule: Never claim something works or is tested unless actually verified.
- Communication rule: Reply to user in simple Pakistani Urdu; keep code and UI text rules in English. End build tasks with: Done, How to test, Not done, Risks.

---

## 7. Reference Links from Skill README (2026-12-31)
- WCAG 2.2 New Features: https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/
- View Transitions (Baseline, Oct 2025): https://web.dev/blog/same-document-view-transitions-are-now-baseline-newly-available
- CSS Scroll-Driven Animations (`@supports` note): https://syedtasavour.com/journal/css-scroll-driven-animations-scroll-view-timelines
