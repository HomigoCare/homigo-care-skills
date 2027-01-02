# PROJECT_OVERVIEW.md — HOMIGO CARE

> **Maqsad:** Ye report kisi doosre AI ya architect ko dene ke liye tayyar ki gayi hai taake wo **database, backend services, storage aur andazan kharcha** tajweez kar sake.
> **Sachaai ka usool:** Is report mein **maujooda code** (offline browser apps) aur **planned spec** (PDF v2.0 + HTML v14) ko saaf alag alag likha gaya hai. Jahan koi maloomat code ya docs mein tay nahi hai wahan **`maloom nahi`** likha gaya hai, aur har andaze ko saaf **`[Andaza]`** mark kiya gaya hai.
> **Security:** Is file mein koi API key, password, secret ya kisi asli user ka data shamil **nahi** hai.
> **Tarikh-e-Jaiza:** 1 January 2027.

---

## 1. Website ka Idea

- **Brand Name:** `HOMIGO CARE`
- **Tagline:** *"Because Care Begins at Home"*
- **Asal Scope (PDF v2.0 §1.1, pages 1–2):** **Sirf aik responsive website** (mobile, tablet aur desktop browsers mein chalne wali). Koi native Android app, koi native iOS app, koi React Native ya Flutter app aur koi App Store deliverable scope mein **nahi** hai.
- **Website kya hai:** Aik **dual-language (English LTR + Urdu RTL, Light + Dark)** family-centred healthcare aur professional community platform. Initial target market **Islamabad & Rawalpindi, Pakistan** hai (admin panel se naye shehar/zones add karne ka plan hai).
- **Kis ke liye hai:**
  - **Maujooda code (4 roles):** Patients, Doctors, Nurses, aur Admin.
  - **Planned spec (22+ roles/categories):** Public visitors, Patients, Family caregivers/guardians, Healthcare Students, Diploma Nurses (`LHV`, `CMW`, `CNA` — RN se alag), `BSN / Post-RN` Nurses, Doctors, Allied Health, Pharmacists, Lab/Pharmacy/Equipment partner staff, Institutional/Hospital representatives, Volunteers, Mentors, Researchers, Programme Coordinators, aur scoped Admin roles (max 2 active Super Admins).
- **User is par kya kya karega:**
  - **Maujooda code (Offline Browser Demo):** Account banana (local PIN + demo OTP), Patient Health Intake + CNIC upload, Doctor/Nurse search & booking (home/clinic/video), local chat (text/image/voice), 3D Health Passport + offline QR, Care Helper (Rescue 1122 alert), Doctor/Nurse `PMDC`/`PNC` credentials, fees/schedule, manual payment proof upload, bookings/visit notes, aur Admin approval/policy/fee/audit console.
  - **Planned spec (Full Ecosystem):** 27 CMS public pages, real SMS OTP + Admin MFA, family linked accounts, Health Passport granular access grants + logs, 13-state booking machine + live GPS + supply pre-request, Wallet/double-entry ledger, Student-only 1-min video + 5-stage exam engine, Community feed/groups/DMs/events/programmes/opportunities/research/mentorship, Lab/Pharmacy/Equipment/Hospital multi-tenant portals, Zones & Elections, Emergency SOS + geofencing, aur governed AI assistance.

---

## 2. Tamam Pages aur Features ki List

> **Status tags:**
> - **Ban chuka (Local/Offline)** = Asli UI aur logic code mein maujood aur test shuda hai, magar sirf browser (`localStorage` + `IndexedDB`) par chalta hai — real server/DB nahi hai.
> - **Adhoora** = Buniyadi version maujood hai, magar PDF v2.0 / production requirements ke mutabiq backend, security ya extra screens baqi hain.
> - **Planned** = Sirf `/specs_extracted/` (64-page PDF v2.0 ya HTML v14) mein likha hai; code mein abhi mojood **nahi** hai.

### A. Maujooda Code (`/` Next.js 15 aur `/HTML/` Standalone Web App)

