# HOMIGO CARE — Complete Feature Comparison Report
**PDF v2.0 (64 pages) + HTML v14 Prototype vs Existing Phases 1–4 Repo (`/` Next.js & `/HTML/`)**

> **Honesty Rule**: Every count below compares the **actual implemented code** in our current Phases 1–4 apps (offline `localStorage` + `IndexedDB`) against the **full requirements** in the 64-page PDF v2.0 and HTML v14 prototype. Nothing planned or client-only is falsely counted as production-complete.

---

## Summary Counts (Feature Domains & Capabilities)

| Status | Count | Meaning |
|---|---:|---|
| **Already Built (Offline/Local Match)** | **14** | Working core feature exists in both `/` Next.js and `/HTML/` (though currently client-side only — needs backend migration for production) |
| **Partial / Needs Upgrade** | **16** | Basic version exists in our Phases 1–4 apps, but PDF v2.0 or HTML v14 requires significantly deeper rules, roles, templates, or security |
| **Brand New (Not Yet Built)** | **32** | Completely absent from our existing Phases 1–4 apps |
| **TOTAL TRACKED FEATURES** | **62** | Full ecosystem across PDF v2.0 (209 logical screens) + HTML v14 prototype |

> **Screen-level math**: Our current Phases 1–4 apps cover roughly **~20–25 screen equivalents** (all browser-side local demo storage). The PDF v2.0 specifies **209 logical screens** (`192` expanded in Appendix E), meaning **~184+ screen workflows** are either missing or require major expansion + a real backend.

---

## 1. Already Built (14 Features — Working Locally in Phases 1–4)
1. Brand identity foundation (`HOMIGO CARE` — *"Because Care Begins at Home"*)
2. Bilingual English (LTR) + Urdu (RTL) language switching with persisted preference
3. Light & Dark theme support + Typography Studio (6 EN / 6 UR fonts, 3 text scales)
4. Responsive web design across mobile (`390px`), tablet, and desktop (`1440px`)
5. Local Auth Shell (Sign up, Login, Demo OTP flow, Recovery code, Admin first-run setup)
6. Zero-fake Dashboard counters (`0` fake metrics; counts come from real local records)
7. Patient Intake profile + CNIC Front/Back upload & preview (`IndexedDB`)
8. Provider Search, filtering (specialty/city/visit type), booking form & live ETA recalc
9. Local Patient ↔ Provider Chat thread (text, image, voice-note fallback)
10. 3D Health Passport card + offline scannable QR code + print stylesheet
11. Bilingual Offline Care Helper (basic guidance + Rescue 1122 urgent alert)
12. Provider Credentials (`PMDC`/`PNC` number, specialty, bio, `IndexedDB` license copy)
13. Provider Services, visit modes (`home/clinic/video`), PKR fees, schedule, incoming bookings & visit notes
14. Basic Admin Console (provider approve/reject w/ license preview, manual payment proof verify/reject, editable fee/trial rules, live EN/UR Policy CMS, role guides, audit log, secret-free JSON backup export)

---

