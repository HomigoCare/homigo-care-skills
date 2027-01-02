# HOMIGO CARE — Phase 1 Setup & Keys Checklist (4 Accounts)

> **Security rule (important):** Never paste real `service_role` keys, `BREVO_API_KEY`, encryption keys, or database passwords into chat or GitHub code. Paste them **only** inside your connector / Cloudflare Secrets / GitHub Secrets / hosting environment variables.

---

## Quick Copy-Paste Summary (All Required Variables)

### A. Frontend Environment Variables (Cloudflare Pages / Next.js)
These go in your **frontend hosting env vars** (and local `.env.local` for testing):

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_WORKER_API_URL=
```

### B. Backend Cloudflare Worker Secrets (`wrangler secret put <NAME>`)
These **NEVER** go in the browser or GitHub:

```env
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
CNIC_ENCRYPTION_KEY_BASE64=
CNIC_HMAC_KEY_BASE64=
BREVO_API_KEY=
BREVO_SENDER_EMAIL=
```

And non-secret Worker vars (in `backend/worker/wrangler.toml`):

```env
ALLOWED_ORIGIN=https://your-production-domain.com
MAX_UPLOAD_BYTES=5242880
BREVO_SENDER_NAME=HOMIGO CARE
```

### C. GitHub Repository Secrets (for Nightly Encrypted Database Backup)
Go to **GitHub Repo → Settings → Secrets and variables → Actions → New repository secret**:

```env
SUPABASE_DB_URL=
BACKUP_ENCRYPTION_PASSPHRASE=
```

---

## Step-by-Step Guide (One Account at a Time)

### Account 1: Supabase (1 Account — Database, Login, RLS)
1. Sign in to Supabase and create **1 project** (for staging/pilot) — pick the nearest Asia region (e.g., **Singapore**).
2. Copy **Project URL** (`Project Settings → Data API` or `API`):
   - Paste into **`SUPABASE_URL`** (Worker) AND **`NEXT_PUBLIC_SUPABASE_URL`** (Frontend).
3. Copy **anon public key** (`Project Settings → API Keys`):
   - Paste into **`SUPABASE_ANON_KEY`** (Worker) AND **`NEXT_PUBLIC_SUPABASE_ANON_KEY`** (Frontend).
4. Copy **service_role secret key** (`Project Settings → API Keys` — keep private!):
   - Paste **ONLY** into **`SUPABASE_SERVICE_ROLE_KEY`** (Worker Secret).
5. Copy **Direct / Session Pooler PostgreSQL Connection String** (`Connect` button at top of dashboard, replacing `[YOUR-PASSWORD]` with your DB password):
   - Paste **ONLY** into **`SUPABASE_DB_URL`** (GitHub Secret for nightly encrypted backup).
6. Run SQL files in **SQL Editor** in this EXACT order:
   1. `supabase/migrations/001_day1_schema.sql`
   2. `supabase/migrations/002_day1_rls.sql`
   3. `supabase/migrations/003_day2_professionals_admin.sql`
   4. `supabase/migrations/004_day2_rls.sql`
   5. *(Optional test data — fake only)* `supabase/seed_fake.sql`
   6. *(Verify RLS)* `supabase/tests/rls_test.sql` → confirm `PASS: Test 1` through `PASS: Test 8b`
   7. *(Verify Day 2 RLS)* `supabase/tests/day2_rls_test.sql` → confirm `PASS: Day2 Test 1` through `PASS: Day2 Test 5`
7. **Auth settings check:** Go to `Authentication → Sign In / Providers → Email` and make sure **Email** is enabled. *(Under `URL Configuration`, add your frontend domain and `http://localhost:3000`.)*

---

### Account 2: Cloudflare (1 Account — Website Hosting, Workers API, Private R2)
1. **Create a PRIVATE R2 Bucket** (`R2 Object Storage → Create bucket`):
   - Exact bucket name: **`homigo-care-private-files`** (matches `backend/worker/wrangler.toml`).
   - **Keep Public Access / `r2.dev` OFF.** Never make CNIC or medical files public.
2. **Generate 2 strong random encryption keys** (run locally on your computer — never reuse example values!):
   ```bash
   node -e "const c=require('crypto'); console.log('CNIC_ENCRYPTION_KEY_BASE64=' + c.randomBytes(32).toString('base64')); console.log('CNIC_HMAC_KEY_BASE64=' + c.randomBytes(32).toString('base64'));"
   ```
   - Save a safe offline copy (password manager!) — losing `CNIC_ENCRYPTION_KEY_BASE64` means encrypted CNICs cannot be decrypted.
