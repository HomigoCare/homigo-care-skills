# PDF Page 18 of 64 — §26 Core User Journeys, State Machines & §27.1–27.4 Testing

> Source: `HOMIGO_CARE_COMPLETE_WEBSITE_MASTER_DEVELOPMENT_SPECIFICATION_v2_21e25d23.pdf` (page 18)

## §26 Core User Journeys and State Transitions
- **§26.1 Student Application**: Pathway → privacy/eligibility → register → phone OTP → profile → mandatory CV/docs → top 3 academic achievements → **1-min intro video (STUDENT ONLY)** → submit → receipt → review → assessment/interview → decision → appeal or activation.
- **§26.2 Nurse Application**: Select exact qualification (diploma vs degree) → education/PNMC → mandatory CV/docs → submit → review → category-specific assessment → human decision → activation (scope restrictions preserved).
- **§26.3 Community Member**: Register → category → app → human review → card/QR → opt-in directory → groups/programmes/events → renew.
- **§26.4 Booking State Machine (13 states)**: `draft → submitted → searching → offered → accepted → on_the_way → arrived → in_progress → notes_pending → completed / cancelled / expired / disputed`.
- **§26.5 Application Review**: Submitted → assigned → evidence check → approve/changes/reject/flag → 2nd-level escalation → decision → appeal → final outcome.
- **§26.6 Account Deletion**: Request → restrict → **30-day cooling-off period** → reminders/cancel option → delete/anonymise (retain legally required financial records).

## §27 Testing and Acceptance Criteria
- §27.1 Functional (incl. double-click, refresh, expired session, retry).
- §27.2 Security (IDOR, role escalation, cross-tenant, private URL leak, OTP brute force, replay, CSRF/XSS/SQLi, webhooks, audit tamper).
- §27.3 Accessibility & Responsive (Chrome Android, Safari iOS, Firefox, Chromium desktop — **website browser tests, not native app tests**).
- §27.4 Performance (LCP/INP/CLS budgets, low bandwidth).
