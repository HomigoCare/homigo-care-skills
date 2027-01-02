# SYSTEM_COMPARISON_CURRENT_VS_NEW.md — HOMIGO CARE

> **Maqsad:** Aap ki darkhwast ke mutabiq **do bilkul alag datasets**:
> 1. **System A — Jo Pehle Ban Chuka Hai** (`/` Next.js + `/HTML/` Standalone — Phases 1–4)
> 2. **System B — Jo Naya Data Diya Hai** (64-page PDF v2.0 + HTML v14 Interactive Prototype — abhi banaya **nahi** gaya)
>
> Is file se dono systems ka **database, backend, storage aur hosting fark** ek nazar mein saaf dikhta hai. Koi code change nahi kiya gaya.

---

## 1. System A — Jo Pehle Ban Chuka Hai (Phases 1–4, Offline/Local)

| Component | Exact Detail (Verified from Repo) |
|---|---|
| **Folders** | Root `/` (Next.js 15) + `/HTML/` (Vanilla HTML/CSS/JS) |
| **Total Screens/Flows** | ~20–25 screen equivalents (Landing + Auth + Patient + Doctor + Nurse + Admin) |
| **Roles Built** | **4 roles**: `patient`, `doctor`, `nurse`, `admin` |
| **Database** | **Koi SQL/NoSQL server DB nahi.** 100% browser `localStorage`:<br>• Next.js: 13 keys (`homigo_next_*_v1`)<br>• HTML: 13 keys (`homigo_care_*_v1`) |
| **Tables / Collections** | Local JSON keys only: `users`, `session`, `prefs`, `intakes`, `bookings`, `messages`, `assistant`, `providers`, `payments`, `visitNotes`, `feeConfig`, `policies`, `audit` |
| **File Storage** | **Browser `IndexedDB`** (`homigo_next_files_v1` / `homigo_care_files_v1`, objectStore `files`) — max 5 MB JPEG/PNG/WebP + `audio/webm` voice notes |
| **Backend / API** | **KOI backend nahi.** (`app/api/` folder exist nahi karta; 0 REST endpoints; 0 cron jobs; 0 WebSockets) |
| **Authentication** | Local salted `SHA-256` PIN + browser demo OTP + recovery code (no real SMS/Email OTP, no MFA) |
| **Payments** | Manual offline screenshot upload + Admin verify/reject (no live gateway) |
| **Hosting** | Static export: Cloudflare Workers Static Assets (`wrangler.toml`) + GitHub Pages (`.github/workflows/deploy-html.yml`) |
| **External Paid APIs** | **0 active** (`@google/genai` sirf installed hai, call nahi ho raha; `firebase-tools` sirf CLI devDep hai) |
| **Data Loss Risk** | **High** — browser cache/data clear hone ya phone badalne par saara data khatam ho jata hai |
| **Verified Tests** | 42/42 unit tests pass (`16` HTML + `26` Next.js) |

---

## 2. System B — Naya Data (PDF v2.0 64-Page Spec + HTML v14 Prototype — Abhi Bana Nahi Hai)

