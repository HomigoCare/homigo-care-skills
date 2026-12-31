# HOMIGO CARE — Because Care Begins at Home

Dual-deliverable healthcare platform (English LTR + Urdu RTL, Light + Dark, offline-first local testing engine).

## Deliverables in This Repository

| Deliverable | Folder | Live Hosting |
| --- | --- | --- |
| **Next.js Web & App Hybrid (Phase 1)** | `/` (root: `app/`, `components/`, `lib/`, `public/`) | **Cloudflare Pages** |
| **Standalone HTML / CSS / JS (Phase 1)** | `/HTML/` | **GitHub Pages** (or Cloudflare Pages) |

## Built-in Typography Studio (Phase 1)
Both apps include a live **Fonts & size** (`Aa` / `T`) drawer in the top header bar saved in `localStorage`:
- **English Pairings (5)**: `Manrope + IBM Plex`, `Outfit + Inter`, `Sora + Work Sans`, `Poppins + Nunito`, `Montserrat + DM Sans`
- **Urdu Fonts (6)**: `Noto Nastaliq Urdu` (default), `Gulzar`, `IBM Plex Sans Arabic`, `Cairo`, `Vazirmatn`, `Noto Naskh Arabic`
- **Text Size (3)**: `Small` (`93%`), `Default` (`100%`), `Large` (`108%`)

---

## Cloudflare Deployment (Root Next.js App)

`next.config.ts` automatically detects `WORKERS_CI=1` (Cloudflare Workers Builds), `CF_PAGES=1` (Cloudflare Pages), or `NEXT_EXPORT=true` and exports a static build to `./out`. Config is stored in `wrangler.toml` (`[assets] directory = "./out"`) and security/cache headers in `public/_headers`.

### Option A: Cloudflare Workers Builds (Default in Cloudflare Dashboard)
1. Open [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages → Create → Import a repository**.
2. Use these exact settings:
   - **Project name**: `homigo-care-skills` *(must match `name` in `wrangler.toml`)*
   - **Production branch**: `main`
   - **Build command**: `npm run build` *(or `npm run build:cf`)*
   - **Deploy command**: `npx wrangler deploy`
   - **Root directory**: `/`
3. Click **Save and Deploy**. Every push to `main` deploys automatically.

### Option B: Cloudflare Pages CLI (Direct Upload)
```bash
npm install
npm run build:cf
npx wrangler pages deploy out --project-name=homigo-care
```

### Option C: Standalone `/HTML/` App on Cloudflare Pages
You can deploy the pure HTML folder separately with no build step:
- **Build command**: *(leave blank)*
- **Build output directory**: `HTML`

---

## GitHub Pages Deployment (`/HTML/` Folder)

Workflow file: `.github/workflows/deploy-html.yml`

- Runs on every push to `main` or `master` (and manually via **Actions → Run workflow**).
- Verifies `HTML/index.html`, creates `HTML/.nojekyll`, and deploys `./HTML` using GitHub's official Pages actions.

### One-Time GitHub Repository Settings (Required Once)
1. Open your GitHub repo → **Settings → Pages** → under **Build and deployment → Source**, choose **GitHub Actions**.
2. Open **Settings → Actions → General** → under **Workflow permissions**, select **Read and write permissions** and save.
3. Push/sync your code (or click **Actions → Deploy HTML to GitHub Pages → Run workflow**).

---

## Local Testing Commands

```bash
# Root Next.js app (Node / Preview)
npm install
npm run build

# Root Next.js app (Cloudflare Pages static export -> ./out)
npm run build:cf

# Unit tests
npx --yes tsx --test lib/auth-core.test.ts
npx --yes tsx --test lib/fonts.test.ts
node --test HTML/tests/core.test.mjs
```
