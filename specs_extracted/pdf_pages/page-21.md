# PDF Page 21 of 64 — Appendix A.2–A.4, Appendix B Acceptance Tests & Appendix C Glossary

> Source: `HOMIGO_CARE_COMPLETE_WEBSITE_MASTER_DEVELOPMENT_SPECIFICATION_v2_21e25d23.pdf` (page 21)

## Appendix A.2–A.4 Deliverables & Ownership
- Engineering: repo, architecture, ERD, migrations, OpenAPI, env template, IaC, CI/CD, tests, security report, dependency register.
- Operations: admin manual, RBAC matrix, runbook, backup/restore, incident plan, vendor register, deploy/rollback, export/delete SOPs.
- **Ownership**: HOMIGO CARE must own domain, cloud, repo, DB, storage, analytics, payment/SMS/email accounts & credentials.

## Appendix B Standard Acceptance-Test Examples (B.1–B.8)
- **B.1 Registration OTP**: Time-limited, provider-sent, invalid/expired rejected, rate-limited.
- **B.2 Student Video**: Blocks student submit without 1-min video; hidden & not enforced for non-students.
- **B.3 Credential Review**: Denies & logs reviewer without verification permission; records authorised decision.
- **B.4 Directory Privacy**: Disabled visibility excluded; visible profile NEVER leaks phone/email/CNIC/address/private docs.
- **B.5 Health Passport Access**: Active booking alone ≠ access; granular grant required + access log written.
- **B.6 Booking Idempotency**: Retry/timeout creates only ONE booking & ONE payment intent.
- **B.7 Partner Isolation**: Partner A requesting Partner B's order ID gets denied/not-found & logged.
- **B.8 Finance Audit**: Refund leaves original payment unchanged; creates linked refund ledger entry w/ reason.

## Appendix C Glossary
- Applicant, Member, Professional eligibility, Health Passport, Tenant, Feature flag, Idempotency, Audit event.
