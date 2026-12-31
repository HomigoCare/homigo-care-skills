# PROJECT.md — HOMIGO CARE

## Status
- **HTML Phase 1 & Phase 2 (`/HTML/`) COMPLETE** — Phase 1 shell/auth/Font Studio + Phase 2 Patient Portal (`HTML/js/patient-ui.js`, `patient-core.js`, `qr.js`, `css/patient.css`): Intake, IndexedDB CNIC uploads, real provider search/voice/booking/ETA, 3D Health Passport + offline QR, voice/image chat, bilingual offline helper, mobile bottom tab bar.
- **Root Next.js Phase 1 & Phase 2 (`/` — Cloudflare Ready) COMPLETE** — Phase 1 shell/auth/Font Studio + Phase 2 modular Patient Portal (`components/patient/*`, `lib/patient-core.ts`, `lib/patient-store.ts`, `lib/qr.ts`): Intake, IndexedDB CNIC uploads, real provider search/voice/booking/ETA, 3D Health Passport + offline QR, voice/image chat, bilingual offline helper.
- Removed `/vercel.json`. Configured Cloudflare Workers Static Assets (`WORKERS_CI=1` / `CF_PAGES=1` / `npm run build:cf` → `./out`, `/wrangler.toml` `[assets]`, `/public/_headers`) and updated root `/README.md` with Cloudflare + GitHub Pages checklists.

## Plan (Dual Deliverable)
### A. Standalone HTML/CSS/JS (`/HTML/` → GitHub Pages)
- Phase 1: DONE (Splash, Language/Theme, Onboarding, Role Gate, Real Local Auth/Demo OTP/Recovery, Admin Setup, Zero-fake Hub, concise copy & upgraded fonts).
- Phase 2: DONE (Patient Panel: intake, CNIC upload via IndexedDB, search/voice/filter, booking & ETA, voice/media chat, 3D Health Passport + offline QR, local care helper).
- Phase 3: Doctor & Nurse Panels (licenses, fee/payment verification, services, requests, feedback).
- Phase 4: Admin Panel, Policies & Screen-by-Screen Guides + zip export.

### B. Modern Next.js 15 / React 19 / TypeScript / Tailwind v4 / Motion (`/` → Cloudflare)
- Phase 1: DONE (Distinct modern web shell, interactive live workspace preview, bento grid, animated Auth Drawer, local real auth/OTP/recovery, Admin first-run setup, zero-fake counts, EN/UR RTL, Light/Dark).
- Phase 2: DONE (Patient Panel, IndexedDB CNIC/media, real provider booking & ETA, 3D Health Passport + offline QR, voice/image chat & bilingual offline care helper).
- Phase 3: Doctor & Nurse Workspaces + Payment Verification.
- Phase 4: Admin Console, Fee/Policy CMS, Screen-by-Screen Guides & Backend/Cloud Sync readiness.

## Design Tokens (Active)
- **Brand**: `HOMIGO CARE` — *"Because Care Begins at Home"*
- **Primary Accent**: Teal `#0B5764` (light) / `#32A6B8` (dark)
- **Secondary Warmth**: Orange `#FB7A51` (logo mark / subtle highlights; AA-safe `#B83D19` light / `#FF9C7D` dark for text)
- **Typography Studio (User-selectable)**: Default `Manrope` + `IBM Plex Sans` (EN) and `Noto Nastaliq Urdu` + `IBM Plex Sans Arabic` (UR RTL). Also includes 4 more EN pairings (`Outfit/Inter`, `Sora/Work Sans`, `Poppins/Nunito`, `Montserrat/DM Sans`), 5 more UR fonts (`Gulzar`, `IBM Plex Arabic`, `Cairo`, `Vazirmatn`, `Noto Naskh`), and 3 text scales (`93%`, `100%`, `108%`).
- **Motion**: View Transitions ink-wipe in `HTML/`, `motion/react` springs & `layoutId` pills in Next.js, full `prefers-reduced-motion` support.
- **Iconography**: Single unified SVG icon set (`HTML/js/icons.js` & `lucide-react`).

