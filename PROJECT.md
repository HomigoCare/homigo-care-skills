# PROJECT.md — HOMIGO CARE

## Status
- **HTML Phase 1 (`/HTML/`) COMPLETE & VERIFIED** — live Font & Size Studio (5 EN pairings, 6 UR fonts, 3 text scales, `localStorage` persisted), concise EN/UR copy, native mobile bottom-anchored CTAs, fixed GitHub Pages workflow (`.github/workflows/deploy-html.yml`).
- **Root Next.js Phase 1 (`/` — Cloudflare Pages Ready) COMPLETE & VERIFIED** — distinct architectural layout, live Font & Size Studio drawer (`components/FontPanel.tsx` + `lib/fonts.ts`), split hero with live `0`-based console preview, bento grid, animated `AuthSheet`, `AccountDashboard`, Light/Dark & EN/UR RTL.
- Removed `/vercel.json`. Configured Cloudflare Workers Static Assets (`WORKERS_CI=1` / `CF_PAGES=1` / `npm run build:cf` → `./out`, `/wrangler.toml` `[assets]`, `/public/_headers`) and updated root `/README.md` with Cloudflare + GitHub Pages checklists.

## Plan (Dual Deliverable)
### A. Standalone HTML/CSS/JS (`/HTML/` → GitHub Pages)
- Phase 1: DONE (Splash, Language/Theme, Onboarding, Role Gate, Real Local Auth/Demo OTP/Recovery, Admin Setup, Zero-fake Hub, concise copy & upgraded fonts).
- Phase 2: Patient Panel (intake, CNIC upload via IndexedDB, search/voice/filter, booking & ETA, voice/media chat, 3D Health Passport + QR, local AI helper).
- Phase 3: Doctor & Nurse Panels (licenses, fee/payment verification, services, requests, feedback).
- Phase 4: Admin Panel, Policies & Screen-by-Screen Guides + zip export.

### B. Modern Next.js 15 / React 19 / TypeScript / Tailwind v4 / Motion (`/` → Cloudflare Pages)
- Phase 1: DONE (Distinct modern web shell, interactive live workspace preview, bento grid, animated Auth Drawer, local real auth/OTP/recovery, Admin first-run setup, zero-fake counts, EN/UR RTL, Light/Dark).
- Phase 2: Patient Panel, 3D Health Passport & Local AI Q&A.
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
- Tightened `HTML/js/i18n.js` copy across all screens (short, clear, zero clutter) and upgraded fonts in `HTML/index.html` & `HTML/css/tokens.css`.
- Rewrote `.github/workflows/deploy-html.yml` with explicit `build` + `deploy` jobs, `enablement: true`, `main`/`master` branch trigger, and `HTML/index.html` check.
- Switched deployment target from Vercel to Cloudflare Pages: deleted `/vercel.json`, added conditional static export (`CF_PAGES=1` / `NEXT_EXPORT=true` → `./out`) in `/next.config.ts`, added `"build:cf"` in `/package.json`, created `/wrangler.toml` and `/public/_headers`.
- Updated `metadata.json` (`HOMIGO CARE`) and copied official brand/image assets to `/public/brand/` and `/public/images/`.
- Built distinct modern root Next.js Phase 1 (`app/layout.tsx`, `app/globals.css`, `app/page.tsx`, `lib/auth-core.ts`, `lib/auth-core.test.ts`, `lib/local-store.ts`, `lib/copy.ts`, `components/AuthSheet.tsx`, `components/AccountDashboard.tsx`, `components/HomigoApp.tsx`).
- Passed 9/9 HTML unit tests + 5/5 Next.js TS unit tests + `compile_applet` build + zero lint errors in all new/modified files (1 pre-existing error remains in untouched template file `hooks/use-mobile.ts`).
- Verified BOTH apps in headless Chromium (desktop `1440x900` + mobile `390x844`, Light & Dark, EN & UR RTL) — all 4 fonts verified loaded, crisp Nastaliq rendering with zero descender clipping, native mobile bottom-anchored flow buttons, zero horizontal overflow, zero console errors.

## Pending
- One-time GitHub setup by user: **Settings → Pages → Source: GitHub Actions** and **Settings → Actions → Workflow permissions: Read and write** (required for automatic Pages deployment).
- One-time Cloudflare Pages setup by user: Connect GitHub repository in Cloudflare Dashboard (**Workers & Pages → Create → Pages → Connect to Git**, build command `npm run build:cf`, output directory `out`, `NODE_VERSION=20`).
- User to choose next step: **HTML Phase 2** OR **Next.js Phase 2** (Patient Panel + Health Passport).

## Bugs / Notes
- `hooks/use-mobile.ts` (untouched starter template file) reports 1 `react-hooks/set-state-in-effect` ESLint error; `next.config.ts` skips ESLint during build so Cloudflare Pages builds pass cleanly.
- Next.js emits a harmless dev warning about `metadataBase` not set for OpenGraph URLs (`http://localhost:3000` fallback); can be set once the final Cloudflare Pages domain is known.
