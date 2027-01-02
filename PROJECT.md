# PROJECT.md — HOMIGO CARE

## Status
- **HTML Phase 1, 2, 3 & 4 (`/HTML/`) COMPLETE** — Phase 1 shell/auth/Font Studio + Phase 2 Patient Portal + Phase 3 Doctor & Nurse Workspaces + Phase 4 Admin Console, Policies & Guides (`HTML/js/admin-core.js`, `admin-ui.js`, extended `store.js`, `app.js`, live Admin fee sync in `provider-ui.js`).
- **Root Next.js Phase 1, 2, 3 & 4 (`/` — Cloudflare Ready) COMPLETE** — Phase 1 shell/auth/Font Studio + Phase 2 Patient Portal + Phase 3 modular Doctor & Nurse Workspaces + Phase 4 Admin Console (`lib/admin-core.ts`, `lib/admin-store.ts`, `lib/admin-copy.ts`, `components/admin/AdminPortal.tsx`, mounted in `AccountDashboard.tsx`, live Admin fee sync in `PaymentsView.tsx`).
- Removed `/vercel.json`. Configured Cloudflare Workers Static Assets (`WORKERS_CI=1` / `CF_PAGES=1` / `npm run build:cf` → `./out`, `/wrangler.toml` `[assets]`, `/public/_headers`) and updated root `/README.md` with Cloudflare + GitHub Pages checklists.

## Plan (Dual Deliverable)
### A. Standalone HTML/CSS/JS (`/HTML/` → GitHub Pages)
- Phase 1: DONE (Splash, Language/Theme, Onboarding, Role Gate, Real Local Auth/Demo OTP/Recovery, Admin Setup, Zero-fake Hub, concise copy & upgraded fonts).
- Phase 2: DONE (Patient Panel: intake, CNIC upload via IndexedDB, search/voice/filter, booking & ETA, voice/media chat, 3D Health Passport + offline QR, local care helper).
- Phase 3: DONE (Doctor & Nurse Panels: PMDC/PNC credentials, IndexedDB license copy, visit modes/PKR fees/schedule, JazzCash/EasyPaisa/Bank payment proof + receipt screenshot, real incoming requests, confirm/complete/cancel, patient replies & visit notes).
- Phase 4: DONE (Admin Console: provider approval queue w/ IndexedDB license preview, payment proof verification, live fee/trial rules synced to Provider Fee tab, bilingual EN/UR Policy CMS w/ defaults reset, role quick guides, live audit log & secret-free JSON backup export).

### B. Modern Next.js 15 / React 19 / TypeScript / Tailwind v4 / Motion (`/` → Cloudflare)
- Phase 1: DONE (Distinct modern web shell, interactive live workspace preview, bento grid, animated Auth Drawer, local real auth/OTP/recovery, Admin first-run setup, zero-fake counts, EN/UR RTL, Light/Dark).
- Phase 2: DONE (Patient Panel, IndexedDB CNIC/media, real provider booking & ETA, 3D Health Passport + offline QR, voice/image chat & bilingual offline care helper).
- Phase 3: DONE (Doctor & Nurse Workspaces: PMDC/PNC credentials, IndexedDB license copy, services/fees/schedule, payment proof verification flow, live incoming requests, patient chat reply & visit notes).
- Phase 4: DONE (Admin Console: Approvals, Payments & Fees CMS synced live to Provider `Fee & Verify`, bilingual EN/UR Policies CMS, Guides & Audit Log, secret-free JSON backup export).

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
- **Phase 3 Doctor & Nurse Workspaces (Both Apps)**:
  - **Credentials (`PMDC` / `PNC`)**: Registration number validation, specialty, years of experience, coverage area, bio, readiness meter (`4/4`), and IndexedDB license copy upload/replace/delete.
  - **Services & Availability**: Visit mode toggles (`home`, `clinic`, `video`), `PKR` consultation fees, working days, time slots, and live `Accepting new bookings` switch synced straight to Patient `Find Care` cards.
  - **Fee & Payment Verification**: Offline test workflow (clearly labeled no live charge) with `JazzCash`, `EasyPaisa`, and `Bank Transfer` support, sender/account & `TID` validation, IndexedDB receipt upload, and `Pending review` proof history.
  - **Requests & Visit Notes**: Live incoming patient bookings filtered by status, real `Total / New / Active / Done` counters, `Confirm / Complete / Cancel` actions synced with Patient portal, direct reply into patient chat thread, and clinical visit notes with follow-up days.
  - **HTML UX Fix Caught by E2E**: Added draft form-state capture in `HTML/js/provider-ui.js` so typed credentials, fees, and payment `TID` inputs are never wiped when uploading a file or toggling a chip/method.
