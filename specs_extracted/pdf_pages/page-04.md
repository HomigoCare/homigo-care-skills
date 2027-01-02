# PDF Page 4 of 64 — §3.5 Cinematic Design, §3.6 Breakpoints & §4 Sitemap

> Source: `HOMIGO_CARE_COMPLETE_WEBSITE_MASTER_DEVELOPMENT_SPECIFICATION_v2_21e25d23.pdf` (page 4)

## §3.5 Cinematic Design Direction
- Full-bleed hero (homepage & selected campaign/service pages only), restrained low-key lighting (never on dense forms/dashboards/clinical records), real HTML typography in scene, subtle depth of field, scroll-linked camera transitions with static fallback & `prefers-reduced-motion`, exploded web/SVG diagrams for journeys/pathways.

## §3.6 Responsive Breakpoints
- Small mobile: `320–479px` | Large mobile: `480–767px` | Tablet: `768–1023px` | Desktop: `1024–1439px` | Wide desktop: `1440px+`.
- Mobile: single-column forms, non-blocking sticky CTA, collapsible nav, compact tables, no hover-only actions. Test at 320px, Android viewports, tablet, 1366px/1440px.

## §4 Website Architecture and Sitemap
- **§4.1 Public website**: `/`, `/about`, `/our-mission`, `/how-it-works`, `/services`, `/services/nursing`, `/services/doctors`, `/services/labs`, `/services/pharmacy`, `/services/equipment`, `/services/hospital-support`, `/professionals`, `/institutions`, `/programmes`, `/opportunities`, `/research`, `/community`, `/resources`, `/news`, `/events`, `/contact`, `/faqs`, `/privacy`, `/terms`, `/accessibility`, `/complaints`. (CMS-managed w/ draft/review/publish, SEO, EN/UR variants, revision history.)
- **§4.2 Authentication & onboarding**: `/auth/register`, `/auth/login`, `/auth/verify-phone`, `/auth/forgot-password`, `/auth/reset-password`, `/auth/consent`, `/onboarding/role`, `/onboarding/profile`, `/onboarding/documents`, `/onboarding/status`. Phone OTP default; email optional.
- **§4.3 Patient & family workspace**: `/portal/patient/dashboard`, `/portal/patient/family`, `/portal/patient/family/:memberId`, `/portal/patient/health-passport`, `/portal/patient/health-passport/access`, `/portal/patient/bookings`, `/portal/patient/bookings/new`, `/portal/patient/bookings/:id`, `/portal/patient/services`, `/portal/patient/labs`, `/portal/patient/medicines`, `/portal/patient/equipment`, `/portal/patient/wallet`, `/portal/patient/referrals`, `/portal/patient/reviews`, `/portal/patient/notifications`, `/portal/patient/settings`, `/portal/patient/emergency`.
- **§4.4 Professional workspace**: `/portal/professional/dashboard`, `/profile`, `/credentials`, `/assessments`, `/availability`, `/requests`, `/assignments`, `/visit/:id`, `/notes`, `/earnings`, `/payouts`, `/reviews`, `/learning`, `/settings`.
- **§4.5 Member, community & opportunities workspaces**: `/portal/member/dashboard`, `/profile`, `/membership`, `/directory`, `/portal/community/feed`, `/groups`, `/groups/:id`, `/events`, `/messages`, `/portal/programmes`, `/programmes/:id`, `/portal/opportunities`, `/opportunities/:id`, `/opportunities/applications`, `/portal/research`, `/library`, `/volunteering`, `/mentorship`.