| Feature / Workspace | Status | Tafseel |
|---|---|---|
| Public Landing Shell (`/`), Splash, Onboarding, Role Gate | Ban chuka (Local/Offline) | Dono apps mein 1 landing page; PDF ke **27 alag `PUB-*` routes** abhi planned hain |
| EN (LTR) / UR (RTL) + Light / Dark + Typography Studio | Ban chuka (Local/Offline) | 6 EN fonts, 6 UR fonts, 3 text scales |
| Auth (Signup, Login, Demo OTP, Recovery Code, Admin First-Run) | Adhoora | Real SHA-256 PIN hashing local mein hai; **real SMS OTP, server session, reset password, Admin MFA aur 30-day deletion** baqi hain |
| Patient Intake + CNIC Front/Back Upload | Adhoora | Form + `IndexedDB` preview (max 5 MB image) maujood hai; **server encryption, cloud storage, virus scan** baqi hain |
| Provider Search, Filter, Voice Search, Booking & ETA | Adhoora | Home/Clinic/Video booking + ETA calculation; **13-state machine, combined bookings, 10-min accept window, 3-reject routing, GPS tracking** planned hain |
| Patient ↔ Provider Chat (Text / Image / Voice Note) | Adhoora | Local thread + `IndexedDB` media; **real-time WebSocket/SSE sync aur multi-device delivery** baqi hain |
| 3D Health Passport + Offline QR + Print | Adhoora | Card + offline QR + print CSS; **granular PIN access grants aur health access log** planned hain |
| Bilingual Offline Care Helper | Adhoora | Rule-based offline text + Rescue 1122 urgent alert; **real AI model / governed AI helper** abhi integrated nahi |
| Doctor / Nurse Credentials (`PMDC` / `PNC`) & License Upload | Adhoora | Form + `IndexedDB` license copy; **mandatory CV for all, full Document Vault, side-by-side reviewer desk** planned hain |
| Doctor / Nurse Services, Fees, Schedule, Availability | Ban chuka (Local/Offline) | `home/clinic/video` toggles, PKR fees, working days/slots, `acceptingBookings` switch |
| Doctor / Nurse Fee Proof Submission (JazzCash / EasyPaisa / Bank) | Adhoora | Offline test screenshot upload + TID; **live verified payment gateways, payouts, ledger, refunds** planned hain |
| Provider Incoming Requests + Confirm/Complete/Cancel + Visit Notes | Adhoora | Basic free-text note + follow-up days; **structured Nurse/Doctor templates, digital signature, append-only amendments** planned hain |
| Admin Console (Approvals, Payments, Fees, Bilingual Policy CMS, Guides, Audit Log, Safe JSON Export) | Adhoora | Local working UI + secret-free JSON backup; **max 2 Super Admins, 7+ scoped admin roles, MFA, immutable server audit log** planned hain |
| Public Footer Live Policies Sync | Ban chuka (Local/Offline) | Admin CMS se edit ki gayi EN/UR policies public Security modal mein live dikhti hain |

### B. Sirf Planned Features (Code Mein Mojood Nahi — PDF v2.0 + HTML v14)