## 2. Partial / Needs Major Upgrade (16 Features)
| # | Feature | What Exists Today (Phases 1–4) | What PDF v2.0 / HTML v14 Adds |
|---|---|---|---|
| 1 | **Brand Palette & Design Tokens** | `#0B5764` / `#32A6B8` / `#FB7A51` | PDF v2.0 §3.2 mandates `#065664`, `#0A3F44`, `#0D8C93`, `#27B3BC`, `#FF7D43`, `#FEB83C`, `Poppins` + `Inter` + `Noto Nastaliq Urdu` |
| 2 | **Public Website (`PUB-01..27`)** | 1 single landing page + Security/Guide modals | **27 distinct CMS-managed pages** (`/about`, `/our-mission`, `/how-it-works`, 6 `/services/*`, `/professionals`, `/institutions`, `/programmes`, `/opportunities`, `/research`, `/community`, `/events`, `/resources`, `/news`, `/contact`, `/faqs`, `/privacy`, `/terms`, `/accessibility`, `/complaints`) |
| 3 | **Auth & OTP (`AUTH-01..18`)** | Local PIN + demo OTP + recovery code | Real **6-digit server SMS OTP**, resend cooldown, rate limit, lockout, generic non-leaking errors, password reset, MFA for admins, **30-day account deletion cooling-off** |
| 4 | **User Roles & RBAC (§5)** | 4 roles (`patient`, `doctor`, `nurse`, `admin`) | **22+ categories** incl. separate **diploma nurses (`LHV/CMW/CNA`) vs `BSN/Post-RN`**, students, allied health, pharmacists, lab/pharmacy/equipment/hospital staff, volunteers, mentors, researchers, zone leads, **7+ scoped admin roles** (max 2 active Super Admins) |
| 5 | **Health Passport (`PAT-22..30`)** | Basic local card + offline QR | Granular **PIN/step-up access grants** (by data category, duration, booking) + **full Health Access Log** + immunisations/lab/Rx/history/vitals/allergies/medications |
| 6 | **Booking Engine (`PAT-07..19`)** | Single booking (`requested/confirmed/completed/cancelled`) | **13-state machine**, Instant/Scheduled/Recurring/Online/Emergency, **Combined multi-service parent bookings**, **10-min acceptance window**, **3-reject re-routing**, visit start/end OTP |
| 7 | **Tracking & Live GPS (`PAT-18`)** | Static ETA estimate only | Consent-only **live GPS tracking** with **stale-location indicator + timestamp** (never fabricated) |
| 8 | **Provider Pre-Accept Privacy (`PRO-13`)** | Shows full booking info immediately | **Privacy-minimised card pre-accept** (approx area, fee, non-identifying summary); full address unlocked only after accept |
| 9 | **Clinical Notes & Templates (`PRO-20`)** | Basic free-text note + follow-up days | **Structured Nurse vs Doctor templates**, vitals form, visit checklist, **digital signature**, **append-only amendments** (no silent overwrite) |
| 10 | **Payments & Proofs (`PAT-15`, `PRO-24..25`)** | Manual offline JazzCash/EasyPaisa/Bank screenshot review | Live verified gateways, **append-only Patient Wallet**, downloadable itemised invoices, payout requests, **versioned commission engine** (resolving 10%/15%/8% conflicts) |
| 11 | **Professional Onboarding / Vault (`PRO-03..06`)** | 1 license image in `IndexedDB` | **Mandatory CV for ALL**, full **Document Vault** (versioning, expiry, MIME sniffing, virus scan, signed URLs, watermark), side-by-side reviewer desk |
| 12 | **Admin Verification & Audit (`ADM-06..09`, `ADM-28`)** | Single approval queue + local audit array | Multi-stage **Application Lifecycle (12 states)**, completeness/identity/credential desks, fraud escalation, appeals by a *different* reviewer, immutable server audit log |
| 13 | **Emergency / Rescue (`PAT-30`, `ADM-19`)** | Rescue 1122 text alert in Care Helper | Full **User SOS**, **Pro SOS + optional geofencing** (`200m` safe / `500m` breach / `10m` signal loss), **Admin Emergency Console** |
| 14 | **Reviews & Ratings (`PAT-21`, `PRO-26`)** | None inside booking completion | Completed-booking **multi-axis ratings**, moderation, replies, internal pro safety ratings |
| 15 | **Policy / Content CMS (`ADM-25`)** | 4 editable EN/UR policy strings | Full **CMS** (draft/review/publish/schedule/unpublish/rollback, SEO fields, menus, hero, articles, FAQs, announcements) |
| 16 | **AI / Care Helper (§18)** | Rule-based offline EN/UR helper | Governed **AI Helper** (approved content only), pro clinical **drafting** (human sign-off), **OCR prefill only**, fraud anomaly flags, AI audit log & override |

---

## 3. Brand New Features — Not Yet Built (32 Features)

### A. Brand New from PDF v2.0 (24 Major Modules)
1. **Family Manager & Linked Profiles** (`PAT-09`, `PAT-31`) — `<12` guardian, `12–20` age-appropriate, `21+` self-managed rules, separate health records & consents
2. **Student 1-Minute Intro Video + Top 3 Academic Achievements** (§6.4, §26.1) — **STUDENT APPLICANTS ONLY**, private reviewer-only video
3. **Assessment & Examination Engine** (`PRO-07..10`, `ADM-10..11`) — Student **5 compulsory stages, 7/10 pass, 7-day wait retake restarts all 5**; separate nurse track; doctors NOT in MCQ; server timer & immutable snapshots
4. **Appeals & Reconsideration Workflow** (§7.4) — Reviewed by a different authorised officer
5. **Digital Membership Card + Public Privacy-Safe QR Verification** (`COM-03..04`) — Never leaks CNIC/phone/address/health data
6. **Opt-in Member Directory & Public Profiles** (`COM-05..06`, `ADM-13`)
7. **Community Feed, Posts, Comments, Reactions & Moderation** (`COM-07..10`, `COM-16`, `ADM-14`)
8. **Role-Based Community Groups & Group Admin** (`COM-11..14`)
9. **Private Direct Messages (DMs) w/ Block, Report & Rate Limits** (`COM-15`)
10. **Events, Waitlists, Calendar & Browser Live Sessions** (`COM-17..20`)
11. **Programmes & Cohorts w/ Attendance & Certificates** (`COM-21..24`, `ADM-15`)
12. **Opportunities & Careers Portal + Application Tracker** (`COM-25..28` / `COM-29..32`)
13. **Mentorship & Volunteering Matching** (`COM-21..22` / `COM-25..26`)
14. **Research Projects & Resource Library** (`COM-23..24` / `COM-27..28`)
15. **Supply Pre-Request & Receipt Upload Flow** (`PAT-13`, `PRO-21..22`) — Itemised separately from pro fee
16. **Lab Partner Multi-Tenant Portal** (`PAR-01..08`) — Orders, sample status, versioned lab reports
17. **Pharmacy Partner Multi-Tenant Portal** (`PAR-01..08`) — Stock, Rx check, substitution, barcode/interaction assist
18. **Equipment Rental Partner Portal** (`PAR-01..08`) — Deposit, maintenance, damage report, optional IoT telemetry
19. **Hospital / Institutional Supply Portal** (`INS-01..13`) — Staff scheduler, assisted registration, **standard supply packs** (C-section, ICU central-line, normal delivery, surgical, ortho, emergency)
20. **Zones & Regional Hierarchy** (`ADM-16` / `ADM-19`) — `country → province → city → district → zone → sub-zone`
21. **Leadership & Elections System** (`ADM-17` / `ADM-20..21`) — Nominations, voter roll, **secret ballot, tamper-evident tally**, appeals
22. **Double-Entry Ledger, Refunds & Disputes** (`PAT-39`, `ADM-22..24`) — Balanced accounting, linked refund entries (never mutate original payment)
23. **Priority Notification Engine & Support Ticketing** (`PAT-35/37`, `PRO-28/30`, `ADM-26`) — P1/P2/P3, quiet hours, 30-day retention, SLA tickets
24. **Production Backend Infrastructure** (§19–§22) — Next.js SSR + Node.js (NestJS/Express TS) API + **PostgreSQL (70+ tables)** + **Redis** + private **S3 storage** + malware scan + OpenAPI + WebSocket/SSE + Feature Flags + Backups/PITR

