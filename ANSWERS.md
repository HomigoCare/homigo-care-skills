# ANSWERS.md — HOMIGO CARE (Saaf aur Imaandar Jawab)

> **Asal hidayat:** Code mein koi change **nahi** kiya gaya. Ye sirf honest technical jawab aur 7-day execution reality check hai.
> **Sachaai ka usool:** Jahan koi policy, limit ya pricing 100% confirm nahi hai wahan saaf **`pakki nahi`** likha gaya hai.

---

## 1. Poori Website 1 Hafte (7 Din) Mein Banani Ho To Din-ba-Din Plan?

**Seedha sach:**
- **PDF v2.0 ki poori ecosystem** (`209` logical screens, `70+` DB tables, Lab/Pharmacy/Equipment/Hospital multi-tenant portals, Community feed/DMs, Elections, 5-stage Exam Engine, Live GPS, Double-entry Ledger, Payment Gateways) **1 hafte mein sach mein poori + secure banana NAMUMKIN hai**. Agar koi kahe ke 7 din mein sab live ban jayega to wo sirf fake UI/demo hoga.
- **Albatta Core MVP (4 roles: Patient, Doctor, Nurse, Admin) 7 din mein REAL backend ke sath ban sakta hai:**

| Din | Asal Kaam |
|---|---|
| **Day 1 — Foundation** | Supabase project + SQL schema (core ~12 tables) + RLS policies + Cloudflare R2 private bucket + Brevo sender setup + Worker API skeleton (`/api/health`) |
| **Day 2 — Real Auth & Roles** | Supabase Auth (Email + Password + Email OTP via Brevo + reset password), `profiles` table + role onboarding, server-side route guard, Admin first-run MFA |
| **Day 3 — Patient Core** | Real Patient Intake save to Postgres + CNIC Front/Back upload to **private R2** via Worker signed URLs + encrypted/masked CNIC display + 3D Health Passport reading live DB |
| **Day 4 — Provider Core** | Doctor/Nurse `PMDC`/`PNC` credentials + license upload to private R2 + services/PKR fees/schedule/availability saved in Postgres + Patient live search from DB |
| **Day 5 — Booking, Notes & Chat** | Real booking flow (`requested → confirmed → completed → cancelled`) + server status checks + structured Visit Notes + simple DB-backed text chat + Brevo email alerts |
| **Day 6 — Admin & Security Test** | Admin verification queue (private license preview via signed URL), approve/reject, manual payment proof review, live fee/policy CMS, append-only audit log, **RLS cross-user attack tests** |
| **Day 7 — QA, Fixes & Pilot Deploy** | Mobile (`390px`) + Desktop (`1440px`) E2E testing, EN/UR RTL check, error/empty/loading states, backup cron test, Cloudflare deploy |

### Kya Sach Mein Poora Chalega vs Kya Demo/UI Hoga (1 Hafte Ke Baad)

| Sach Mein Real Chalega (End-to-End Backend) | Sirf Demo / UI Ya Scope se Bahar Hoga (Baad Mein) |
|---|---|
| Real Login / Signup / Email OTP / Session / Logout | **Pakistan SMS OTP (`+92`)** — vendor contract/cost ki wajah se baad mein |
| Role-based access (Supabase RLS) — Patient/Doctor/Nurse/Admin | **JazzCash / EasyPaisa / Card live webhooks** — pilot mein manual screenshot review hi chalega |
| Patient Intake, Provider Search, Bookings, Visit Notes | **Live GPS tracking & Geofencing (`200m/500m/10m`)** — sirf ETA text rahega |
| Private R2 file uploads (CNIC, License, Receipts) | **PDF ke baqi ~180+ screens** (Lab/Pharmacy/Equipment/Hospital portals, Community feed/DMs, Elections, 5-stage Exam Engine, Wallet double-entry ledger, Student 1-min video processing) |
| Text Chat (DB + polling / Supabase Realtime) | **Live Video Consultation Room & Voice Transcription AI** |
| Admin Approvals, Policy CMS, Fee Rules, Audit Log | **Emergency SOS 24/7 monitored dispatch** — sirf Rescue 1122 honest notice |
| Brevo Email Notifications (welcome/booking/status) | **AI Care Helper** — rule-based offline EN/UR helper hi rahega (jab tak server LLM privacy review na ho) |

---

## 2. Stack: Cloudflare (Hosting, Workers, R2) + Supabase (DB, Login) + Brevo (Email) — Koi Masla Hai?

