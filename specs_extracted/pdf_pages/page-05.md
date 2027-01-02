# PDF Page 5 of 64 — §4.6–4.7 Portals & §5 User Roles, Identity & Permissions

> Source: `HOMIGO_CARE_COMPLETE_WEBSITE_MASTER_DEVELOPMENT_SPECIFICATION_v2_21e25d23.pdf` (page 5)

## §4.6 Institutional and Partner Workspace
- `/portal/institution/dashboard`, `/profile`, `/team`, `/services`, `/requests`, `/scheduling`, `/orders`, `/invoices`, `/reports`.
- `/portal/partner/labs`, `/pharmacy`, `/equipment`, `/catalogue`, `/orders`, `/settlements`.

## §4.7 Admin Web Console
- `/admin/login`, `/overview`, `/users`, `/applications`, `/verification`, `/assessments`, `/memberships`, `/directory`, `/community`, `/programmes`, `/opportunities`, `/institutions`, `/zones`, `/leadership`, `/elections`, `/finance`, `/bookings`, `/emergencies`, `/disputes`, `/reviews`, `/content`, `/notifications`, `/support`, `/analytics`, `/audit`, `/settings`, `/roles`.

## §5 User Roles, Identity and Permission Model
- Permissions MUST be enforced server-side on every request (hiding a UI button is not access control).
- **§5.1 User Categories (22+ distinct roles/categories)**: Public visitor, patient, family caregiver/guardian, student applicant, student member, **diploma-qualified nurse** applicant/member (**LHV, CMW, CNA kept strictly separate from RN**), **BSN/Post-RN nurse** applicant/member, doctor/medical practitioner, allied health professional, pharmacist, lab partner staff, pharmacy partner staff, equipment partner staff, institutional representative, volunteer, mentor, researcher, programme coordinator, content editor, support admin, verification admin, finance admin, emergency admin, zone/area lead, super admin.
- **§5.2 Role Lifecycle**: Account → Application → Approved Membership (distinct from clinical marketplace eligibility). Multi-role accounts supported via explicit workspace switch.
- **§5.3 Administrative Levels**: Max **2 active Super Admins**. Dedicated scoped roles: Verification Admin, Support Admin, Finance Admin, Emergency Admin, Content Editor, Programme Manager, Community Moderator, Institutional Manager, Zone Coordinator, Read-Only Auditor (least privilege; strict data separation).
- **§5.4 Permission Requirements**: Actions (`view`, `create`, `edit`, `submit`, `approve`, `reject`, `request-changes`, `suspend`, `restore`, `export`, `delete`, `publish`, `moderate`, `assign`, `refund`, `payout`, `override`). MFA + step-up auth for sensitive actions. CNIC/medical/financial exports disabled by default unless reasoned & audited.

## §6 Registration, Identity, Consent and Profile Management
- **§6.1 Account Creation**: Full legal name, mobile number, password/passwordless credential, preferred language, terms/privacy consent. **6-digit SMS OTP** (server-side expiry, resend cooldown, attempt & rate limits, generic errors, invalidates prior codes). Safe account recovery (support cannot read/set user passwords).
