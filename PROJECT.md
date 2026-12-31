# PROJECT.md — HOMIGO CARE

## Status
- **Phase 1 (`HTML/`) COMPLETE & VERIFIED** (splash, language/theme chooser, 3-slide onboarding with editorial photography, role gate, Patient/Doctor/Nurse/Admin real local auth, demo OTP, recovery, first-run Admin setup, zero-fake-count hub, Quick Guide & Terms/Security drawers).
- Ready for **Phase 2 — Patient Panel** approval.

## Plan
- Phase 1: DONE (`HTML/` foundation + design system + real local auth/role flow).
- Phase 2: Patient Panel (intake form, CNIC upload via IndexedDB, live search/voice/filter, booking & ETA, voice/media chat, Health Passport 3D flip card + QR, local AI Q&A helper).
- Phase 3: Doctor & Nurse Panels (credentials upload, paid onboarding & payment verification, services, requests, feedback).
- Phase 4: Admin Panel, Policies & Screen-by-Screen Guide hub.
- Phase 5: Root Next.js 15 + React 19 + TypeScript + Tailwind v4 + Motion version + final QA + zip package.

## Design Tokens (Active in `HTML/css/tokens.css`)
- **Brand**: `HOMIGO CARE` — *"Because Care Begins at Home"*
- **Primary Accent**: Teal `#0B5764` (light) / `#32A6B8` (dark)
- **Secondary Warmth**: Orange `#FB7A51` (logo mark / alert emphasis; AA-safe `#B83D19` light / `#FF9C7D` dark for text)
- **Light Surfaces**: `--bg: #F3F7F7`, `--surface: #FFFFFF`, `--ink: #0F2024`, `--muted: #4B6065`, `--line: #D4E0E2`
- **Dark Surfaces**: `--bg: #091316`, `--surface: #112025`, `--ink: #ECF3F5`, `--muted: #9EB3B8`, `--line: #21373E`
- **Typography**: `Plus Jakarta Sans` (EN) + `Noto Sans Arabic` (UR RTL); fluid `clamp()` sizing; `tabular-nums`.
- **Shape & Motion**: `--r: 14px`, `--r-lg: 20px`, `12px` buttons, `40–46px` touch targets, View Transitions dark mode ink-wipe, `prefers-reduced-motion` support.
- **Iconography**: Single unified offline Lucide-style SVG icon set (`HTML/js/icons.js`, `1.75px` stroke).

## Done
- Loaded all repository skills into `/skill/` and `/memory/MEMORY.md`.
- Extracted official HOMIGO CARE brand assets into `/assets/HOMIGO_assets/` and copied web logos/icons into `/HTML/assets/brand/`.
- Generated 3 editorial healthcare onboarding photographs and copied into `/HTML/assets/images/`.
- Built complete multi-file Phase 1 in `/HTML/` (`index.html`, `manifest.webmanifest`, `css/tokens.css`, `css/app.css`, `js/core.js`, `js/icons.js`, `js/i18n.js`, `js/store.js`, `js/app.js`, `tests/core.test.mjs`).
- Passed 9/9 unit tests (`node --test HTML/tests/core.test.mjs`) and `slop_check.py HTML/index.html` (`No mechanical warnings.`).
- Verified in headless Chromium (`playwright-cli`) at `1440x900` and `390x844`, Light & Dark, EN (LTR) & UR (RTL), Patient signup → Demo OTP → reload persistence → Admin first-time setup with strictly real counts (`Total: 2, Patients: 1, Doctors: 0, Nurses: 0, Admins: 1`). Fixed showcase scrim brightness, removed unused hidden splash `<img>`, and fixed `.brand-wordmark` CSS specificity so the wordmark renders sharply on mobile & desktop.

## Pending
- Phase 2: Patient Panel (full intake, CNIC upload, doctors/services discovery, bookings/ETA, local voice/media chat, 3D Health Passport card + QR, local trainable AI helper).
- Phase 3: Doctor & Nurse Panels.
- Phase 4: Admin Panel, Policies & Screen-by-Screen Guides.
- Phase 5: Root Next.js/React/TS version + final zip export.
- User one-time GitHub setting: Settings → Pages → Source: **GitHub Actions**.

## Bugs / Notes
- Offline local storage works on a single device for real logic testing, NOT cross-device sync or real SMS/payment processing.
- Demo OTP is explicitly labeled for offline testing; PIN is hashed with per-user salt via Web Crypto SHA-256 (with FNV-1a fallback for non-HTTPS `file://`).
- `slop_check.py` only inspects single HTML files mechanically; all 15 AI-slop rules were also reviewed manually across CSS/JS views.
- Note on Google Fonts: `Plus Jakarta Sans` and `Noto Sans Arabic` load from Google Fonts when online and gracefully fall back to crisp system fonts offline.
