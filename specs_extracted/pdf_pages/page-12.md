# PDF Page 12 of 64 — §15.3–15.5 Ledger/Refunds, §16 Notifications/Support & §17.1–17.2 Emergency

> Source: `HOMIGO_CARE_COMPLETE_WEBSITE_MASTER_DEVELOPMENT_SPECIFICATION_v2_21e25d23.pdf` (page 12)

## §15.3 Ledger and Reconciliation
- **Double-entry / balanced ledger**: customer wallet liability, platform revenue, partner payable, pro payable, refund liability, payment processor clearing. Reconcile gateway/cash/bank/payouts/refunds + period export.
## §15.4 Refunds and Disputes
- Dispute records (evidence, messages, SLA, decision, appeal). **Linked refund ledger entries only — never mutate original payment row.**
## §15.5 Referral & Reward Accounting
- Configurable, fraud-checked ledger entries with expiry, caps, reversal & abuse handling.

## §16 Notifications, Communication and Support
- **§16.1 Priority Model**: P1 (security/OTP/emergency/critical/booking/payment — cannot disable), P2 (updates/labs/dispatch/health access/payouts), P3 (promotions/education/opportunities/community).
- **§16.2 Channels**: Inbox + email core; **SMS, WhatsApp, browser push** only when contracted/consented. EN/UR templates w/ fallback & delivery status.
- **§16.3 Quiet Hours & History**: Non-urgent queued; P1 bypasses quiet hours. **30-day retention** baseline; lock-screen-safe previews.
- **§16.4 Support Centre**: Tickets (category, SLA, attachments, owner, internal notes vs user replies), searchable FAQs/help, escalation, satisfaction survey.

## §17 Emergency and Safety Workflows
- **§17.1 User SOS**: Explains flow before trigger, confirms identity/location, alert type, callback, direct emergency-service guidance. Honest browser tab limitations.
- **§17.2 Professional Safety**: Active-assignment SOS. **Consent-only active GPS geofencing** (source baseline: **200m safe zone, 500m breach, 10-min signal-loss alert** — configurable, needs field testing, never silent surveillance).
