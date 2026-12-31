---
name: ai-slop-fixes
description: 15 fixes that stop a website or app UI from looking AI-generated (filler badges, random italic words, several accent colours, vague headlines, mismatched icons, weak contrast, no loading state). Use whenever generating or reviewing any UI, landing page or app screen, or when the user says it looks generic, AI-made, cheap or unprofessional, even in Urdu.
---
# 15 Fixes for AI-Slop Websites
Source: short video of the same name. Rules below follow the video; "How" is added guidance.

| # | Fix | How |
|---|---|---|
|1|Mono font only if needed|Code, IDs, aligned numbers only|
|2|No filler badges|Delete "New · Now 2.0" pills that carry no information|
|3|No repeated labels|"Your cart" once; no "Items in your cart" under it|
|4|No random italics|No decorative italic word inside headlines|
|5|One design system|Same radius, button styles, spacing tokens everywhere|
|6|Show the real product|Photo or screenshot, not abstract shapes|
|7|Bigger main features|The key number or feature gets the biggest tile|
|8|Group with spacing|Small gap inside a group, large gap between groups|
|9|Make the CTA clear|One filled primary button; others quiet|
|10|One accent colour|Used only for selection and primary action|
|11|Matching icons|One set, one stroke width, one size|
|12|Better contrast|At least 4.5:1 for body text|
|13|Loading states|Button shows spinner and is disabled; skeletons for lists|
|14|Useful motion|Animate only as feedback to a user action|
|15|Specific headlines|Video example: "Elevate your everyday" becomes "Ghar ka khana, desk pe by 1 PM."|

## Tokens to start from
```css
:root{--accent:#2f5bea;--text:#16181d;--muted:#555b66;--bg:#fff;
--r:12px;--s1:.5rem;--s2:1rem;--s3:2.5rem}
```

## Workflow
1. Run `python scripts/slop_check.py page.html` (finds only mechanical signs).
2. Walk all 15 rows by eye; the script cannot judge 2-9 or 14.
3. Report each failing row with its fix, then apply.

## References
`references/video-frames.jpg` shows the original examples; `references/transcript.md` has the speech.
