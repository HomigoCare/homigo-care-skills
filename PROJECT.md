# PROJECT.md

## Status
- Repository skills loaded and permanently stored in `/skill/` and `/memory/MEMORY.md`.
- Real **HOMIGO CARE** brand assets extracted and saved in `/assets/HOMIGO_assets/` (90 files).
- Waiting for user's product idea/requirements before building.

## Plan
- Pending user brief (after brief: restate idea, users, MVP, ask max 5 essential questions, show short plan for screens/data/design, wait for approval).

## Design Tokens
- **Brand**: `HOMIGO CARE` — *"Because Care Begins at Home"*
- **Measured Brand Colors** (from `/assets/HOMIGO_assets/README.md`):
  - Teal: `#0B5764`
  - Orange: `#FB7A51`
- Full token scale (light/dark surfaces, single primary accent, fluid `clamp()` type scale, radius, spacing) will be finalized once the product brief is approved.
- Baseline spacing reference from `ai-slop-fixes`: `--r: 12px`, `--s1: 0.5rem`, `--s2: 1rem`, `--s3: 2.5rem`.

## Done
- Fetched and inspected full repo tree from `HomigoCare/homigo-care-skills`.
- Downloaded, extracted, and read `raja-web-skills.zip` (4 skills + `README.md` + `slop_check.py` + demos).
- Downloaded, extracted, and read `raja-web-premium.skill` (unified skill + references + `premium-sample.html`).
- Verified `roznamcha-premium.html` in repo root is identical to `premium-sample.html`.
- Saved full skill files in `/skill/` and consolidated rules in `/memory/MEMORY.md` and `/skill/INDEX.md`.
- Downloaded and extracted `HOMIGO_CARE_assets (1).zip` into `/assets/HOMIGO_assets/` (90 files: `masters/`, `website/`, `android/`, `flutter/`, `preview.png`, `README.md`).
- Inspected `preview.png`, `og-image-1200x630.jpg`, and `README.md`; recorded exact brand name, tagline, and colors.
- Created `HTML/` folder (`README.md`, `.nojekyll`) for the standalone HTML/CSS/JS build.
- Created `.github/workflows/deploy-html.yml` to deploy `./HTML` to GitHub Pages on push to `main`.

## Pending
- User to enable GitHub Pages once on GitHub: Settings → Pages → Source: **GitHub Actions**.
- User to share the HOMIGO CARE project/system idea to build (dual target: standalone mobile-first HTML/CSS/JS app in `HTML/` + root Next.js/React/TypeScript app).
- Copy needed web icons/logos from `/assets/HOMIGO_assets/website/` into `/public/` (and `HTML/assets/` for static version) when building.

## Bugs / Notes
- `slop_check.py` is a heuristic scan for single HTML files only; rules 2–9 and 14 must always be audited manually as well.
- `search_web` did not index `HomigoCare/homigo-care-skills`, so the repo was accessed directly via GitHub API / raw URLs.
