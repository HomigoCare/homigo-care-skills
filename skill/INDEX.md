# Skill Library Index

All custom skills imported from `HomigoCare/homigo-care-skills` (`raja-web-premium.skill` and `raja-web-skills.zip`).

## Phase-by-Phase Reading Guide
| Phase | Files to Re-Read |
|---|---|
| Planning & Scope | `/memory/MEMORY.md`, `/PROJECT.md`, `/skill/raja-web-premium/SKILL.md` |
| UI/UX & Layout Design | `/skill/raja-web-premium/references/web-design-terms.md`, `/skill/raja-web-premium/references/ai-slop-fixes.md`, `/skill/raja-web-premium/assets/premium-sample.html` (quality bar only) |
| Motion & Micro-interactions | `/skill/raja-web-premium/references/craft-transitions-state.md`, `/skill/raja-web-premium/references/craft-transitions-input.md`, `/skill/raja-web-premium/assets/transitions-state.html`, `/skill/raja-web-premium/assets/transitions-input.html` |
| QA & Pre-Delivery | `/skill/raja-web-premium/scripts/slop_check.py`, `/memory/MEMORY.md` Section 6 |

## Directory Structure
- `/skill/raja-web-premium/` — Unified master skill package
  - `SKILL.md`
  - `references/` — All 4 reference guides, transcripts, and `*-frames.jpg` visual references
  - `assets/` — `premium-sample.html` (same as repo's `roznamcha-premium.html`), `transitions-state.html`, `transitions-input.html`
  - `scripts/slop_check.py` — Mechanical AI-slop heuristic checker
- `/skill/raja-web-skills/` — Original 4 modular skills from `raja-web-skills.zip`
  - `README.md`
  - `web-design-terms/`
  - `ai-slop-fixes/`
  - `craft-transitions-state/`
  - `craft-transitions-input/`