Ye **bohat mazboot aur industry-standard MVP combo** hai, lekin ye **real masle / gotchas** pehle se jaan lein:

1. **Cloudflare Workers ↔ Postgres Connection:** Workers serverless edge runtime par chalte hain — standard persistent TCP `pg` driver wahan direct nahi chalta. Solutions: **Supabase HTTP API (`@supabase/supabase-js`)** use karein (easiest + respects RLS automatically!) ya Cloudflare **Hyperdrive** / Supavisor transaction pooler.
2. **Supabase Free Tier Idle Pause:** Free Supabase project **7 din inactivity** ke baad automatically pause ho jata hai (aur pehli request par manual resume karna parta hai).
3. **Cloudflare R2 Activation / Card:** Cloudflare R2 ka free tier (`10 GB`) acha hai, lekin **naye accounts par R2 enable karne ke liye aksar debit/credit card verification maangi jati hai** (chahy $0 charge ho). Pakistan ke cards aur current Cloudflare policy ki exact shart **`pakki nahi`**.
4. **Brevo Email Free Tier & Spam:** Free tier mein daily limit hoti hai (aam taur par `300 emails/day`, exact current limit **`pakki nahi`**) aur apna custom domain verify (**SPF/DKIM/DMARC**) na ho to OTP emails **Spam/Junk** folder mein ja sakte hain.
5. **Email OTP ≠ Pakistan Phone SMS OTP:** Supabase Auth + Brevo se email OTP milega, **Pakistan mobile SIM (`+92`) SMS OTP nahi**.
6. **File Malware Scanning:** R2 sirf file store karta hai — automatic virus scan built-in nahi hota (alag scanner service baad mein lagani parti hai).
7. **Server-Side Encryption / Secrets:** Cloudflare Workers secrets securely rakhta hai, magar agar Next.js **static export (`./out`)** use kar rahe hain to server-side secrets frontend bundle mein **kabhi** mat rakhein — sirf Worker API par rakhein.
8. **Data Hosting Region (Pakistan Legal Check):** Supabase/Cloudflare free data centers Pakistan ke bahar hote hain (e.g. Singapore/Frankfurt/US). Healthcare/CNIC data ke cross-border rules par lawyer review laazmi hai — exact legal stance **`pakki nahi`**.

---

## 3. Mujhe Khud Kaunse Accounts, Keys, Domain ya Card Dene Honge?

> **Strict Security Rule:** Kisi bhi AI chat mein apni asli API key, password, ya service role key **kabhi paste mat karein**. Sab secrets sirf platform ke Secrets/Env dashboard mein khud dalein.

| Cheez | Zaroori hai? | Kis Kaam Ke Liye | Card Chahiye? |
|---|---|---|---|
| **GitHub Account** | Haan (pehle se hai) | Code backup, CI/CD deploys, automated nightly backup cron | Nahi |
| **Cloudflare Account** | Haan | Frontend Hosting, Workers API, R2 Private Storage | R2 enable karne par card maanga ja sakta hai (`pakki nahi`) |
| **Supabase Account** | Haan | PostgreSQL Database, Auth, RLS | Free tier ke liye aam taur par nahi (`pakki nahi` agar rules badal jayein) |
| **Brevo Account** | Haan (ya Resend) | Transactional emails & Email OTP | Free tier ke liye aam taur par nahi (`pakki nahi`) |
| **Custom Domain** (e.g. `homigocare.pk` / `.com`) | Testing ke liye optional; **Live launch ke liye Haan** | Brevo SPF/DKIM email trust + professional HTTPS URL + cookies | Haan (yearly domain fee; PKR/USD rate **`pakki nahi`**) |
| **Pakistan SMS / WhatsApp Vendor** | Abhi MVP mein optional; live phone OTP ke liye Haan | Real `+92` SMS OTP | Haan (KYC + paid credits) |
| **JazzCash / EasyPaisa Merchant Account** | Live online payments ke liye Haan | Automatic payment webhook verification | Haan (business registration + KYC) |
| **Backup Cloud (`Backblaze B2` ya 2nd private storage)** | Optional magar recommended | Nightly off-site DB backups | Free 10 GB — card rule **`pakki nahi`** |

