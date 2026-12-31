# PROJECT.md — HOMIGO CARE

## Status
- **HTML Phase 1 (`/HTML/`) UPDATED & VERIFIED** — upgraded typography (`Plus Jakarta Sans` + `DM Sans` + `Noto Naskh Arabic`), dramatically tightened EN/UR copy, fixed GitHub Pages workflow (`build` + `deploy`, `enablement: true`, `main`/`master`).
- **Root Next.js Phase 1 (`/` — Vercel Ready) COMPLETE & VERIFIED** — distinct modern architectural layout (3-zone top bar, split hero with live `0`-based console preview, asymmetric bento grid, slide-over animated `AuthSheet` with `motion/react` `layoutId` tabs, `AccountDashboard`, EN/UR RTL, Light/Dark `@custom-variant dark`).
- Added `/vercel.json` for automatic zero-config Vercel deployments on Git push.

## Plan (Dual Deliverable)
### A. Standalone HTML/CSS/JS (`/HTML/` → GitHub Pages)
- Phase 1: DONE (Splash, Language/Theme, Onboarding, Role Gate, Real Local Auth/Demo OTP/Recovery, Admin Setup, Zero-fake Hub, concise copy & upgraded fonts).
- Phase 2: Patient Panel (intake, CNIC upload via IndexedDB, search/voice/filter, booking & ETA, voice/media chat, 3D Health Passport + QR, local AI helper).
- Phase 3: Doctor & Nurse Panels (licenses, fee/payment verification, services, requests, feedback).
- Phase 4: Admin Panel, Policies & Screen-by-Screen Guides + zip export.

### B. Modern Next.js 15 / React 19 / TypeScript / Tailwind v4 / Motion (`/` → Vercel)
- Phase 1: DONE (Distinct modern web shell, interactive live workspace preview, bento grid, animated Auth Drawer, local real auth/OTP/recovery, Admin first-run setup, zero-fake counts, EN/UR RTL, Light/Dark).
- Phase 2: Patient Panel, 3D Health Passport & Local AI Q&A.
- Phase 3: Doctor & Nurse Workspaces + Payment Verification.
- Phase 4: Admin Console, Fee/Policy CMS, Screen-by-Screen Guides & Backend/Cloud Sync readiness.

## Design Tokens (Active)
- **Brand**: `HOMIGO CARE` — *"Because Care Begins at Home"*
- **Primary Accent**: Teal `#0B5764` (light) / `#32A6B8` (dark)
- **Secondary Warmth**: Orange `#FB7A51` (logo mark / subtle highlights; AA-safe `#B83D19` light / `#FF9C7D` dark for text)
- **Typography**: `Plus Jakarta Sans` (Display EN) + `DM Sans` (Body EN) + `Noto Naskh Arabic` (UR RTL).
- **Motion**: View Transitions ink-wipe in `HTML/`, `motion/react` springs & `layoutId` pills in Next.js, full `prefers-reduced-motion` support.
- **Iconography**: Single unified SVG icon set (`HTML/js/icons.js` & `lucide-react`).

## Done
- Tightened `HTML/js/i18n.js` copy across all screens (short, clear, zero clutter) and upgraded fonts in `HTML/index.html` & `HTML/css/tokens.css`.
- Rewrote `.github/workflows/deploy-html.yml` with explicit `build` + `deploy` jobs, `enablement: true`, `main`/`master` branch trigger, and `HTML/index.html` check.
- Added `/vercel.json` for automatic Vercel Next.js deployment.
- Updated `metadata.json` (`HOMIGO CARE`) and copied official brand/image assets to `/public/brand/` and `/public/images/`.
- Built distinct modern root Next.js Phase 1 (`app/layout.tsx`, `app/globals.css`, `app/page.tsx`, `lib/auth-core.ts`, `lib/auth-core.test.ts`, `lib/local-store.ts`, `lib/copy.ts`, `components/AuthSheet.tsx`, `components/AccountDashboard.tsx`, `components/HomigoApp.tsx`).
- Passed 9/9 HTML unit tests + 5/5 Next.js TS unit tests + `slop_check.py HTML/index.html` + `compile_applet` build + zero lint errors in all new/modified files (1 pre-existing warning/error remains in untouched template file `hooks/use-mobile.ts`).
- Verified BOTH apps in headless Chromium (desktop `1440x900` + mobile `390x844`, Light & Dark, EN & UR RTL, Auth drawer, zero horizontal overflow, zero console errors).

## Pending
- One-time GitHub setup by user: **Settings → Pages → Source: GitHub Actions** and **Settings → Actions → Workflow permissions: Read and write** (required for automatic Pages deployment).
- One-time Vercel setup by user: Import GitHub repository in Vercel (framework auto-detected as Next.js via `vercel.json`).
- User to choose next step: **HTML Phase 2** OR **Next.js Phase 2** (Patient Panel + Health Passport).

## Bugs / Notes
- `hooks/use-mobile.ts` (untouched starter template file) reports 1 `react-hooks/set-state-in-effect` ESLint error; `next.config.ts` skips ESLint during build so Vercel builds pass cleanly.
- Next.js emits a harmless dev warning about `metadataBase` not set for OpenGraph URLs (`http://localhost:3000` fallback); can be set once the final Vercel domain is known.
