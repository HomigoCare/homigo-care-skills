# Complete Screen Inventory — §25 (p.17) vs Appendix E (p.22–64)

## Critical Honest Audit Finding
The PDF **itself** has an internal numbering discrepancy between §25 (page 17) and Appendix E (pages 22–64):

| Module | §25 Inventory (p.17) | Appendix E Detailed Specs (p.22–64) | Difference |
|---|---:|---:|---|
| Public Website (`PUB`) | **27** (`PUB-01..27`) | **27** (`PUB-01..27`) | Exact match |
| Auth & Onboarding (`AUTH`) | **18** (`AUTH-01..18`) | **18** (`AUTH-01..18`) | Exact match |
| Patient & Family (`PAT`) | **39** (`PAT-01..39`) | **39** (`PAT-01..39`) | Exact match |
| Professional (`PRO`) | **30** (`PRO-01..30`) | **30** (`PRO-01..30`) | Exact match |
| Community & Programmes (`COM`) | **32** (`COM-01..32`) | **28** (`COM-01..28`) | **4 compressed/shifted** (in §25, Opportunities are `COM-29..32`; in Appendix E they became `COM-25..28`) |
| Institution (`INS`) | **13** (`INS-01..13`, Audit History is `INS-13`) | **12** (`INS-01..12`) | `INS-13` omitted from Appendix E |
| Partner (`PAR`) | **10** (`PAR-01..10`, Partner Support is `PAR-10`) | **8** (`PAR-01..08`) | `PAR-09/10` omitted/merged in Appendix E |
| Admin Console (`ADM`) | **40** (`ADM-01..40`) | **30** (`ADM-01..30`) | **10 merged/omitted** (Notifications, Support, Analytics, Audit, Security, Permissions, Feature Flags, Integration Health, Backup/Restore compressed) |
| **TOTAL** | **209** | **192** | **17-screen gap inside the PDF itself** |

## Exact Takeaway for Engineering
Treat **§25 (p.17)** as the full checklist (**209 logical screens**) and do NOT drop `INS-13`, `PAR-09/10`, `ADM-31..40` or the 4 extra `COM` sub-screens when building the separate new-folder v2 website.