- **Phase 4 Admin Console, Policies & Guides (Both Apps)**:
  - **Approvals Queue**: Live counts (`Users / Patients / Doctors / Nurses / Pending / Bookings`), PMDC/PNC license review with IndexedDB image previews (`ProviderDocThumb` / `hydrateAdminMedia`), real `Approve` / `Reject` actions updating provider status + audit log.
  - **Payments & Fees CMS**: Review `JazzCash`, `EasyPaisa`, and `Bank Transfer` proofs with IndexedDB receipt previews, `Verify` / `Reject` actions, and editable fee/trial/commission rules synced live to the Doctor/Nurse `Fee` tab (`PKR 3,500` verified live in both apps).
  - **Bilingual Policy CMS**: Editable EN/UR `terms`, `privacy`, `verification`, and `emergency` policies with per-policy `Save` and `Reset defaults`.
  - **Guides, Audit Log & Safe JSON Export**: Role-by-role quick guides (`Patient`, `Doctor`, `Nurse`, `Admin`), live timestamped audit log, and sanitized JSON backup download that masks phone/email and strips `pinHash`, `salt`, and `recoveryCode`.
  - **HTML Fixes Caught During Phase 4 Verification**: Removed duplicate `getAuditLog()` declaration in `HTML/js/store.js`, removed unused `computeDashboardCounts` import in `HTML/js/app.js`, and added `action || type` / `createdAt || at` fallback in `HTML/js/admin-ui.js` so legacy auth events render cleanly alongside Admin audit entries.
  - **Final Polish — Roadmap Removed & Live Public Policies**: Removed the `"Next.js roadmap"` card and copy from `components/HomigoApp.tsx` + `lib/copy.ts` (expanded `"Choose your path"` to a balanced 4-column desktop grid); removed stale `Phase 2–4` / `phaseRoadmapTitle` / `phaseItems` strings from `HTML/js/app.js` and `HTML/js/i18n.js`; connected the public footer `Security` modal in both apps to live `getPolicies()` so Admin CMS edits appear immediately.
- **Automated Verification**:
  - HTML unit tests (`core.test.mjs`, `patient.test.mjs`, `provider.test.mjs`, `admin.test.mjs`): **16/16 pass**.
  - Next.js TS unit tests (`auth-core.test.ts`, `fonts.test.ts`, `patient-core.test.ts`, `provider-core.test.ts`, `admin-core.test.ts`): **26/26 pass** (Total **42/42 pass**).
  - Next.js build (`compile_applet`): **PASS**. ESLint (`lint_applet`): **0 errors/warnings** in all Phase 1–4 files (only pre-existing untouched `hooks/use-mobile.ts:14`).
  - Phase 4 E2E browser verification (Chromium):
    - HTML (`390x844`): Doctor signup + license/receipt upload → Admin first-run setup → `licNw: [64]`, `rcptNw: [64]`, `Approve`, `Verify`, fee update to `3500`, policy edit, audit log (`hasAuditActions: true`), safe JSON download (`homigo-care-backup-2027-01-01.json`, verified zero `pinHash`/`salt`/`recoveryCode` + masked phone/email) → Doctor tab showed live `PKR 3,500` → **0 horizontal overflow** across all 4 tabs → **0 console errors**.
    - Next.js (`1440x900`): Doctor signup + license/receipt upload → Admin first-run setup → `licNw: [64]`, `rcptNw: [64]`, `Approve`, `Verify`, fee update to `3500`, policy edit (`Updated Terms EN in Next.js Phase 4.`), safe JSON download (`auditCount: 4`, zero `pinHash`/`salt`/`recoveryCode` + masked phone/email) → Doctor `Fee & Verify` tab showed live `PKR 3,500` → **0 horizontal overflow** across all 4 tabs → **0 console errors**.