- **PDF v2.0 (64 pages — §25 mein 209 logical screens, Appendix E mein 192 detailed specs; 17-screen discrepancy PDF ke andar hai):**
  - `PUB-01..27` (**27 CMS public pages**): About, Mission, How It Works, 6 Service detail pages, Professionals, Eligibility, Institutions, Programmes, Opportunities, Research, Community, Events, Resources, News, Contact, FAQs, Privacy, Terms, Accessibility, Complaints. — **Planned**
  - `AUTH-01..18`: Real SMS OTP, resend/lockout, forgot/reset password, consent review, multi-step onboarding, session expired, suspended, 30-day account deletion. — **Planned**
  - Family Manager (`PAT-09`, `PAT-31`): `<12` guardian, `12–20` age-appropriate, `21+` self-managed rules. — **Planned**
  - Student-only 1-min intro video + Top 3 academic achievements (§6.4, §26.1). — **Planned**
  - Assessment & Examination Engine (`PRO-07..10`, `ADM-10..11`): Student 5 compulsory stages (7/10 pass, 7-day retake restart all 5), separate nurse track, doctors excluded from MCQ by default, server timer. — **Planned**
  - Appeals & Reconsideration workflow (reviewed by a *different* officer). — **Planned**
  - Supply Pre-Request & Receipt Upload (`PAT-13`, `PRO-21..22`). — **Planned**
  - Patient Wallet (append-only ledger), Itemised Invoices, Reviews & Ratings, Referrals (e.g. PKR 300 configurable), Disputes & Refunds (`PAT-21`, `PAT-32..34`, `PAT-39`, `ADM-22..24`). — **Planned**
  - Digital Membership Card & Public Privacy-Safe QR Verification (`COM-03..04`). — **Planned**
  - Opt-in Member Directory, Community Feed, Posts, Comments, Reactions, Role-based Groups, Moderation, Private DMs (`COM-05..16`). — **Planned**
  - Events, Waitlists, Live Sessions, Programmes/Cohorts, Opportunities/Careers Portal + Tracker, Mentorship, Volunteering, Research Projects & Library (`COM-17..32`). — **Planned**
  - Multi-tenant Partner & Hospital Portals (`INS-01..13`, `PAR-01..10`): Lab orders/versioned reports, Pharmacy Rx/substitution/barcode assist, Equipment rental/deposit/IoT telemetry, Hospital staff scheduler & supply packs (C-section, ICU central-line, normal delivery, surgical, ortho, emergency). — **Planned**
  - Zones hierarchy (`country → province → city → district → zone → sub-zone`) & Leadership/Elections (secret ballot, tamper-evident tally) (`ADM-16..17` / `ADM-19..21`). — **Planned**
  - Priority Notifications (`P1/P2/P3`, quiet hours, 30-day history, SMS/WhatsApp/Email/browser push) & SLA Support Tickets. — **Planned**
  - Emergency SOS & Pro Geofencing (`200m` safe / `500m` breach / `10m` signal loss configurable) + Admin Emergency Console (`ADM-19`). — **Planned**
  - Governed AI layer (public helper, clinical drafting, OCR prefill only, anomaly flags, audit/override). — **Planned**
- **HTML v14 Interactive Prototype (Sirf Design Reference — Code Mein Mojood Nahi, 45 Unicode emojis ko `lucide-react` se replace karna hai):**
  - Hero 6-node interactive role orbit, 4-moment Story Game ("One week in your shoes") + 720×900 Canvas PNG card, 4x 3D flip cards + 4 promise pills, 6-pathway drawers with checklist, 6-tab Community Preview, 7-category Opportunities Carousel w/ bookmarks, 3-step dynamic Application Preview Form. — **Planned**

---

## 3. Tech Stack

### A. Maujooda Code (Asal Installed Stack)
- **Root App (`/`):**
  - **Frontend:** Next.js `15.4.9` (App Router), React `19.2.1`, TypeScript `5.9.3`, Tailwind CSS `v4` (`@tailwindcss/postcss`, `@tailwindcss/typography`, `tw-animate-css`), `motion` `12.23.24`, `lucide-react` `0.553.0`, `clsx`, `tailwind-merge`, `class-variance-authority`, `@hookform/resolvers`.
  - **Fonts:** `next/font/google` (`Manrope`, `IBM Plex Sans`, `Noto Nastaliq Urdu`, `IBM Plex Sans Arabic`).
  - **Backend:** **Koi backend nahi.** `app/api/` folder mojood **nahi** hai (`app/` mein sirf `globals.css`, `layout.tsx`, `page.tsx` hain).
  - **Testing:** `node:test` unit tests (Next.js TS: 26 tests, HTML `.mjs`: 16 tests — kul 42 pass reported in `PROJECT.md`).
  - **Dev Dependencies:** `eslint` `9.39.1`, `eslint-config-next` `16.0.8`, `firebase-tools` `15.0.0` (sirf CLI devDep — app code mein use nahi ho raha).
  - **Installed Magar Unused:** `@google/genai` `2.4.0` (`package.json` mein installed hai, magar `app/`, `components/`, `lib/` mein kahin import/call nahi ho raha).
- **Standalone HTML App (`/HTML/`):**
  - Vanilla HTML5 + CSS3 + ES Modules JS (no build step, Google Fonts CDN links, custom SVG `icons.js`, offline `qr.js`).
