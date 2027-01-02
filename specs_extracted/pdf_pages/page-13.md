# PDF Page 13 of 64 — §17.3 Emergency Console, §18 AI Governance & §19.1 Architecture

> Source: `HOMIGO_CARE_COMPLETE_WEBSITE_MASTER_DEVELOPMENT_SPECIFICATION_v2_21e25d23.pdf` (page 13)

## §17.3 Admin Emergency Console
- Queue: severity, trigger, timestamp, last known location + age, booking, responder, escalation status. Actions: acknowledge, call, view location, escalate, resolve w/ outcome. Tightly scoped & fully audited.

## §18 AI Assistance and Automation
- **§18.1 Website AI Helper**: Public (approved content only; no diagnosis/prescribing/promises) + Authenticated (permission-scoped own-application summaries).
- **§18.2 Professional Productivity Tools**: Clinical drafting, note structuring, history prompts, translation/transcription — **labelled as draft**, never auto-submit/sign/close.
- **§18.3 Operational AI**: **Document OCR prefill only** (human approves); fraud/anomaly flags (human decides); de-identified predictive staffing analytics.
- **§18.4 AI Governance**: Log model/version, prompt category, destination, user edits/acceptance; minimise PII; user notice, human support route & disable/override.

## §19 Technical Architecture for a Website-Only Product
- **§19.1 Recommended Web Stack**:
  - **Frontend**: React + **Next.js + TypeScript**, SSR public pages for SEO, client workspaces, shared design system, typed API client.
  - **Backend**: Node.js (**NestJS or Express + TypeScript**), modular domain services, REST + OpenAPI, WebSocket/SSE where genuinely needed.
  - **Database**: **PostgreSQL** (migrations, constraints, indexes, tenant boundaries) + **Redis** (rate limits, queues, cache).
  - **Storage**: Private **S3-compatible** encrypted storage, short-lived signed URLs, malware scanning, lifecycle rules.
  - **Hosting / Auth / Search / Maps**: Managed cloud (dev/staging/prod), secure cookies/tokens, MFA for admins, phone OTP, CSRF, PostgreSQL FTS, browser-compatible maps w/ fallback.
