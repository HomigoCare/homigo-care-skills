# HOMIGO CARE — Because Care Begins at Home

Dual-deliverable healthcare platform (English LTR + Urdu RTL, Light + Dark, offline-first local testing engine).

## Deliverables in This Repository

| Deliverable | Folder | Live Hosting |
| --- | --- | --- |
| **Next.js Web & App Hybrid (Phase 1)** | `/` (root: `app/`, `components/`, `lib/`, `public/`) | **Vercel** |
| **Standalone HTML / CSS / JS (Phase 1)** | `/HTML/` | **GitHub Pages** |

## Built-in Typography Studio (Phase 1)
Both apps include a live **Fonts & size** (`Aa` / `T`) drawer in the top header bar saved in `localStorage`:
- **English Pairings (5)**: `Manrope + IBM Plex`, `Outfit + Inter`, `Sora + Work Sans`, `Poppins + Nunito`, `Montserrat + DM Sans`
- **Urdu Fonts (6)**: `Noto Nastaliq Urdu` (default), `Gulzar`, `IBM Plex Sans Arabic`, `Cairo`, `Vazirmatn`, `Noto Naskh Arabic`
- **Text Size (3)**: `Small` (`93%`), `Default` (`100%`), `Large` (`108%`)

---

## Vercel Deployment (Root Next.js App)

Import this GitHub repository in [Vercel](https://vercel.com/new). Configuration is pre-set in `vercel.json`:

- **Framework Preset**: `Next.js`
- **Root Directory**: `.` (repository root)
- **Install Command**: `npm install`
- **Build Command**: `npm run build`
- **Output Directory**: `.next` (default)
- **Node.js Version**: `20.x` (recommended)
- **Environment Variables**: None required for Phase 1 offline local mode. (Phase 4 backend/AI keys can be added later in Vercel → Project Settings → Environment Variables; never commit secrets.)

Once imported, every push to your default branch automatically triggers a new Vercel deployment.

---

## GitHub Pages Deployment (`/HTML/` Folder)

Workflow file: `.github/workflows/deploy-html.yml`

- Runs on every push to `main` or `master` (and manually via **Actions → Run workflow**).
- Verifies `HTML/index.html`, creates `HTML/.nojekyll`, and deploys `./HTML` using GitHub's official Pages actions.

### One-Time GitHub Repository Settings (Required Once)
1. Open your GitHub repo → **Settings → Pages** → under **Build and deployment → Source**, choose **GitHub Actions**.
2. Open **Settings → Actions → General** → under **Workflow permissions**, select **Read and write permissions** and save.
3. Push/sync your code (or click **Actions → Deploy HTML to GitHub Pages → Run workflow**).

If a workflow fails on GitHub Actions, check the **Actions** tab log — the most common cause is Step 1 or Step 2 not yet enabled on the repository.

---

## Local Testing Commands

```bash
# Root Next.js app
npm install
npm run build
npx --yes tsx --test lib/auth-core.test.ts
npx --yes tsx --test lib/fonts.test.ts

# Standalone HTML unit tests
node --test HTML/tests/core.test.mjs
```
