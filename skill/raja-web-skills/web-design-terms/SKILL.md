---
name: web-design-terms
description: Vocabulary and implementation guide for 20 website design terms (hero, above the fold, bento grid, scrim, parallax, fluid type, focus ring, mega menu, dark pattern and more). Use whenever building, designing or reviewing any website or landing page, or when the user names one of these terms or describes it loosely (e.g. "menu that stays on top", "dark layer over image"), even in Urdu.
---
# 20 Website Design Terms
Source: short video "20 Website Design Terms in Under 20 Seconds". Code notes added by research.

## How to use
1. Map the user's loose description to a term below.
2. Apply the implementation note.
3. Run the final checklist.

| # | Term | Meaning (from video) | Implementation / pitfall |
|---|---|---|---|
|1|Above the fold|What people see before scrolling|Headline + main CTA visible at 360x640|
|2|Hero section|Big first section|One message, one primary action; do not lazy-load hero image|
|3|Sticky header|Menu stays while scrolling|`position:sticky;top:0`; add `scroll-padding-top` so focus is not hidden|
|4|Breakpoint|Width where layout changes|Mobile first: `@media (min-width:48rem)`; pick where content breaks|
|5|Skeleton screen|Preview shape while loading|Match final size to avoid layout shift; `aria-busy="true"`|
|6|Bento grid|Mixed-size tiles in one neat grid|`grid-template-columns:repeat(4,1fr)` + `grid-column:span 2`; 1 column on phones|
|7|Scrim|Dark layer that keeps text readable|`linear-gradient(transparent,rgb(0 0 0/.7))`|
|8|Parallax|Layers scroll at different speeds|`animation-timeline:scroll()` inside `@supports`; off for reduced motion|
|9|Fluid type|Text scales with screen|`font-size:clamp(1.75rem,1rem + 3vw,3.5rem)`; keep a rem part so zoom works|
|10|Focus ring|Outline on the keyboard-focused item|`:focus-visible{outline:2px solid;outline-offset:2px}`; never just remove it|
|11|Contrast ratio|How clearly text stands out|Body 4.5:1, large text 3:1, UI/focus 3:1|
|12|Gutter|Space between columns|`gap:clamp(.75rem,2vw,1.5rem)`|
|13|Breadcrumbs|Path back to the homepage|`<nav aria-label="Breadcrumb"><ol>`; `aria-current="page"`|
|14|Scroll snap|Scrolling locks into place|`scroll-snap-type:x mandatory` + `scroll-snap-align:start`|
|15|Empty state|What shows when there is nothing yet|Say why, plus one next action|
|16|Visual hierarchy|What the eye reads first, then next|Order by size, weight, colour, space|
|17|Mega menu|One menu that shows everything|Grouped columns; click and keyboard open; Esc closes|
|18|Scroll-driven animation|Your scroll controls the motion|`animation-timeline:view()`; content must be visible without it|
|19|Ghost button|Outline only, no fill|Secondary action only; border needs 3:1|
|20|Dark pattern|Design that tricks you into a choice|DO NOT build. Accept and Reject get equal prominence|

## Final checklist
- Tap targets at least 24x24 CSS px (WCAG 2.2 AA); 44px is comfortable.
- `@media (prefers-reduced-motion:reduce)` handled.
- No dark patterns, even if a client asks for "more conversions".

## References
`references/video-frames.jpg` shows the original examples; `references/transcript.md` has the speech.