| Component | Exact Requirement (From `/specs_extracted/`) |
|---|---|
| **Planned Scope** | **Sirf 1 responsive website** (NO Android/iOS/React Native/Flutter app) |
| **Proposed Separate Folder** | `/homigo-web-v2/` (banaya nahi gaya — approval pending) |
| **Total Screens** | **209 logical screens** (§25, p.17) / **192 detailed specs** (Appendix E, p.22–64 — 17-screen PDF internal discrepancy) |
| **Roles Required** | **22+ distinct categories**: Public, Patient, Family/Guardian, Student, **Diploma Nurse (`LHV/CMW/CNA`)**, **`BSN/Post-RN` Nurse**, Doctor, Allied Health, Pharmacist, Lab/Pharmacy/Equipment/Hospital partner staff, Volunteer, Mentor, Researcher, Coordinator, **7+ scoped Admin roles** (max 2 Super Admins) |
| **Database Required** | **PostgreSQL (70+ relational tables)** + **Redis** (rate limits, queues, cache, live GPS cache) |
| **DB Domains (PDF §20)** | 1. Identity & Access (`15+` tables)<br>2. Applications & Credentials (`20` tables, incl. `applicant_videos`, `assessments`, `appeals`)<br>3. Community & Programmes (`20` tables: `posts`, `groups`, `messages`, `events`, `programmes`, `opportunities`, `research_projects`)<br>4. Healthcare & Partner Domains (`29` tables: `health_passports`, `health_access_grants`, `health_access_logs`, `bookings`, `clinical_notes`, `lab_orders`, `medicine_orders`, `equipment_rentals`, `supply_requests`)<br>5. Finance & Comms (`22` tables: `price_rules`, `commission_rules`, `ledger_accounts`, `ledger_entries`, `refunds`, `payouts`, `support_tickets`, `notifications`) |
| **Backend Required (PDF §19 & §21)** | Modular **Node.js (`NestJS` or `Express` + TypeScript)** ya **Cloudflare Workers** (MVP ke liye) + REST API + OpenAPI docs + WebSocket/SSE realtime + cron workers + strict server-side RBAC + **multi-tenant isolation (`org_id`)** |
| **File Storage Required** | **Private S3-compatible / Cloudflare R2** encrypted storage + short-lived signed URLs + watermarks + MIME/signature validation + malware scanning<br>• **New uploads:** Mandatory CV (ALL applicants), **1-min Student Intro Video (STUDENT ONLY, ~10–40 MB)**, Lab report versions, supply receipts, CMS hero media |
| **Authentication Required** | Real **6-digit SMS OTP** (default in PDF) + optional Email OTP + **Argon2id/bcrypt** passwords + **Admin MFA** + step-up auth for CNIC/finance/exports + **30-day account deletion cooling-off** |
| **Payments & Finance** | Live verified gateways (**JazzCash / EasyPaisa / Card / Bank**) + webhook signature check + **Double-entry balanced ledger** + versioned commission engine + append-only wallet + linked refunds (never mutate original payment) |
| **External Services Needed** | SMS vendor (Pakistan), WhatsApp API, Email service (Brevo/Resend), Payment gateways, Maps/GPS, Live video rooms, Malware scanner, Optional AI (OCR/clinical drafting — human review mandatory) |
| **HTML v14 Extras (UI Only)** | 6-node Hero Orbit, 4-moment Story Game + 720×900 Canvas card, 4 flip cards + 4 promise pills, 6-pathway drawers, 6-tab community preview, 7-category opportunities carousel, 3-step dynamic form *(45 emojis → replace with `lucide-react` real icons!)* |
| **Authoritative Brand Palette** | Deep Teal `#065664`, Dark Teal `#0A3F44`, Teal `#0D8C93`, Turquoise `#27B3BC`, Orange `#FF7D43`, Gold `#FEB83C` *(HTML v14 ka `#1B6B63 / #F5823A` PDF mein **legacy** hai)* |

---

## 3. Ek Nazar Mein Seedha Fark (Old Built vs New Planned)

| Pehlu | Pehle Bana Hua (System A) | Naya PDF + HTML (System B) |
|---|---|---|
| **Database** | Browser `localStorage` (13 keys) | **PostgreSQL (70+ tables) + Redis** *(ya MVP mein Supabase Postgres)* |
| **File Storage** | Browser `IndexedDB` | **Private Cloudflare R2 / S3** (signed URLs + malware scan) |
| **Backend** | **0 server code** | **Modular API + RBAC + Realtime + Cron** |
| **Screens** | ~20–25 local screens | **209 logical screens** (§25) |
| **Roles** | 4 roles | **22+ roles** + multi-tenant partners + 7+ admin scopes |
| **Login** | Local PIN + demo OTP | **Real SMS/Email OTP + Argon2id + Admin MFA** |
| **Student Flow** | Exist nahi karta | **Top 3 achievements + 1-min video + 5-stage 7/10 exam** |
| **Partner Portals** | Exist nahi karte | **Lab + Pharmacy + Equipment + Hospital portals** |
| **Community** | Exist nahi karta | **Directory, Feed, Groups, DMs, Events, Jobs, Elections** |
| **Cost (Pilot)** | **$0/mo** (static hosting only) | **$0/mo** (Email-OTP MVP stack) → **paid** jab SMS/videos/payments/scale barhe (`pakki nahi` exact bill) |

---

## 4. Recommended Phased Migration (Real Production Path)

1. **MVP Week 1 (System A → Real Backend):** Existing UI reuse karein + **Cloudflare (Pages/Workers/R2) + Supabase (Postgres/Auth) + Brevo (Email)** jorein → 4 core roles (`patient`, `doctor`, `nurse`, `admin`) live aur secure ban jayein.
2. **Phase 2 (New `/homigo-web-v2/` Public + Community UI):** PDF v2.0 palette + **zero emojis (`lucide-react`)** + HTML v14 orbit/story/pathways/opportunities + `PUB-01..27`.
3. **Phase 3 (Advanced PDF Modules):** Student video + 5-stage exam engine, Family accounts, Health Passport granular grants, Double-entry ledger, Live Pakistan SMS OTP & verified payment webhooks.
4. **Phase 4 (Ecosystem Expansion):** Multi-tenant Lab/Pharmacy/Equipment/Hospital portals, Zones & Elections, Emergency SOS geofencing, governed AI helper.
