# PDF Page 6 of 64 — §6.2–6.5 Identity, Family, Evidence, Vault & §7 Lifecycle

> Source: `HOMIGO_CARE_COMPLETE_WEBSITE_MASTER_DEVELOPMENT_SPECIFICATION_v2_21e25d23.pdf` (page 6)

## §6.2 Identity Profile
- DOB, gender (when required), **CNIC number + front/back images** (format check ≠ verification; **encrypted at rest**, masked in ordinary views), address, emergency contact, profile image. Granular consent notices.
## §6.3 Family Accounts
- Linked profiles (parent, child, spouse, dependent) — each has separate health record, booking history, consent & access log. Configurable age/guardian policy (working baseline: `<12` guardian-managed, `12–20` guardian-managed w/ age-appropriate participation, `21+` self-managed — requires legal review before launch). Transfer/unlink supported.
## §6.4 Professional Profile and Evidence
- **CV/resume mandatory for ALL applicant categories**.
- Clinical exposure evidence (optional supporting).
- **Student profiles**: **Top 3 academic achievements** + **1-minute conversational intro video (STUDENT APPLICANTS ONLY — private, restricted to authorised reviewers)**.
- Category-specific credentials: **Separate diploma vs degree nurse pathways with PNMC**, **PMDC** for doctors, allied health credentials/scope.
- Employer/hospital details (no fabricated status).
## §6.5 Document Vault
- Metadata (owner, category, type, issue/expiry dates, issuing body, status, reviewer, timestamp, rejection reason, version, access log).
- Security: configured MIME/size limits, **virus/malware scan**, MIME sniffing, file signature check, safe preview, **private storage w/ short-lived signed URLs**, watermarks.

## §7 Applications, Verification and Membership Lifecycle
- **§7.1 Stages**: `Draft → Submitted → Completeness check → Identity review → Credential review → Category-specific assessment → Interview/review → Decision pending → Approved / Rejected / Changes requested / Withdrawn → Membership activation → Renewal / Suspension`. Save/resume draft + submission receipt + status timeline.
- **§7.2 Verification Desk**: Queue filters (category, zone, date, priority, missing docs, expiry, duplicates, assignee). Actions: approve, reject w/ reason, request clearer copy, flag suspected fraud, mark inconclusive. No permanent auto-reject. Side-by-side doc preview.
- **§7.3 Membership & Digital Identity**: Web-based digital membership card (name, member ID, category, issue/expiry, status, QR link). Public QR shows **minimum data only** (valid/expired/revoked, consented name, category, ID fragment — **never CNIC/address/phone/health/private docs**).
