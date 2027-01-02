# PDF Page 15 of 64 — §21 REST API Catalogue & §22.1–22.2 Security & Privacy

> Source: `HOMIGO_CARE_COMPLETE_WEBSITE_MASTER_DEVELOPMENT_SPECIFICATION_v2_21e25d23.pdf` (page 15)

## §21 API and Server Function Catalogue
- **§21.1 Identity/Profile**: `POST /auth/register`, `/login`, `/otp/request`, `/otp/verify`, `/password/reset`, `/logout`, `GET /me`, `PATCH /me/profile`, `GET/POST/PATCH /family-members`, `GET/POST /consents`.
- **§21.2 Application/Verification**: `POST /applications`, `GET/PATCH /applications/:id`, `POST /applications/:id/submit`, `/documents`, `GET /admin/applications`, `POST /admin/applications/:id/assign`, `/admin/documents/:id/review`, `/admin/applications/:id/decision`, `/applications/:id/appeal`.
- **§21.3 Assessments**: `GET /assessments/available`, `POST /assessments/:id/attempts`, `GET /attempts/:id`, `PUT /attempts/:id/answers`, `POST /attempts/:id/submit`, `GET /attempts/:id/result`, `POST /admin/assessments`, `/publish`.
- **§21.4 Community/Opportunities**: `GET/POST /posts`, `POST /posts/:id/comments`, `/report`, `GET/POST /groups`, `POST /groups/:id/join`, `GET/POST /events`, `POST /events/:id/register`, `GET /opportunities`, `POST /opportunities/:id/apply`, `GET /applications/opportunities`, `GET /resources`.
- **§21.5 Booking/Services**: `GET /services`, `/professionals`, `/professionals/:id`, `POST /bookings`, `GET /bookings/:id`, `POST /bookings/:id/cancel`, `/accept`, `/reject`, `/status`, `/supply-requests`, `/supply-requests/:id/decision`. (Idempotency keys mandatory.)
- **§21.6 Health/Partner**: `GET /health-passport`, `POST /health-access-grants`, `GET /health-access-logs`, `POST /clinical-notes`, `/lab-orders`, `/lab-orders/:id/results`, `/medicine-orders`, `/equipment-rentals`, `GET /partner/orders`, `POST /partner/orders/:id/status`.
- **§21.7 Finance/Admin**: `POST /payments/intents`, `/payments/webhooks/:provider`, `/refunds`, `GET /wallet`, `/invoices/:id`, `POST /payouts`, `GET /admin/finance/summary`, `/admin/audit`, `POST /admin/users/:id/suspend`, `/admin/roles/assign`.

## §22 Security, Privacy and Regulatory Readiness
- **§22.1 Security**: TLS everywhere, encryption at rest, field-level encryption, Argon2id/bcrypt, admin MFA, session rotation, CSRF/XSS/SQLi protection, strict CORS/CSP, rate limiting, bot protection, private buckets + malware scan + signed URLs, secrets manager, key rotation, audit logs.
- **§22.2 Privacy**: Data inventory, minimisation, retention, access/correction/deletion/anonymisation, consent withdrawal, breach process, VPAs, strict clinical vs community/marketing separation, EN/UR privacy notices.
