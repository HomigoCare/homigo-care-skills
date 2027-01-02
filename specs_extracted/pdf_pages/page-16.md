# PDF Page 16 of 64 — §22.3–22.4 Security Tests/Legal, §23 Accessibility/Urdu & §24 Analytics/SEO

> Source: `HOMIGO_CARE_COMPLETE_WEBSITE_MASTER_DEVELOPMENT_SPECIFICATION_v2_21e25d23.pdf` (page 16)

## §22.3–22.4 Security Testing & Regulatory
- Threat modelling, SAST/DAST, pentest, access-control/tenant isolation testing, upload testing, session fixation, API fuzzing, backup restore drill, incident tabletop.
- Map Pakistan laws, healthcare regulators, professional councils, consumer/e-transaction/payment/data rules with qualified counsel.

## §23 Accessibility, Urdu and Inclusive Design
- **§23.1 WCAG 2.2 AA**: Semantic HTML, keyboard nav, visible focus, contrast, 200% zoom, no color/animation/drag-only controls.
- **§23.2 Urdu & RTL**: Full UI/form/validation/notification translation, mirrored RTL layouts, readable LTR numeric IDs/phones, persisted language toggle.
- **§23.3 Voice & Low Literacy**: Optional browser speech w/ manual fallback, large labelled icons, plain-language guidance.
- **§23.4 Low Bandwidth**: Compressed images, lazy load, minimal scripts, caching, resumable uploads, text-first fallbacks.

## §24 Analytics, SEO and Operational Monitoring
- **§24.1 Analytics**: Anonymous funnels & operational metrics (NO CNIC/health/full phones/messages/docs in analytics).
- **§24.2 SEO**: SSR public pages, meta/canonical/sitemap/robots/JSON-LD/OG/hreflang. Auth/sensitive pages `noindex`.
- **§24.3 Monitoring**: Central logs, errors, uptime, DB/queue/notification/webhook/backup health & alerts.

## §25 Intro
- Minimum route-level build register (all screens need loading, empty, success, error, permission-denied and responsive states).
