# HOMIGO CARE — Day 2 Report & Test Guide (Professionals & Admin)

**Scope:** Doctors (PMDC), Nurses (PNC — Degree & Diploma kept separate), and authorized Admins ONLY. Patient features are intentionally NOT included in Day 2.

---

## 1. What Was Built in Day 2

### Database & RLS (`/supabase/`)
- `migrations/003_day2_professionals_admin.sql`:
  - Extended `document_category` enum with `certificate` and `registration_fee_receipt`.
  - `public.consent_records`: Immutable Terms & Privacy consent log (`user_id`, `policy_slug`, `policy_version`, `accepted`, `accepted_at`, `ip_hash`, `user_agent_summary`).
  - `public.professional_applications`: Doctor & Nurse PMDC/PNC application workflow (`draft`, `submitted`, `under_review`, `changes_requested`, `approved`, `rejected`), `requested_doc_categories`, `admin_note`, and private `internal_reviewer_note`. Includes check constraint ensuring Doctors use `PMDC` and Nurses use `PNC`, plus anti-tampering triggers.
  - `public.registration_fee_payments`: Registration fee receipt proof linked to uploaded `documents` row (`submitted`, `verified`, `rejected`). Anti-tampering trigger blocks applicant self-verification.
  - Draft `terms` and `privacy` policies clearly marked *Draft — Pending Lawyer Review* (`draft-v1.0`).
- `migrations/004_day2_rls.sql`: Enables RLS on all 3 tables; blocks browser from reading `internal_reviewer_note`; routes all mutations and admin views through the Worker for immutable audit logging.
- `tests/day2_rls_test.sql`: Transactional (`BEGIN ... ROLLBACK`) Postgres RLS tests for Day 2 (`Tests 1–5`).

### Cloudflare Worker API (`/backend/worker/`)
- `src/day2-validation.ts`: Pure validation module for consent checkboxes, PMDC/PNC licensing match, fee payment fields, and admin decision reasons/re-upload categories.
- `src/day2-routes.ts` (mounted in `src/index.ts`):
  - `GET /api/day2/policies` — draft Terms & Privacy text + version (`draft-v1.0`).
  - `POST /api/day2/onboarding/consent` — saves immutable `terms` & `privacy` consent rows (version + timestamp) and assigns initial `doctor` / `nurse_degree` / `nurse_diploma` role (never `admin`).
  - `GET /api/day2/professional/me` — applicant's full onboarding state, masked CNIC, uploaded docs, fee payments, and consent history.
  - `POST /api/day2/professional/application` — saves profile & PMDC/PNC application (strictly pending until admin approves).
  - `POST /api/day2/professional/fee-payment` — links verified uploaded receipt doc to fee proof submission.
  - `GET /api/day2/admin/applications` — admin queue (CNIC masked only in list).
  - `GET /api/day2/admin/applications/:userId` — full applicant detail, consents, docs, fee proofs, internal note.
  - `GET /api/day2/admin/cnic/:userId` — authorised admin decrypts full CNIC via Worker with mandatory `X-Access-Purpose` header; writes `admin_cnic_decrypted_view` audit log every time.
  - `POST /api/day2/admin/applications/:userId/decision` — `approved`, `rejected`, or `changes_requested` (with `requested_doc_categories` for re-upload request); syncs `provider_profiles.verification_status`.
  - `POST /api/day2/admin/fee-payments/:paymentId/decision` — marks registration fee receipt `verified` or `rejected`.
  - `GET /api/day2/admin/audit-logs` — reads immutable audit trail.
- Updated `GET /api/files/:id`: supports `?mode=preview` (`inline`) and `?mode=download` (`attachment`) with `Content-Security-Policy: sandbox`, `X-Content-Type-Options: nosniff`, `Cache-Control: private, no-store`, and separate audit log actions (`document_previewed` vs `document_downloaded`).
- Updated `POST /api/files/upload`: accepts `cnic_front`, `cnic_back`, `license_cert`, `cv`, `certificate`, `registration_fee_receipt` (all re-verified for real byte size & magic bytes after R2 upload).

