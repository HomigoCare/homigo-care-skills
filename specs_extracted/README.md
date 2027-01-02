# HOMIGO CARE — Extracted Specifications Index (`/specs_extracted/`)

This folder contains the complete, honest extraction of both newly attached source documents alongside a feature-by-feature comparison against our existing Phases 1–4 applications (`/` Next.js and `/HTML/` standalone web app).

## Source Documents Analyzed
1. **PDF Master Spec (64 pages)**: `public/assets/aistudio/HOMIGO_CARE_COMPLETE_WEBSITE_MASTER_DEVELOPMENT_SPECIFICATION_v2_21e25d23.pdf`
   - Title: *HOMIGO CARE — Because Care Begins at Home — Complete Website Master Development Specification (Version 2.0 | 1 January 2027)*
   - Initial market: Islamabad & Rawalpindi, Pakistan (admin-configurable zones)
   - Extraction folder: [`pdf_pages/`](./pdf_pages/) (**64 individual page files**: `page-01.md` to `page-64.md` + `screen-inventory-209-vs-192.md`)
   - *Method honesty note*: PDF CLI text-extraction tools (`pdftotext`, `pypdf`, `fitz`, `pdfplumber`) are **not** installed in this container. All 64 pages were extracted faithfully from direct page-by-page visual inspection rather than raw binary text dump.
2. **Interactive HTML Prototype (v14)**: `public/assets/aistudio/HOMIGO_CARE_interactive_v14_24c827e2.html`
   - Size: `151,568` chars / `442` lines (English only, legacy palette, 45 Unicode emoji occurrences)
   - Extraction folder: [`html_v14/`](./html_v14/) (parsed directly with Node.js into exact JSON, CSS, and Markdown files)

## CRITICAL SCOPE ANSWER — What Does the PDF Ask to Build?
- **ONE responsive website ONLY.**
- **NO native Android app, NO native iOS app, NO React Native app, NO Flutter app, NO separate downloadable app, NO app-store deliverable.**
- PDF §30.1 (page 20) **explicitly overrides** older Developer Guide references to React Native and mobile admin apps: every patient, professional, member, partner, institutional, and admin workflow must be built as a browser-based responsive web route.

## Exact Numbers Found
- **PDF Total Pages**: **64 pages** (pages 1–21 core spec + Appendices A–C; pages 22–64 Appendix D–E)
- **PDF Screen Counts (Internal Discrepancy Caught!)**:
  - **§25 Inventory (p.17)**: **209 logical screens** (`PUB-01..27`, `AUTH-01..18`, `PAT-01..39`, `PRO-01..30`, `COM-01..32`, `INS-01..13`, `PAR-01..10`, `ADM-01..40`)
  - **Appendix E Specs (p.22–64)**: **192 expanded screen specs** (`COM-29..32`, `INS-13`, `PAR-09..10`, `ADM-31..40` compressed/omitted in Appendix E)
- **Database Entities Specified (§20, p.14)**: **70+ relational tables** (PostgreSQL + Redis + private S3 storage)
- **User Categories (§5.1, p.5)**: **22+ distinct roles/categories** (strict separation between diploma nurses `LHV/CMW/CNA` and `BSN/Post-RN`; max 2 active Super Admins)
- **HTML v14 Extracted Data**: `6` pathways, `4` flip cards, `4` promise pills, `7` opportunity categories, `3` feed sample posts, `4` join steps, `2` embedded WebP base64 assets (~16 KB logo + ~54 KB photo), **`45` emoji occurrences (`32` unique)**

## Brand Palette Conflict (PDF v2.0 §3.2 & §30.1)
| Source | Primary Teal | Dark Teal | Accent Orange / Gold | Status |
|---|---|---|---|---|
| **PDF v2.0 (Authoritative)** | `#065664` / `#0D8C93` / `#27B3BC` | `#0A3F44` | `#FF7D43` / `#FEB83C` | **Use for new v2 build** |
| Current Repo (Phases 1–4) | `#0B5764` / `#32A6B8` | — | `#FB7A51` | Close, slightly different hex |
| HTML v14 Prototype | `#1B6B63` / `#3FC1C4` | `#0D4A44` | `#F5823A` / `#FFC24B` | **Explicitly marked LEGACY by PDF** |

## Files in This Directory
- `README.md` — This master index
- `FEATURE_COMPARISON.md` — Complete side-by-side comparison vs our existing Phases 1–4 apps (Old vs Partial vs Brand New)
- `pdf_pages/page-01.md` .. `page-64.md` — All 64 PDF pages
- `pdf_pages/screen-inventory-209-vs-192.md` — Full discrepancy audit table
- `html_v14/` — Exact parsed CSS, JSON datasets, story game, community preview, application form logic, emoji audit, and asset byte sizes