3. **Add all Worker Secrets** (from inside `backend/worker/`):
   ```bash
   npx wrangler login
   npx wrangler secret put SUPABASE_URL
   npx wrangler secret put SUPABASE_ANON_KEY
   npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
   npx wrangler secret put CNIC_ENCRYPTION_KEY_BASE64
   npx wrangler secret put CNIC_HMAC_KEY_BASE64
   npx wrangler secret put BREVO_API_KEY
   npx wrangler secret put BREVO_SENDER_EMAIL
   ```
4. **Update `ALLOWED_ORIGIN`** in `backend/worker/wrangler.toml` to your real frontend URL (comma-separate if you want both production and localhost during testing, e.g. `"https://your-site.pages.dev,http://localhost:3000"`).
5. **Deploy Worker API**:
   ```bash
   npx wrangler deploy
   ```
   - Copy the deployed Worker URL (e.g. `https://homigo-care-api-day1.<subdomain>.workers.dev`) → paste into **`NEXT_PUBLIC_WORKER_API_URL`** (Frontend).
6. **Verify live connection (1 click!):** Open `<YOUR_WORKER_URL>/api/health` in your browser.
   - It shows boolean flags only (zero secrets): confirm every check is `true`:
     ```json
     {
       "ok": true,
       "service": "homigo-care-api",
       "checks": {
         "supabaseUrlConfigured": true,
         "supabaseKeysConfigured": true,
         "r2BucketBound": true,
         "cnicEncryptionKeysConfigured": true,
         "allowedOriginConfigured": true,
         "brevoEmailConfigured": true
       }
     }
     ```
7. **Deploy Frontend Website** (`Cloudflare Workers & Pages`):
   - Connect your GitHub repo.
   - Build command: `npm run build:cf` (exports static site to `./out`).
   - Add the 3 **`NEXT_PUBLIC_*`** env vars above in Cloudflare dashboard settings.

---

### Account 3: Brevo (1 Account — Free Transactional Emails ~300/day)
1. Sign in to Brevo → **Senders, Domains & Dedicated IPs**.
2. Add & verify your sender email (or domain DNS records if you own a domain).
   - Copy that verified email → paste into **`BREVO_SENDER_EMAIL`** (Worker Secret).
3. Go to **SMTP & API → API Keys → Generate a new API key**.
   - Name it `homigo-care-worker`.
   - Copy the key immediately → paste **ONLY** into **`BREVO_API_KEY`** (Worker Secret).
4. Optional sender display name: `HOMIGO CARE` (`BREVO_SENDER_NAME` in `wrangler.toml`).
5. **Note:** Emails automatically skip sending for `.invalid` fake test addresses and never contain CNIC numbers or medical details.

---

### Account 4: GitHub (1 Account — Code, CI Tests, Nightly Encrypted Backups)
1. Push this repository to a **private** GitHub repository (strongly recommended for a healthcare project).
2. **Automatic CI already included:** `.github/workflows/phase1-ci.yml` runs Worker TypeScript checks + ALL automated security/RLS/email tests on every push.
3. **Automatic Nightly Encrypted Backup already included:** `.github/workflows/nightly-backup.yml` runs daily at 02:00 UTC (07:00 PKT).
   - Go to **Repo → Settings → Secrets and variables → Actions → New repository secret**:
     - `SUPABASE_DB_URL` = your Supabase PostgreSQL connection string (from Account 1 step 5).
     - `BACKUP_ENCRYPTION_PASSPHRASE` = a long random passphrase you save in your password manager.
   - *(Note: Workflow safely skips without failing until you add both secrets.)*
4. **Keep `/HTML/` GitHub Pages backup (optional):** Enable **Settings → Pages → Source: GitHub Actions** and **Settings → Actions → Workflow permissions: Read and write**.

---

## Final Phase 1 Sign-Off Checklist
- [ ] All 4 accounts connected (1 account per platform)
- [ ] `001`–`004` SQL migrations executed + both RLS test scripts print all `PASS`
- [ ] Private R2 bucket `homigo-care-private-files` created with public access **OFF**
- [ ] Worker `/api/health` shows all 6 `checks` = `true`
- [ ] First Admin user created in Supabase Auth and granted `'admin'` in `public.user_roles`
- [ ] Ready to start **Phase 2 (Public Website from PDF v2.0 + HTML v14/v14-1 with zero emojis)**