### Web UI (`/app/day2` — Existing `/` & `/HTML/` Untouched)
- `lib/day2-api.ts` — real Supabase Auth + Worker API wrapper (stores token in `sessionStorage` only; zero mock data).
- `components/day2/Day2Workspace.tsx` — email Sign Up (with mandatory Terms & Privacy checkboxes + version `draft-v1.0` + lawyer disclaimer), email Sign In, EN/UR RTL toggle, light/dark mode, honest env-config notice.
- `components/day2/ProfessionalPanel.tsx` — PMDC/PNC application, encrypted CNIC form, 6 required document uploads with preview/download, re-upload highlights, and registration fee proof form.
- `components/day2/AdminReviewPanel.tsx` — queue, applicant full detail, consent proof, authorised CNIC decrypt with purpose field & hide button, inline image/PDF preview & download, fee verification, approve / reject / request re-upload, and live audit log viewer.
- `components/day2/DocumentPreviewModal.tsx` — fetches private Worker files via Bearer token into revocable Blob URLs (never puts JWT in URL query strings).

---

## 2. Automated Verification Results (Honest Status)
- `node --test backend/worker/tests/day1-security.test.mjs backend/worker/tests/day2-professionals-admin.test.mjs`: **9 / 9 PASS**
  - Includes full end-to-end Worker flow: draft policies → consent → PMDC application → encrypted CNIC → all 6 uploads → fee proof → non-admin 403 block → admin queue (masked) → admin full CNIC decrypt → preview (`inline` + `sandbox`) → download (`attachment`) → fee verify → request re-upload → approve → verified all 13 audit log actions!
- `tsc -p backend/worker/tsconfig.json --noEmit`: **0 errors**
- `compile_applet` (Next.js production build incl. `/day2`): **Build succeeded**
- `lint_applet`: **0 errors / 0 warnings** in all Day 1 & Day 2 files (only pre-existing untouched `hooks/use-mobile.ts:14`)
- Secret scan across `supabase/`, `backend/worker/`, `lib/day2-api.ts`, `components/day2/`, `app/day2/`: **Clean** (placeholder text in `.env.example` only)

---

## 3. How to Test Day 2

### A. Quick Local Check (No Cloud Accounts Required)
1. Run `node --test backend/worker/tests/day1-security.test.mjs backend/worker/tests/day2-professionals-admin.test.mjs` — confirm `9 pass, 0 fail`.
2. Open `/day2` in the running preview (`https://ais-dev-l4ffgf6vth4ifmwycbqpmm-43552003336.asia-northeast1.run.app/day2`) — confirm the honest backend-setup notice, Doctor/Nurse signup form, draft Terms & Privacy consent checkboxes (`draft-v1.0`), EN/UR RTL toggle, and light/dark toggle render cleanly.

### B. Live Cloud Test (Once You Connect Supabase + Cloudflare Worker/R2)
1. In your staging Supabase **SQL Editor**, run in order:
   1. `supabase/migrations/001_day1_schema.sql`
   2. `supabase/migrations/002_day1_rls.sql`
   3. `supabase/migrations/003_day2_professionals_admin.sql`
   4. `supabase/migrations/004_day2_rls.sql`
   5. `supabase/seed_fake.sql`
   6. `supabase/tests/rls_test.sql` and `supabase/tests/day2_rls_test.sql` (confirm all `PASS` notices).
2. Configure Worker secrets via `wrangler secret put` (see `backend/worker/.env.example`) and deploy `/backend/worker`.
3. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_WORKER_API_URL` to your frontend environment.
4. On `/day2`:
   - Sign up a test **Doctor** account → confirm signup is blocked until BOTH Terms & Privacy checkboxes are ticked → submit PMDC profile → encrypt a fake CNIC → upload all 6 test files (JPEG/PDF) → submit registration fee proof.
   - Sign in as an **Admin** account (role `'admin'` granted in `public.user_roles`) → open the applicant → confirm consent version/timestamp appears → decrypt full CNIC with a purpose note → preview & download a PDF/image → verify the fee receipt → test `Request Re-upload` and `Approve Provider` → check **Audit Logs** tab to confirm every view, decrypt, preview, download, and decision was logged.

---

## 4. Not Done / Waiting for Approval
- Live Supabase, Cloudflare R2, and email confirmation (Brevo) are not connected in this container yet.
- Legal Terms & Privacy copy is currently marked **draft placeholder (`draft-v1.0`)** — final text must be supplied by a qualified lawyer before public launch.
- Patient features, booking UI, and Day 3+ work have **NOT** been started. Waiting for your approval first.