- **Hosting (Configured Files):**
  - Root Next.js: **Cloudflare Workers Static Assets** (`wrangler.toml`, `output: 'export'` via `npm run build:cf` → `./out`, `public/_headers`).
  - `/HTML/`: **GitHub Pages** (`.github/workflows/deploy-html.yml`).
  - *Note:* Production domain ka final live URL / traffic volume abhi **`maloom nahi`**.

### B. Planned Tech Stack (PDF v2.0 §19)
- **Frontend:** Next.js + TypeScript (SSR public pages SEO ke liye + client workspace modules).
- **Backend:** Node.js (`NestJS` ya `Express` with TypeScript), REST + OpenAPI, WebSocket/SSE realtime updates ke liye.
- **Database:** **PostgreSQL** (70+ relational tables) + **Redis** (rate limits, queues, cache).
- **File Storage:** Private **S3-compatible** encrypted object storage (short-lived signed URLs + malware scanning).
- **Final Hosting / Cloud Region:** **`maloom nahi`** (owner decision required — PDF §30.2).

---

## 4. Database — Kahan Use Ho Raha Hai aur Kahan Hoga

### A. Maujooda Code (100% Browser Local — Koi Real Database Nahi)

#### `localStorage` Keys
- **Next.js (`/`):**
  - `homigo_next_users_v1` — `LocalUser[]`: `{ id, role, status, name, phone, displayPhone, email, city, salt, pinHash, recoveryCode, createdAt }`
  - `homigo_next_session_v1` — `Session`: `{ userId, role, startedAt }`
  - `homigo_next_prefs_v1` — `Prefs`: `{ lang, theme, fontEn, fontUr, fontScale }`
  - `homigo_next_intakes_v1` — `Record<userId, PatientIntake>`: `{ userId, passportId, trialStartedAt, bloodGroup, age, gender, cnic, allergies, conditions, medications, emergencyPhone, address, cnicFrontId, cnicBackId, updatedAt }`
  - `homigo_next_bookings_v1` — `CareBooking[]`: `{ id, patientId, patientName, providerId, providerName, providerRole, city, visitType, date, slot, address, notes, etaMinutes, status, createdAt }`
  - `homigo_next_messages_v1` — `ChatMessage[]`: `{ id, threadId, senderId, senderRole, senderName, kind, text, mediaId?, mediaMime?, mediaDurationSec?, createdAt }`
  - `homigo_next_assistant_v1` — `Record<userId, AssistantEntry[]>`: `{ id, role, text, isUrgent?, createdAt }` (max last 40 per user)
  - `homigo_next_providers_v1` — `Record<userId, ProviderProfile>`: `{ userId, role, licenseAuthority, licenseNumber, specialty, experienceYears, coverageArea, bio, licenseDocId, enabledModes, fees, workingDays, workingSlots, acceptingBookings, verificationStatus, updatedAt }`
  - `homigo_next_payments_v1` — `PaymentSubmission[]`: `{ id, providerId, providerName, role, amountPkr, method, senderAccount, transactionId, receiptDocId, status, createdAt }`
  - `homigo_next_visit_notes_v1` — `VisitNoteEntry[]`: `{ id, bookingId, providerId, patientId, patientName, note, followUpDays, createdAt }`
  - `homigo_next_fee_config_v1` — `FeeConfig`: `{ doctorOnboardingPkr, nurseOnboardingPkr, patientTrialDays, platformCommissionPct, updatedAt }`
  - `homigo_next_policies_v1` — `PolicyEntry[]`: `{ key, titleEn, titleUr, bodyEn, bodyUr, updatedAt }`
  - `homigo_next_audit_v1` — `AuditEntry[]`: `{ id, actorId, actorName, action, target, detail, createdAt }` (capped at 120 entries)
- **HTML App (`/HTML/`):** Bilkul same structure `homigo_care_*_v1` keys ke sath (`users`, `session`, `prefs`, `audit`, `intakes`, `bookings`, `messages`, `assistant`, `providers`, `payments`, `visit_notes`, `fee_config`, `policies`).