### B. Brand New Interactive Experiences from HTML v14 Prototype (8 Features — MUST Use Real Lucide Icons, Zero Emojis!)
25. **Hero 6-Node Interactive Role Orbit Network** (Nurse, Doctor, Allied Health, Student, Pharmacist, Care Support) — selecting adapts page messaging
26. **Interactive Story Game ("One week in your shoes")** — 4 role-adapted moments incl. Fri timed "Catch 5 opportunities" mini-game & Sat "Build a care team" (3+ professions meter)
27. **Personalized Shareable Canvas Community Card** (720×900 PNG download/share showing top 2 priorities)
28. **4x 3D Flip Cards** (`Connect`, `Learn`, `Discover`, `Contribute`) + **4 Promise Pills** opening detail sheets (`Patient privacy`, `Credential review`, `Respect`, `Clear role boundaries`)
29. **6-Pathway Drawer Sheets** with 3 tabs (`Who it's for`, interactive `What to prepare` checklist w/ `X of Y ready`, `What's inside`)
30. **Interactive "Step Inside the Community" Preview** (6 tabs: `Feed`, `Circles`, `Mentorship`, `Events`, `Resources`, `My profile` w/ local toggles & replies)
31. **Opportunities Filter Carousel w/ Bookmarks** (7 categories + `All` + `Saved`)
32. **3-Step Dynamic Application Preview Form** (shows Nursing qualification route for nursing only; Top 3 academic achievements + 1-min video for **student only**)

---

## 4. Recommended Architecture for the Separate New Folder (`/homigo-web-v2/`)
> **Rule**: Do **NOT** modify existing Phases 1–4 apps (`/` and `/HTML/`). Build the new system in its **own separate folder** using the latest modern stack with **real `lucide-react` SVG icons and ZERO Unicode emojis** (`45` emojis in HTML v14 will be 100% replaced).

- **Proposed Folder**: `/homigo-web-v2/` (independent `package.json`, own tokens from **PDF v2.0 §3.2**: `#065664`, `#0A3F44`, `#0D8C93`, `#27B3BC`, `#FF7D43`, `#FEB83C`)
- **Stack**: **Next.js 15+ (App Router) + React 19 + TypeScript + Tailwind CSS v4 + Motion + `lucide-react` icons** (zero emojis) + clean modular routes matching §4 sitemap + ready-to-wire API/Postgres schema layer
- **Recommended First Vertical Slice** (awaiting user approval):
  - **Option A — Public Website + Interactive Community Showcase (No Backend Needed Yet)**: All key `PUB` pages + 6 Pathways w/ interactive orbit, 4-moment story, Canvas card, flip cards, 6-tab community preview, opportunities carousel, 3-step dynamic application form (Student-only 1-min video + Nurse diploma vs BSN!) — **100% real Lucide icons, zero emojis, PDF v2.0 palette, EN/UR RTL + Light/Dark**.
  - **Option B — Full Multi-Portal Web App Architecture (with DB/Auth Setup)**: Start from Slice 1 Foundation (§29.1) with real authentication, database schema, RBAC, and admin MFA — requires picking backend (PostgreSQL/Cloud SQL or Firebase Firestore).