**Environment Variables jo aap khud dashboard mein set karenge (sirf names — values nahi):**
- Cloudflare Pages / Frontend: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_API_BASE_URL`
- Cloudflare Worker (Private Secrets): `SUPABASE_SERVICE_ROLE_KEY`, `CNIC_ENCRYPTION_KEY`, `R2_BUCKET` binding, `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`

---

## 4. Har Role Sirf Apna Data Dekhe — Supabase RLS Kaise Lagega aur Test Kaise Hoga?

### A. RLS Design (Har Table Par `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;`)

Default rule: **Deny All** — jab tak policy explicitly allow na kare, koi row read/write nahi hogi. `service_role` key kabhi browser ko nahi milegi.

- **`profiles`:**
  - Patient/Doctor/Nurse sirf `id = auth.uid()` read/update kar sake (magar **`role` aur `verification_status` columns update karne ki ijazat user ko NA ho** — warna koi bhi khud ko `admin` ya `verified` bana lega!).
  - Public provider search ke liye alag **public view (`public_providers`)** banayein jisme phone, email, CNIC, home address **bilkul na hon**.
- **`patient_intakes` (CNIC, allergies, meds):**
  - Sirf `user_id = auth.uid()` OR valid `health_access_grants` row (active + unexpired + matching category) OR `is_admin('verification')` (logged!).
- **`bookings`:**
  - Sirf `patient_id = auth.uid()` OR `provider_id = auth.uid()` OR `is_admin('ops')`.
  - Status transitions (`confirmed/completed/cancelled`) **server-side Worker / DB function** validate kare taake Patient khud booking `completed` na mark kar de.
- **`provider_profiles` & `payments`:**
  - Provider sirf apna `provider_id = auth.uid()` dekhe.
  - `verification_status` aur `payments.status` sirf `is_admin()` update kare (plus `audit_logs` entry trigger!).
- **`chat_messages`:**
  - Sirf wahi users read/insert karein jo us booking/thread ke `patient_id` ya `provider_id` hon.
- **`audit_logs`:**
  - Regular users ko **zero access**. Admins sirf `SELECT` kar sakein; **`UPDATE` aur `DELETE` sab ke liye band** (sirf server/trigger `INSERT` kare).
- **Important Trap to Avoid:** `auth.jwt() -> 'user_metadata'` par role kabhi trust mat karein kyunke user metadata khud edit ho sakta hai — hamesha database ki `user_roles` / server-controlled table ya `app_metadata` check karein!

### B. RLS Test Kaise Karenge (Launch-Blocking Checklist)
1. **4 Test Accounts Banayein:** Patient A, Patient B, Doctor A, Admin A.
2. **Anon Key Test:** Bina login ke har table query karein → sirf `public_providers` aur published `policies` aayein; baqi sab **0 rows / 401**.
3. **Cross-Patient IDOR Test:** Patient A ke JWT se Patient B ki `intake_id`, `booking_id`, `message_id`, aur `cnic` file URL maangein → **0 rows / 403 Forbidden** aana chahiye.
4. **Cross-Provider Test:** Doctor A ke JWT se Doctor B ki bookings/payments maangein → **0 rows / 403**.
5. **Privilege Escalation Test:** Patient A apne profile update mein `role = 'admin'` ya `verification_status = 'verified'` bhej kar check kare → **DB trigger/policy block** kare.
6. **Health Grant Test:** Doctor A (jiske paas active booking ho **lekin Patient grant na ho**) `health_passports` query kare → **blocked** (PDF Appendix B.5 rule!).
7. **Automated CI Script:** Har backend deploy par `node:test` script chal kar ye sab positive + negative checks verify kare.

---

## 5. CNIC aur Medical Files Private Kaise Rahengi?

1. **Private Cloudflare R2 Bucket:** `Public Access` bilkul **OFF** (`r2.dev` domain disabled).
2. **Random Unpredictable Keys:** File names kabhi `cnic-61101-xxxx.jpg` mat rakhein — sirf `private/{category}/{uuid}.enc` ya `{uuid}.jpg` use karein.
3. **Upload Flow (Presigned PUT via Worker):**
   - Browser Worker ko batata hai: "mujhe `cnic_front` upload karna hai (`image/jpeg`, `1.2 MB`)".
   - Worker JWT + role + MIME allowlist + size limit (`max 5 MB`) check karta hai → **5 minute** valid presigned PUT URL deta hai.
4. **Download/View Flow (Presigned GET via Worker):**
   - Browser `/api/files/{docId}` call karta hai (Authorization JWT ke sath).
   - Worker DB check karta hai: **kya ye file is user ki hai, ya valid consent grant hai, ya authorised Admin hai?**
   - Pass hone par `audit_logs` mein row likhta hai (`who`, `docId`, `time`, `reason`) aur **60–180 second** valid signed URL + `Cache-Control: private, no-store` return karta hai.
5. **CNIC Text Field Protection:** Postgres mein raw CNIC ke sath encrypted value (`AES-256-GCM` Worker secret key se) + last-4 masked display (`•••••-••••234-1`) rakhein; plain CNIC kabhi logs, analytics, ya public API mein na bhejein.
6. **Image/PDF Safety:** Download par `Content-Disposition: attachment` (SVG/HTML uploads strictly **block** taake XSS na ho!), aur real production se pehle virus/malware scanning add karein.

---

## 6. Maujooda `localStorage` Code Mein Se Kya Dobara Use Hoga Aur Kya Naye Sire Se Likhna Hoga?

### A. Dobara Use Hoga (Seedha ya Chhoti Editing Ke Sath)
- **Pure Validation & Domain Logic (exact reusable):**
  - `lib/auth-core.ts` — phone normalization (`+92`), email/PIN validation, `maskPhone`, `maskEmail` *(note: client-side SHA-256 PIN hashing hata kar Supabase Auth use hoga)*
  - `lib/patient-core.ts` — types, blood groups, visit types, ETA calculation, `generatePassportId`, image type/size validation
  - `lib/provider-core.ts` — `PMDC`/`PNC` regex validation, readiness score, working days/slots, fee formatting
  - `lib/admin-core.ts` — fee config validation, default EN/UR policies, `buildSafeExportSnapshot` masking
  - `lib/fonts.ts` — Typography Studio (6 EN / 6 UR fonts, 3 scales)
  - `lib/qr.ts` — offline QR generator
- **Bilingual Copy & Design System (reusable):**
  - `lib/copy.ts`, `lib/patient-copy.ts`, `lib/provider-copy.ts`, `lib/admin-copy.ts`
  - `app/globals.css`, `app/layout.tsx`, `components/FontPanel.tsx`, `components/patient/PassportCard3D.tsx`
- **UI Components (layout reuse, data hooks swap):**
  - `components/patient/*`, `components/provider/*`, `components/admin/AdminPortal.tsx`, `components/AccountDashboard.tsx`, `components/HomigoApp.tsx` *(forms, tabs, cards, RTL layout sab kaam aayega — sirf store calls ko async API calls + loading/error states se badalna hoga)*
- **Unit Tests:** `lib/*.test.ts` (26 tests keep working).

### B. Naye Sire Se Likhna Hoga (Rewrite / New)
- **Storage Layer (Replace ALL 4):**
  - `lib/local-store.ts`, `lib/patient-store.ts`, `lib/provider-store.ts`, `lib/admin-store.ts` → replace with typed **async Supabase/Worker API client** (`loading`, `error`, `retry`, `offline` states ke sath).
- **Auth Flow (Rewrite):**
  - `components/AuthSheet.tsx` → local demo OTP/PIN hata kar **Supabase Auth (Email OTP / Reset / Admin MFA)**.
- **Brand New Server Code (Jo Abhi Mojood Hi Nahi):**
  - Cloudflare Worker backend (`/worker/src/...`): file signed URLs, booking transitions, audit logging, Brevo email sender, cron jobs
  - Supabase SQL Migrations (`001_schema.sql`, `002_rls.sql`, `003_triggers.sql`)
  - Automated RLS security test suite
- **`/HTML/` Standalone App:** Abhi sirf offline GitHub Pages demo rahega (agar isko bhi live DB se jorna ho to `HTML/js/store.js` alag se rewrite karna hoga).

---

## 7. Har Din Ke Baad Main Kaise Check Karun Ke Feature Waqai Kaam Kar Raha Hai?

Aap bina code padhe har din ye **2–3 minute practical phone/browser tests** karein:

- **Day 1 (Foundation):** Browser mein `/api/health` URL kholein → `{"ok": true, "db": "connected"}` dikhe. Supabase dashboard mein tables list nazar aaye.
- **Day 2 (Auth):** Apne real email se signup karein → inbox mein Brevo email aaye → login karein → **page refresh (`F5`)** aur **doosre browser/Incognito** se login karein → same account khulna chahiye!
- **Day 3 (Patient + CNIC):** CNIC upload karein → phone aur laptop dono par login kar ke check karein ke CNIC preview dikh raha hai. **R2 bucket URL ko Incognito (logout)** mein kholein → **Access Denied** aana chahiye!
- **Day 4 (Provider):** Doctor account se PMDC/fee save karein → alag phone par Patient account se search karein → wahi naya Doctor aur uski asli fee nazar aaye.
- **Day 5 (Booking & Chat):** Patient booking banaye → Doctor ko email aaye aur Doctor ke dashboard mein turant dikhe → Doctor confirm + chat message bheje → Patient ko refresh/live par wahi message mile.
- **Day 6 (Admin & Security):** Admin account se license dekhein aur approve karein → audit log mein entry aaye → **Patient A se Patient B ki booking URL kholein → block hona chahiye!**
- **Day 7 (Mobile QA):** Apne Android phone par `390px` view mein **English LTR + Urdu RTL + Light + Dark** check karein — koi button cut ya page sideways scroll na ho.

---

## 8. Free Limits Sab Se Pehle Kahan Khatam Hongi? (Priority Order)

1. **Pakistan SMS OTP (`+92`):** **Din 1 par hi** — free tier practical nahi hota (vendor billing lagti hai).
2. **File Storage (`10 GB` R2) & Student Videos:** Agar `1-min intro video` (~20–30 MB) shuru ho to `~300–400` students par **10 GB full**. (CNIC/license images par bohat slow bharay ga: ~2,000+ patients tak free chal sakta hai `[Andaza]`.)
3. **Supabase Free DB (`500 MB` + 7-day Idle Pause):** Agar testing 7 din band rahe to project **pause** ho jayega. Heavy logs/JSON blobs DB mein mat dalein — sirf structured rows.
4. **Brevo Daily Email Cap (`~300/day`, exact limit `pakki nahi`):** Agar OTP + booking + reminders sab email se hon aur ~80–100 active users ek din mein hon to limit hit ho sakti hai.
5. **Realtime Connections / Live GPS Pings:** Har 15 sec GPS ping direct Postgres mein likhne se DB CPU/storage tez khatam hoga (Redis/cache zaroori hota hai).
6. **Cloudflare Workers Request/CPU Limits:** Free tier ~100k req/day acha hai; heavy image/video processing Workers par nahi chalti (exact current Workers free limits **`pakki nahi`**).
7. **Live Payment Gateways / AI Models / Malware Scanning:** Ye free unlimited nahi hote.

---

## 9. Launch Se Pehle Kaunsi Cheezen Lazmi Insaan (Developer ya Lawyer) Se Check Karwani Hain?

### A. Senior Backend / Security Developer Se Check Karwayein
- Supabase **RLS & IDOR Penetration Test** (har table + R2 signed URL endpoint par cross-user access test).
- Authentication hardening: strong password/MFA for Admin, brute-force rate limits, session revocation, CORS & CSP headers.
- Encryption keys & backup restore drill (encrypted DB backup ko **waqai restore** kar ke dikhayein).
- Payment webhooks signature verification & idempotency (agar live JazzCash/EasyPaisa lagayein).
- Mobile/low-bandwidth QA on real cheap Android phones + Chrome/Safari.

### B. Qualified Pakistani Lawyer / Healthcare Compliance Expert Se Check Karwayein
- **Data Privacy & Cross-Border Hosting:** Pakistan mein CNIC aur medical records ko foreign servers (Supabase/Cloudflare) par store karne ki legal sharten (**`pakki nahi`** — lawyer review mandatory).
- **PMDC / PNMC & Clinical Liability:** Platform disclaimer, nurse diploma (`LHV/CMW/CNA`) vs `BSN/Post-RN` scope boundaries, aur internal verification ki legal haisiyat.
- **Guardian / Minor Age Rules:** PDF §6.3 mein `<12 / 12–20 / 21+` working policy hai — legally valid consent age check karwayein.
- **Emergency SOS / Rescue 1122 Disclaimer:** Clear terms ke website ambulance ya guaranteed dispatch nahi hai.
- **Account Deletion & Financial Retention:** 30-day deletion vs tax/audit records retention law.
- **Terms, Privacy Notice, Complaints & Payment Refund Policy** (Urdu aur English dono mein legally aligned).

---

## 10. Alag File Reference: Old Built System vs New PDF + HTML System
User ki darkhwast par **maujooda bane hue system** aur **naye PDF v2.0 + HTML v14 system** ke **database, backend, storage aur stack ka alag mukammal comparison** nayi file **`SYSTEM_COMPARISON_CURRENT_VS_NEW.md`** mein save kiya gaya hai.