#### `IndexedDB` Stores (Binary Files Local)
- Next.js DB: `homigo_next_files_v1` (objectStore: `files`, keyPath: `id`)
- HTML DB: `homigo_care_files_v1` (objectStore: `files`, keyPath: `id`)
- Schema: `{ id, mime, name, size, blob, createdAt }` (used for CNIC front/back, license copy, payment receipt, chat images, voice notes).

#### Maujooda Relations (Logical IDs)
- `PatientIntake.userId` → `LocalUser.id`; `cnicFrontId` / `cnicBackId` → `files.id`
- `ProviderProfile.userId` → `LocalUser.id`; `licenseDocId` → `files.id`
- `CareBooking.patientId` & `providerId` → `LocalUser.id`
- `ChatMessage.threadId` → booking/patient-provider thread; `mediaId` → `files.id`
- `PaymentSubmission.providerId` → `LocalUser.id`; `receiptDocId` → `files.id`
- `VisitNoteEntry.bookingId` → `CareBooking.id`; `patientId` & `providerId` → `LocalUser.id`

### B. Planned Database Schema (PDF v2.0 §20 — 70+ Relational Tables)
1. **Identity & Access (15+ tables):** `users`, `user_roles`, `roles`, `permissions`, `role_permissions`, `sessions`, `mfa_methods`, `otp_challenges`, `consents`, `audit_events`, `profiles`, `addresses`, `emergency_contacts`, `family_relationships`, `guardian_authorisations`
2. **Applications & Credentials (20 tables):** `applications`, `application_answers`, `applicant_achievements`, `applicant_videos`, `documents`, `document_reviews`, `credentials`, `credential_verification_checks`, `employment_records`, `assessments`, `assessment_versions`, `assessment_questions`, `assessment_options`, `assessment_attempts`, `assessment_answers`, `assessment_results`, `appeals`, `membership_records`, `membership_events`, `qr_verification_tokens`
3. **Community & Programmes (20 tables):** `member_directory_settings`, `posts`, `comments`, `reactions`, `groups`, `group_memberships`, `messages`, `message_reports`, `moderation_actions`, `events`, `event_registrations`, `programmes`, `cohorts`, `programme_applications`, `opportunities`, `opportunity_applications`, `research_projects`, `resources`, `mentorship_matches`, `volunteer_assignments`
4. **Healthcare & Partner Domains (29 tables):** `patients`, `patient_family_links`, `health_passports`, `health_conditions`, `allergies`, `medications`, `vitals`, `clinical_documents`, `health_access_grants`, `health_access_logs`, `service_catalogue`, `professionals`, `professional_services`, `availability_slots`, `service_zones`, `bookings`, `booking_items`, `booking_events`, `assignments`, `visit_checklists`, `clinical_notes`, `prescriptions`, `lab_orders`, `lab_results`, `medicine_orders`, `equipment_rentals`, `supply_requests`, `supply_items`, `receipts`
5. **Finance & Communications (22 tables):** `price_rules`, `commission_rules`, `payment_intents`, `payments`, `refunds`, `ledger_accounts`, `ledger_entries`, `wallet_accounts`, `wallet_transactions`, `payouts`, `settlements`, `invoices`, `referral_codes`, `referral_events`, `reward_rules`, `reward_transactions`, `notifications`, `notification_preferences`, `message_templates`, `support_tickets`, `ticket_messages`, `feedback_submissions`

*Key planned rules (§20.6):* Money integer minor units + currency; UTC timestamps; foreign keys; immutable ledger & audit tables; encrypted sensitive identifiers (CNIC).

---

## 5. Backend Kahan Chahiye (Planned — Abhi Koi Backend Nahi Hai)

- **REST APIs / Server Functions (PDF §21):**
  - Identity/Profile: register, login, OTP request/verify, password reset, logout, `/me`, family members, consents
  - Applications & Verification: draft/submit, doc upload signed URLs, reviewer queue, approve/reject/changes/flag, appeals
  - Assessments: fetch questions (NO answer keys to client), server-authoritative timer, submit, result
  - Community/Opportunities: feed posts, comments, reports, groups, events, opportunities apply/track
  - Booking & Services: search, create booking (with idempotency key), accept/reject (10-min timeout), status machine, supply pre-requests
  - Health & Partners: granular Health Passport access grants + access logs, clinical notes, lab/pharmacy/equipment/hospital tenant-isolated APIs
  - Finance & Admin: payment intents, webhook signature verification, double-entry ledger, refunds (never mutate original payment), payouts, audit log, role assignment, CMS
