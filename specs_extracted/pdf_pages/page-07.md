# PDF Page 7 of 64 — §7.4 Appeals, §8 Assessment Engine & §9.1–9.2 Public Site

> Source: `HOMIGO_CARE_COMPLETE_WEBSITE_MASTER_DEVELOPMENT_SPECIFICATION_v2_21e25d23.pdf` (page 7)

## §7.3 (cont.) & §7.4 Appeals and Fairness
- Renewal, expiry reminders, suspension, reinstatement, lost-card regeneration, public QR verification.
- Appeals reviewed by a **different authorised person**. Reasonable accommodation for disability, language, connectivity. No auto-fraud labelling.

## §8 Assessment and Examination Engine
- **§8.1 Student Assessment**: **5 compulsory stages**, **7/10 pass threshold per stage**, **7-day waiting period** on fail (**retake restarts ALL 5 stages**). Admin-configurable pools, timers, attempts & thresholds.
- **§8.2 Nurse Assessment**: Separate configurable track by nurse category (diploma vs BSN/Post-RN vs LHV/CMW/CNA). **Doctors are NOT placed in student/nurse MCQ pathway by default.**
- **§8.3 Examination Interface**: One question per screen, progress indicator, accessible inputs, saved state, **server-authoritative timer**, no answer keys/scoring exposed to client, randomised options, **immutable attempt snapshots**. Never claim browser prevents screenshots; flag anomalies for human review only.
- **§8.4 Failure & Interruption Handling**: Preserve answers on disconnect; explicit timer policy; staff can pause/void/reset with audit reason.

## §9 Public Website Pages and Content Requirements
- **§9.1 Homepage**: Hero (full-bleed imagery, real HTML text, primary/secondary CTAs), what HOMIGO CARE is, who it serves, ecosystem overview, how it works, credibility principles, programmes/opportunities, institutional collaboration, consented testimonials only, FAQs, contact, footer. Truthful live availability from CMS (enquiry route instead of fake booking CTA).
- **§9.2 About & Mission**: Family-centred care, credibility, accessibility, community dev. **Rule: Do NOT claim "Pakistan's first" as verified fact unless substantiated & approved.**