- **Deployment Config**: GitHub Pages workflow (`.github/workflows/deploy-html.yml`) for `/HTML/` and Cloudflare Workers Static Assets (`wrangler.toml`, `next.config.ts` static export, `package.json` `build:cf`, `public/_headers`) for root Next.js.

## Day 1 — Live Backend & Security Foundation (COMPLETE — Waiting for Day 2 Approval)
- **Specs & Reports Saved**:
  - `/specs_extracted/html_v14_1/` (`overview.md`, `diff-vs-v14.md`, `new-sections-source.md`, `tokens-and-styles.css`, `emojis-found.md`) — honest extraction & diff of `HOMIGO_CARE_interactive_v14-1_49a1274d.html` (`172,524` bytes, `559` lines, `9` sections, `79` emojis, legacy palette, zero backend).
  - `/DAY1_REPORT_AND_V14_1_DIFF.md` — full Day 1 check guide, rule mapping, and `v14-1` comparison.
- **Database & RLS (`/supabase/`)**:
  - `migrations/001_day1_schema.sql`: Core MVP tables (`user_roles`, `profiles`, `provider_profiles`, `cnic_records` encrypted-only, `patient_health_records`, `documents`, `bookings`, `payment_submissions`, `fee_config`, `policies`, `audit_logs` immutable), safe `public_providers` view, anti-escalation triggers. Chat tables deferred per Rule #7.
  - `migrations/002_day1_rls.sql`: RLS enabled on all 11 tables; direct browser access revoked and denied on `cnic_records`, `patient_health_records`, `documents`; column-level safe UPDATE grants on `profiles`/`provider_profiles`.
  - `seed_fake.sql`: 100% synthetic test data only (`.invalid` emails, fake encrypted placeholders).
  - `tests/rls_test.sql`: Transactional (`BEGIN ... ROLLBACK`) Postgres RLS verification suite (`Tests 1–8b`).
- **Cloudflare Worker Security API (`/backend/worker/`)**:
  - `src/crypto.ts` (AES-256-GCM + HMAC-SHA256 blind hash + CNIC masking), `src/file-check.ts` (magic-byte + real size + extension + SHA-256 verifier), `src/auth.ts` (Bearer JWT verification, authoritative `user_roles` lookup, strict origin CORS), `src/db.ts` (service-role helper + mandatory audit logger), `src/index.ts` (encrypted CNIC, Worker-only health records, private R2 upload with post-upload re-check & delete-on-reject, safe provider listing).
  - `tests/day1-security.test.mjs`: **6 / 6 PASS** via `node --test`. `tsc -p backend/worker/tsconfig.json --noEmit`: **0 errors**. Secret scan clean.
- **Existing Phases 1–4 Apps (`/` and `/HTML/`)**: Untouched and preserved.

## Day 2 — Professionals (Doctor & Nurse) & Admin Verification (COMPLETE — Waiting for Approval)
- **Scope**: Doctor (`PMDC`), Nurse Degree/Diploma (`PNC`), and Admin ONLY. Patient features untouched/deferred.
- **Database & RLS (`/supabase/`)**:
  - `migrations/003_day2_professionals_admin.sql` (`consent_records` immutable, `professional_applications`, `registration_fee_payments`, `certificate` & `registration_fee_receipt` doc categories, draft `terms`/`privacy` policies).
  - `migrations/004_day2_rls.sql` (RLS enabled, `internal_reviewer_note` hidden from applicants, Worker-mediated audit trail).
  - `tests/day2_rls_test.sql` (`BEGIN ... ROLLBACK` SQL tests 1–5).