- **Login / Signup:** Phone SMS OTP (default) + email optional + password/Argon2id + MFA for admins + rate limiting + lockout.
- **User Roles (RBAC):** Server-side middleware har API call par permissions check kare (sirf UI button hide karna security nahi). Multi-tenant isolation (`org_id`) partners aur hospitals ke liye.
- **Payments:** JazzCash / EasyPaisa / Bank / Card gateway webhooks + server-side reconciliation.
- **Notifications:** Priority 1/2/3 engine (Inbox, Email, SMS, WhatsApp, Browser Push) + quiet hours + 30-day retention.
- **Realtime Features:** Chat messages, booking status transitions, inbound pro alerts (10-min countdown), optional live GPS coordinates & Emergency SOS console (WebSocket / SSE).
- **Scheduled Jobs / Cron:** OTP/session expiry cleanup, 10-min booking timeout escalation, credential/membership expiry reminders, 30-day account deletion job, automated encrypted backups.

---

## 6. Files / Images / Videos ki Storage

### A. Maujooda Code (Local `IndexedDB` Only)
| File Type | Allowed Format / Limit (Code se verified) | Andaza Size per File `[Andaza]` |
|---|---|---|
| Patient CNIC Front & Back | `image/jpeg`, `image/png`, `image/webp` — max **5 MB** (`MAX_UPLOAD_BYTES`) | 0.4–2.5 MB each (2 files/patient) |
| Doctor/Nurse License Copy | `image/jpeg`, `image/png`, `image/webp` — max **5 MB** | 0.5–3 MB each |
| Payment Receipt Screenshot | `image/jpeg`, `image/png`, `image/webp` — max **5 MB** | 0.2–1.5 MB each |
| Chat Images | `image/jpeg`, `image/png`, `image/webp` — max **5 MB** | 0.3–2 MB each |
| Chat Voice Notes | `audio/webm` (`MediaRecorder`) — hard cap code mein set nahi | 0.1–1.5 MB per 15–60 sec clip |

### B. Planned Uploads (PDF v2.0 + HTML v14 — Cloud Private Object Storage Needed)
| File Type | Format / Limit | Andaza Size per File `[Andaza]` |
|---|---|---|
| **CV / Resume (mandatory for ALL applicants)** | PDF / DOCX | 0.2–3 MB |
| **Student 1-Minute Intro Video (STUDENT ONLY)** | MP4 / WebM (private, reviewer-only) | **10–40 MB** per student |
| Supporting Clinical/Academic Certificates | PDF / Image | 0.5–4 MB each |
| Lab Results / Prescriptions / Medical Reports | PDF / Image (versioned) | 0.3–5 MB each |
| Profile Avatars & CMS Hero Media | WebP / JPEG | 0.1–1 MB (public CDN) |
| Supply Purchase Receipts | Image / PDF | 0.2–2 MB |

- **3-Month Storage Estimate `[Andaza]`:**
  - Pilot (`100` patients, `30` doctors/nurses, `50` students): **~2–5 GB total** (student videos sab se zyada jagah lenge: `50 × 25 MB ≈ 1.25 GB`).
  - Early Growth (`1,000` patients, `150` pros, `300` students): **~15–35 GB total**.
  - Exact traffic/file volume abhi **`maloom nahi`**.

---

## 7. Firebase, Supabase ya Cloud SQL abhi Code Mein Kahan Use Ho Rahe Hain?

- **Firebase:** App code (`app/`, `components/`, `lib/`, `HTML/`) mein **kahi bhi use nahi ho raha**. Koi `firebaseConfig`, Firestore, Firebase Auth ya `firebase-applet-config.json` mojood nahi. Sirf `package.json` `devDependencies` mein `"firebase-tools": "^15.0.0"` maujood hai.
- **Supabase:** **Kahi bhi use nahi ho raha** (zero imports/config).
- **Cloud SQL / PostgreSQL / Drizzle / Prisma:** **Kahi bhi use nahi ho raha** (zero imports/config).
- **Koi aur Database:** **Nahi.** Sirf browser ka `localStorage` + `IndexedDB`.

