# FREE_INFRASTRUCTURE_PLAN.md — HOMIGO CARE

> **Maqsad:** Ek hi server ya ek hi paid platform par depend karne ke bajaye **multi-platform FREE combination** ka seedha, imaandar aur practical plan — taake kam az kam **3+ mahine** real pilot/testing free (ya near-zero cost) mein chal sake, **GitHub se direct download** ke liye tayyar.
> **Important honesty note:** Ye plan koi bypass/hack nahi hai — ye legitimate multi-provider architecture hai.

---

## 1. Pehle Seedhi aur Imaandar Baat: "Multi-Account Firebase Automation" ke Bare Mein

Aap ne poocha ke kya **Firebase ke 2–3 free accounts** connect kar ke ek full hone par doosra auto-start kar dein (multi-account automation)?

**Imaandar jawab (Engineer & QA Lead ke taur par):** **Is tarah mat karein — ye risky hai.**

1. **Terms of Service (ToS) Ban Risk:** Google Cloud / Firebase, Supabase, Cloudflare aur AWS ke rules ke mutabiq **free quota bypass karne ke liye ek hi person/app ke 2–3 accounts banana violation hai**. Agar automated detection ne link pakad liya (same IP/domain/card/codebase/OAuth), to **saare accounts ek sath suspend** ho sakte hain aur patients ka data atak sakta hai.
2. **Broken Architecture:** Healthcare app mein agar Patient A Account-1 mein ho aur Doctor B Account-2 mein ho, to booking, chat, Health Passport access logs, Auth tokens aur Admin approvals toot jayenge ya 3× complex sync bugs aayenge.
3. **Health Data & Security Risk:** CNIC, medical records aur licenses ko alag alag free accounts mein ghumana privacy aur legal compliance ke liye khatarnak hai.
4. **Behtar & Safe "Multi" Tareeqa Kya Hai?**
   Ek hi company ke 3 accounts banane ke bajaye **alag alag companies ke 1-1 legitimate free account ko jor dein!** Is ko real engineering mein **Best-of-Breed / Multi-Vendor Free Architecture** kehte hain:
   - **100% Legal & Safe** (zero ban risk!)
   - **Har vendor apne kaam mein best hai** (aur **har ek ka apna bara free quota** milta hai!)
   - **Real failover & backups** (automated nightly backups alag cloud par) — bina kisi hack ke.

---

## 2. Best Legit FREE Multi-Platform Combination (3–6+ Mahine Target)

Ye stack aap ke maujooda **Next.js 15 + Cloudflare** setup ke sath seedha fit hota hai:

| Layer / Kaam | Recommended Free Service (1 Legit Account Each) | Free Tier Limit *(provider rules change ho sakte hain — verify before launch)* | 3 Months Tikega? |
|---|---|---|---|
| **Frontend Website Hosting + CDN + SSL + DNS** | **Cloudflare Pages / Workers Static Assets** *(pehle se `wrangler.toml` ready)* + **GitHub Pages** *(`/HTML/` backup)* | Static assets bandwidth **unlimited**, global CDN free | **Haan (12+ mahine)** |
| **Backend API / Cron / Auth Proxy** | **Cloudflare Workers** *(ya Render/Koyeb free)* | ~100,000 requests/day free (Workers) | **Haan (pilot mein 6–12 mahine)** |
| **Relational Database (Primary SQL — 70+ tables ready)** | **Neon (Serverless PostgreSQL)** *(alternative: Supabase free)* | Neon: free Postgres storage/compute hours *(no manual pause surprises)*; Supabase: 500 MB DB *(7 din idle par pause)* | **Haan (pilot ~100–500 users tak 3–6+ mahine)** |
| **User Authentication (Email / Google / Admin MFA)** | **Supabase Auth** *(ya Firebase Auth — sirf 1 project)* | Supabase: 50,000 MAU free; Firebase: generous Email/Google auth | **Haan (Email/Google auth ke liye)** — **SMS OTP ALAG kharcha hai!** |
| **File Storage (CNIC, License, Receipts, Voice, Student Videos)** | **Cloudflare R2** *(private bucket + short-lived signed URLs)* | **10 GB free storage + ZERO egress fee** (huge saving vs S3/Firebase!) | **Haan (~300–500 pilot users & ~150 student videos tak)** |
| **Rate Limit, OTP Cooldown, Live GPS Cache & Queues** | **Upstash Redis** | Free serverless tier (~10k commands/day / monthly pool) | **Haan (small pilot ke liye)** |
| **Transactional Email (OTP, Booking Alerts, Password Reset)** | **Resend** ya **Brevo** | ~100 emails/day free (Brevo: ~300/day free) | **Haan (3+ mahine pilot ke liye)** |
| **Realtime Chat & Booking Alerts** | **Supabase Realtime** ya **Cloudflare Durable Objects / Polling** | Moderate free connections/messages | **Haan (pilot ke liye; smart 15–30s polling backup rakhein)** |
| **Error Monitoring + Uptime Health** | **Sentry** + **UptimeRobot / BetterStack** | Free developer error quota + free 5-min uptime pings | **Haan (12+ mahine)** |
| **Automated Off-Site Backups (Real Redundancy)** | **GitHub Actions Cron** → encrypted dump to **Backblaze B2** ya **private R2 backup bucket** | B2: 10 GB free; GitHub Actions: 2,000 min/mo free (private repo) | **Haan (12+ mahine)** |
| **AI Care Helper (Optional Public Q&A Only)** | **Google Gemini API (Free tier — server-side proxy)** | Strict rate limits; **kabhi real CNIC/medical PII mat bhejein** | **Testing/Demo ke liye Haan** |