## Done
- **Phase 1 (Both Apps)**: Splash, EN/UR RTL + Light/Dark, Onboarding, Role Gate, real local Auth/OTP/Recovery, Admin first-run setup, Typography Studio (6 EN / 6 UR fonts + 3 scales), zero-fake Hub counts.
- **Phase 2 Patient Portal — Standalone HTML (`/HTML/`)**: Intake form with IndexedDB CNIC Front/Back upload & preview, real provider search/filter/booking with live ETA update on visit-type change (`~45` home → `~15` video), status colors (`completed` green / `cancelled` red / `requested` teal), 3D Health Passport with offline QR & print styles, voice/image Chat backed by IndexedDB, bilingual offline Care Helper (Rescue 1122 urgent alert).
- **Phase 2 Patient Portal — Root Next.js (`/` — Cloudflare Ready)**: Modular `components/patient/*` + `lib/patient-core.ts` + `lib/patient-store.ts` + `lib/qr.ts` with Intake, IndexedDB CNIC Front/Back uploads, real provider booking & live ETA, distinct booking status colors, 3D Health Passport with offline QR, Nastaliq-safe RTL alignment & `print:hidden` print layout, Chat with graceful fallback for unavailable media, bilingual offline Care Helper.
- **Phase 2 Deep Audit & Fixes**:
  - Next.js: fixed `CareBookingView.tsx` memoization & status colors; added `role="tablist"` & `print:hidden` in `PatientPortal.tsx`; fixed Urdu RTL Passport ID direction & Blood Group Nastaliq spacing + `print:hidden` in `PassportCard3D.tsx`; added missing-media fallback in `MessagesView.tsx`; added `@media print` header/footer hiding in `app/globals.css`.
  - HTML: added live `#p-book-eta` recalculation on `visitType` change and distinct booking status colors in `HTML/js/patient-ui.js`; fixed 17px mobile horizontal overflow on Chat tab (`390x844`) by adding `min-width: 0` / `flex-shrink: 0` in `HTML/css/patient.css`.
- **Automated Verification**:
  - HTML unit tests (`core.test.mjs`, `patient.test.mjs`): **12/12 pass**.
  - Next.js TS unit tests (`auth-core.test.ts`, `fonts.test.ts`, `patient-core.test.ts`): **17/17 pass** (Total **29/29 pass**).
  - Next.js build (`compile_applet`): **PASS**. ESLint (`lint_applet`): **0 errors/warnings** in all Phase 1/2 files.
  - Full E2E browser verification (Chromium): Next.js (`1440x900`) & HTML (`390x844`) both passed real Doctor + Patient signup → Intake + CNIC Front/Back upload & reload (`naturalWidth: 64`, IndexedDB count `3`) → Doctor visible in Care → live ETA (`~45` → `~15`) → Booking completed & persisted → Chat image + text persisted after reload → zero horizontal overflow across all 5 tabs (`intake`, `care`, `passport`, `chat`, `helper`) → **0 console errors**.
- **Deployment Config**: GitHub Pages workflow (`.github/workflows/deploy-html.yml`) for `/HTML/` and Cloudflare Workers Static Assets (`wrangler.toml`, `next.config.ts` static export, `package.json` `build:cf`, `public/_headers`) for root Next.js.

## Pending
- **Phase 3 (Next)**: Doctor & Nurse Workspaces (license/credentials, fee & payment verification, services setup, incoming patient booking requests, status updates & feedback) across both HTML and Next.js.
- **Phase 4**: Admin Panel, Fee/Policy CMS, Screen-by-Screen Guides & Cloud/Database sync readiness.
- **User One-Time Deployment Setup**:
  - GitHub Pages: **Settings → Pages → Source: GitHub Actions** and **Settings → Actions → Workflow permissions: Read and write**.
  - Cloudflare Workers Static Assets: verify build command (`npm run build:cf` recommended so `NEXT_EXPORT=true` is always set) and if the `Deploying` step fails again, share the bottom error lines from the Cloudflare build log.

## Bugs / Notes
- `hooks/use-mobile.ts` (untouched starter template file) reports 1 pre-existing `react-hooks/set-state-in-effect` ESLint error; `next.config.ts` skips ESLint during production builds.
- Next.js emits a harmless dev warning about `metadataBase` not set for OpenGraph URLs (`http://localhost:3000` fallback); can be set once the final Cloudflare domain is live.
- Live hardware tests (real microphone recording for Voice Notes & real camera capture for CNIC) require testing on a physical phone/browser over HTTPS.