---

## 8. Tamam External Services aur APIs

| Service / Library | Maujooda Code Mein Status | Free ya Paid? | Notes |
|---|---|---|---|
| **Cloudflare Workers Static Assets** | Configured (`wrangler.toml`, static `./out`) | Free tier available (paid for higher limits/compute) | Hosting configured |
| **GitHub Pages** | Configured (`.github/workflows/deploy-html.yml`) | Free (public repo) | `/HTML/` standalone app |
| **Google Fonts** | Active (`next/font/google` & CDN in `/HTML/index.html`) | Free | EN & UR webfonts |
| **`@google/genai` (Gemini API)** | Installed in `package.json`, `GEMINI_API_KEY` in `.env.example` — **code mein CALL nahi ho raha** | Free limited tier + Paid usage | Exact model/usage abhi decide nahi (`maloom nahi`) |
| **SMS / OTP Provider (Pakistan)** | **Planned (Not integrated)** | **Paid** (per SMS; Pakistan SMS costs depend on vendor) | Exact vendor **`maloom nahi`** |
| **WhatsApp Business API** | **Planned (Not integrated)** | **Paid** (Meta conversation pricing) | Exact vendor **`maloom nahi`** |
| **Email Service (OTP / Notifications)** | **Planned (Not integrated)** | Free limited tier, phir Paid | Exact vendor **`maloom nahi`** |
| **Payment Gateways (JazzCash, EasyPaisa, Card)** | **Planned (Manual offline screenshot only today)** | **Paid** (KYC + per-transaction % fee) | Merchant contracts abhi **`maloom nahi`** |
| **Maps / Live GPS Provider** | **Planned (Not integrated)** | Free limited tier, phir Paid | Exact vendor **`maloom nahi`** |
| **Object Storage (S3 / R2) + Malware Scan** | **Planned (Not integrated)** | Free limited tier (e.g. R2 10GB), phir Paid | Exact vendor **`maloom nahi`** |
| **Live Video / Consultation Room** | **Planned (Not integrated)** | Free limited / Paid per minute | Exact vendor **`maloom nahi`** |
| **OCR / Speech Transcription AI** | **Planned (Not integrated)** | Paid / limited free tier | Exact vendor **`maloom nahi`** |

---

## 9. Andaza: Har User Action par Database Reads/Writes aur API Calls `[Andaza]`

> Ye tamam numbers **architectural andaza** hain (jab real backend banega). Abhi maujooda code mein **0 server API calls** aur **0 remote DB reads/writes** hoti hain kyunke sab local browser mein hai.

| User Action | Andazan API Calls | DB Reads | DB Writes | Notes |
|---|---:|---:|---:|---|
| Public Homepage / Service Page load (SSR/CDN) | 0–1 | 0–3 (cached) | 0 | Static/CDN cache se almost 0 DB hit |
| Sign up + Phone OTP verify | 2–3 | 2–4 | 3–5 | `otp_challenges`, `users`, `consents`, `sessions`, `audit_events` |
| Login (Phone + Password/PIN) | 1 | 2 | 1–2 | Rate-limit check (Redis) + session create + audit |
| Patient Intake save + CNIC 2 images upload | 3–4 | 1–2 | 4–6 | Signed URL gen + `patients` + 2 `documents` + `audit_events` |
| Provider Search & Filter (paginated) | 1 | 1–2 queries (~20 rows) | 0 | Indexed search / Postgres FTS |
| Create Booking (with idempotency key) | 1 | 3–5 | 3–5 | Booking + items + event + notification enqueue |
| Provider Accept / Complete Booking | 1 | 2–3 | 3–4 | Status lock + booking event + notification |
| Send 1 Chat Message (text) | 1 (WS/POST) | 1 | 1–2 | Message row + unread/notification update |
| Send Chat Image / Voice Note | 2 | 1 | 2–3 | Presigned upload URL + message row + doc metadata |
| View Health Passport (with access grant) | 1 | 4–6 | 1 | **Access grant check + `health_access_logs` write** |
| Submit Visit Clinical Note + Signature | 1 | 2 | 2–3 | Append-only note + booking transition + audit |
| Live GPS Ping (active visit, every 15–30s) | 1/ping (~120/hr) | 0–1 | 1 (Redis/DB) | **Redis mein rakhein, Postgres mein har ping write mat karein** |
| Assessment Exam (1 question save / submit) | 1/Q (50 total for 5 stages) | 1 | 1–2 | Server timer + immutable attempt snapshot |
| Admin Approve Provider + Review License | 2–3 | 3–5 | 3–5 | Signed license view + status update + audit + notify |
| Monthly Estimate — `100` active users `[Andaza]` | ~40k–80k req/mo | ~100k–250k reads/mo | ~25k–60k writes/mo | Easy inside legit free tiers (except SMS OTP) |
| Monthly Estimate — `1,000` active users `[Andaza]` | ~400k–800k req/mo | ~1M–2.5M reads/mo | ~250k–600k writes/mo | Free tiers ke qareeb ya upar (especially storage/GPS/realtime) |

