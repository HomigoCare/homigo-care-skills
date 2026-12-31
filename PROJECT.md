# PROJECT.md

## Status
- Repository skills loaded and permanently stored in `/skill/` and `/memory/MEMORY.md`.
- No application product brief received yet. Waiting for user's idea/requirements before building.

## Plan
- Pending user brief (after brief: restate idea, users, MVP, ask max 5 essential questions, show short plan for screens/data/design, wait for approval).

## Design Tokens
- Not finalized yet (will be chosen brand-specifically per project using ONE accent color, fluid `clamp()` type scale, consistent spacing/radius, light & dark modes, and >= 4.5:1 body contrast).
- Baseline reference tokens from `ai-slop-fixes`:
  - `--r`: 12px (or brand-matched radius)
  - `--s1`: 0.5rem, `--s2`: 1rem, `--s3`: 2.5rem

## Done
- Fetched and inspected full repo tree from `HomigoCare/homigo-care-skills`.
- Downloaded, extracted, and read `raja-web-skills.zip` (4 skills + `README.md` + `slop_check.py` + demos).
- Downloaded, extracted, and read `raja-web-premium.skill` (unified skill + references + `premium-sample.html`).
- Verified `roznamcha-premium.html` in repo root is identical to `premium-sample.html`.
- Saved full skill files in `/skill/` and consolidated rules in `/memory/MEMORY.md` and `/skill/INDEX.md`.

## Pending
- User to share the project/system idea to build (or confirm any additions to the skill/memory files).

## Bugs / Notes
- `slop_check.py` is a heuristic scan for single HTML files only; rules 2–9 and 14 must always be audited manually as well.
- `search_web` did not index `HomigoCare/homigo-care-skills`, so the repo was accessed directly via GitHub API / raw URLs.