---

## 3. Alternative Simple Combo (Agar SQL abhi mushkil lage)

- **1× Firebase Project (Spark Free):** Firestore (`50k reads / 20k writes / day`) + Firebase Auth (Email/Google)
- **Cloudflare Pages:** Next.js frontend hosting
- **Cloudflare R2:** saari images/PDFs/voice/videos (`10 GB free`, zero egress — Firebase Storage se sasta aur safe)
- **Brevo / Resend:** email OTP & notifications
- **GitHub Actions:** daily encrypted backup export

> **Nuqsan vs Neon/Supabase Postgres:** PDF v2.0 mein **double-entry ledger, 70+ relational tables, complex joins, reporting aur elections** hain — us ke liye **PostgreSQL (Neon/Supabase)** Firestore se bohat behtar aur lamba-tikaau hai.

---

## 4. Realistically Kitne Mahine Free Chalega? (`[Andaza]`)

| Scale / Traffic | Total Free Runway | Sab se Pehle Kya Tootega / Paid Hoga? |
|---|---|---|
| **Stage 1: Dev & Internal Testing** (`5–25` users) | **12+ mahine** ($0/mo) | Kuch nahi — sirf domain name (~$10/year agar custom `.pk`/`.com` chahiye) |
| **Stage 2: Closed Beta / Pilot** (`50–250` users, ISB/RWP) | **3–6 mahine** ($0/mo — **without SMS OTP**) | 1. **Pakistan SMS OTP** (free nahi hota)<br>2. **Student 1-min videos** (agar `>300–400` videos hon to R2 10 GB cross hoga — video ko compress karke `720p / max 10–15 MB` rakhein) |
| **Stage 3: Public Growth** (`1,000–3,000` active users) | **1–2 mahine** max free (phir upgrade ~$15–$45/mo `[Andaza]`) | DB compute hours, R2 >10 GB, realtime connections, email volume, paid SMS/WhatsApp, Redis GPS pings |

---

## 5. Teen Cheezen Jo Kabhi 100% Free Nahi Hotein (Pehle se Plan Rakhein)

1. **Real SMS OTP (Pakistan `+92`):** Firebase/Supabase free tier se Pakistan SMS scale nahi hota (billing card + per-SMS charge lagta hai). **Free Pilot Hack (100% legal):** Pehle **Email OTP + Password / Google Sign-in** ya **admin-verified WhatsApp/manual invite** par launch karein; jab funding/revenue aaye to local Pakistan SMS gateway (e.g. Jazzz/Zong/branded SMS vendor) jor dein.
2. **Payment Gateway (JazzCash / EasyPaisa / Card):** Merchant approval + per-transaction % fee lagti hai. Pilot mein **manual verified transfer screenshot + Admin review** (jo aap ke Phase 3–4 mein pehle se bana hai!) bilkul free chalta hai.
3. **Production Healthcare Legal Compliance & 24/7 Emergency Staffing:** Software free ho sakta hai, magar emergency SOS dispatch/monitoring aur legal privacy review free automated tool se replace nahi ho sakta.

---

## 6. Clean "Provider-Adapter" Architecture (Auto-Switch Ka Sahi Tareeqa)

Multi-account jugad ke bajaye code mein **interface adapters** banayein taake kal ko kisi ek vendor ka quota khatam ho ya price barh jaye to sirf **1 environment variable** badal kar naye vendor par shift ho sakein:

```text
/lib/adapters/
  db.ts         -> Postgres interface (Neon OR Supabase OR Cloud SQL)
  storage.ts    -> S3-compatible interface (Cloudflare R2 OR Backblaze B2 OR AWS S3)
  auth.ts       -> Auth adapter (Supabase Auth OR Firebase Auth OR custom JWT)
  email.ts      -> Mailer adapter (Resend OR Brevo)
  cache.ts      -> Redis adapter (Upstash Redis)
  payments.ts   -> Manual Proof (Pilot) -> JazzCash / EasyPaisa (Live)
```

**Automated Continuity Setup (Legit Automation):**
- **Health Check:** Har 5 minute `UptimeRobot` `/api/health` check kare aur failure par email/Telegram alert bheje.
- **Automated Backup:** Har raat `GitHub Actions` encrypted DB backup le kar **alag cloud (`Backblaze B2`)** mein save kare (taake agar primary DB kabhi down ho to data safe rahe aur 15 minute mein doosre Postgres provider par restore ho sake!).
- **Feature Flags:** Agar AI helper ya video upload limit cross ho jaye to flag off kar dein — core booking aur Health Passport band na hon.

---

## 7. Next Step (Jab Aap Approve Karein)

1. Ye dono files (`PROJECT_OVERVIEW.md` aur `FREE_INFRASTRUCTURE_PLAN.md`) root folder mein save hain — GitHub sync kar ke download kar lein.
2. Doosre AI se `PROJECT_OVERVIEW.md` review karwa kar final decision dein: **Postgres (Neon/Supabase) + Cloudflare R2** ya **Firebase (1 project) + Cloudflare R2**.
3. Jab aap OK kahein, hum alag folder (`/homigo-web-v2/`) mein clean adapter architecture + PDF v2.0 design + zero-emoji Lucide icons ke sath pehla slice shuru kar denge.
