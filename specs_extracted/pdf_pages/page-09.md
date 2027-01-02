# PDF Page 9 of 64 — §10.6–10.9 Tracking/Wallet/Reviews & §11.1–11.4 Pro Portal

> Source: `HOMIGO_CARE_COMPLETE_WEBSITE_MASTER_DEVELOPMENT_SPECIFICATION_v2_21e25d23.pdf` (page 9)

## §10.6 Booking Details and Tracking
- Timeline: `submitted → provider search → accepted → on the way → arrived → visit started → notes pending → completed / cancelled / disputed`.
- **Live GPS tracking** only when consented & active (**stale-location indicator + timestamp**, never fabricated). **Visit start/end OTP** w/ fallback.
## §10.7 Supply Pre-Request
- Pro proposes supply list (item, qty, unit price, reason, optional standard pack). Patient approves/changes/declines before purchase. Receipt uploaded after purchase; itemised separately from pro fee (configurable commission rule).
## §10.8 Wallet, Payments and Invoices
- Methods: cash, bank transfer, card, **JazzCash, EasyPaisa** (shown active ONLY when verified). **Append-only wallet ledger** (credits, debits, cashback, refunds, adjustments, expiry). Downloadable itemised invoices.
## §10.9 Reviews and Referrals
- Completed-booking-only reviews (professionalism, punctuality, communication, care quality, overall) + moderation. Pro safety/conduct ratings (internal). Configurable referrals (source baseline: **PKR 300 each** after first completed booking + milestones/leaderboard).

## §11 Professional Web Workspace
- **§11.1 Dashboard & Availability**: Verification/assessment status, availability toggle, zones, upcoming/new/completed work, earnings, alerts. Never dispatch suspended/expired pro.
- **§11.2 Inbound Requests**: **Privacy-minimised pre-accept card** (service, approximate location, time, duration, non-identifying summary, safety alert, offered fee). Full address/context revealed AFTER accept. Non-penalised reject for scope/safety.
- **§11.3 Assignment & Visit Workspace**: Arrival status, visit-start OTP, checklist, vitals, supplies, **structured Nurse template** & **Doctor template**, **digital signature**, **append-only amendments** (no silent overwrite).
- **§11.4 Earnings & Payout**: Gross, commission, adjustments, refunds, net payable, pending/paid history (bank/JazzCash/EasyPaisa).