- **Cloudflare Worker API (`/backend/worker/`)**:
  - `src/day2-validation.ts`, `src/day2-routes.ts`, updated `src/index.ts`/`src/db.ts`/`src/auth.ts`.
  - Audited preview (`inline` + `Content-Security-Policy: sandbox`) vs download (`attachment`), authorised admin CNIC decrypt with `X-Access-Purpose`, approve/reject/request re-upload, fee verification, and audit log viewer.
  - `node --test`: **9 / 9 PASS** (Day 1 + Day 2 end-to-end Worker flow). `tsc -p backend/worker/tsconfig.json --noEmit`: **0 errors**.
- **Web UI (`/app/day2`, `/components/day2/*`, `/lib/day2-api.ts`)**:
  - Existing `/` and `/HTML/` apps untouched. Official PDF v2.0 colors, EN/UR RTL, light/dark, `sessionStorage` auth, mandatory draft Terms & Privacy consent (`draft-v1.0`), 6 required uploads, inline image/PDF preview & download, audited CNIC decrypt, and Admin Review Console.
  - `compile_applet`: **Build succeeded**. `lint_applet`: **0 errors / 0 warnings** in all Day 1 & Day 2 files. Secret scan clean.
- **Test Guide**: `/DAY2_REPORT_AND_TEST_GUIDE.md`.

## Phase 1 (4-Account Foundation) — COMPLETE (Ready to Connect Keys)
- **Brevo Email Adapter (`/backend/worker/src/email.ts`)**: Server-side transactional email sender with HTML escaping, PII-free templates, `.invalid` skip, and non-blocking admin decision integration in `day2-routes.ts`.
- **Safe Readiness Check (`/backend/worker/src/config.ts`, `GET /api/health`)**: Returns boolean flags only (`supabaseUrlConfigured`, `supabaseKeysConfigured`, `r2BucketBound`, `cnicEncryptionKeysConfigured`, `allowedOriginConfigured`, `brevoEmailConfigured`) — zero secret values exposed.
- **GitHub Automation (`.github/workflows/`)**: `phase1-ci.yml` (Worker `tsc` + all `node --test` checks) and `nightly-backup.yml` (encrypted `pg_dump` via AES-256-CBC PBKDF2 + SHA-256 checksum).
- **Official PDF v2.0 Tokens (`/lib/homigo-v2-tokens.ts`)**: Consolidated `#065664` / `#0A3F44` / `#0D8C93` / `#27B3BC` / `#FF7D43` / `#FEB83C` palette, spacing, and typography tokens ready for Phase 2.
- **Master Setup & Keys File (`/PHASE1_SETUP_AND_KEYS.md`)**: Single account-by-account guide covering Supabase, Cloudflare, Brevo, and GitHub with copy-paste variable names (zero real secrets).

## Pending
- **Connect 4 Live Accounts**: Follow `/PHASE1_SETUP_AND_KEYS.md` (run `001`–`004` SQL + RLS tests in Supabase, create private R2 bucket `homigo-care-private-files`, set Worker secrets, verify `/api/health`, add GitHub backup secrets).
- **Phase 2 (Public Website from PDF v2.0 + HTML v14/v14-1 — zero emojis)**: Wait for user confirmation after connecting keys.
- **Legal Review**: Replace draft Terms/Privacy text (`draft-v1.0`) with lawyer-approved legal copy before launch.

## Bugs / Notes
- `hooks/use-mobile.ts` (untouched starter template file) reports 1 pre-existing `react-hooks/set-state-in-effect` ESLint error; `next.config.ts` skips ESLint during production builds.
- Next.js emits a harmless dev warning about `metadataBase` not set for OpenGraph URLs (`http://localhost:3000` fallback); can be set once the final Cloudflare domain is live.
- Live hardware tests (real microphone recording for Voice Notes & real camera capture for CNIC) require testing on a physical phone/browser over HTTPS.