---

## 10. Security ke Masle aur Adhoori Cheezen (Launch se Pehle Lazmi Theek Karein)

### A. Maujooda Code ke Asal Security Gaps (Critical for Real Launch)
1. **Browser-only Authentication & Authorization:** Login, roles (`admin`/`doctor`/`nurse`/`patient`), verification status aur payment status sab `localStorage` mein hain — koi bhi user DevTools se apna role ya approval status badal sakta hai. Server-side RBAC laazmi hai.
2. **Weak Password/PIN Hashing:** `lib/auth-core.ts` mein plain salted `SHA-256` (client-side Web Crypto) aur 4–6 digit PIN use ho raha hai — production mein **Argon2id ya bcrypt** + strong password/OTP + MFA laazmi hai.
3. **Demo OTP Client-Side Generate Hota Hai:** Server-verified 6-digit SMS OTP, expiry, attempt cap, resend cooldown aur rate limiting abhi nahi hain.
4. **Unencrypted Sensitive Medical & Identity Data:** CNIC numbers, CNIC images, medical allergies/medications aur license copies device ke `localStorage`/`IndexedDB` mein plain form mein hain. Production mein **TLS + encryption at rest + field-level CNIC encryption + private signed URLs + malware scanning** chahiye.
5. **No CSRF, CSP Nonce, Rate Limiting, or Bot Protection:** Real API routes hone par ye sab zaroori honge.
6. **No Real Audit Immutability:** `homigo_next_audit_v1` max 120 entries tak local mein overwrite/clear ho sakta hai — server par append-only immutable audit log chahiye.
7. **No Automated Server Backups / 30-Day Deletion:** Sirf manual JSON download export hai.

### B. Technical / Compliance Backlog (Non-Critical Demo Notes)
8. **Code Hygiene:** `hooks/use-mobile.ts:14` (starter file) mein 1 pre-existing ESLint error hai; Next.js dev mein `metadataBase` warning aati hai; root folder mein 3 unrelated leftover files (`roznamcha-premium.html`, `raja-web-premium.skill`, `raja-web-skills.zip`) hain.
9. **PDF Internal Discrepancy:** §25 (p.17) mein **209 screens** aur Appendix E (p.22–64) mein **192 screens** hain — architecture lock karte waqt reconcile karein.
10. **Color & Emoji Cleanup:** HTML v14 prototype legacy palette (`#1B6B63 / #F5823A`) aur **45 Unicode emojis** use karta hai — PDF v2.0 palette (`#065664 / #0D8C93 / #FF7D43`) aur real `lucide-react` icons istemal karein.
11. **Legal / Regulatory Readiness (Pakistan — `maloom nahi` / lawyer review pending):** Healthcare data privacy, PMDC/PNMC disclaimers, guardian age policy (`<12 / 12–20 / 21+`), Emergency SOS liability notice, payment contracts aur cross-border hosting rules par qualified legal review launch se pehle laazmi hai.
