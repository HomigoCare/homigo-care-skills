---
name: craft-transitions-state
description: Ten polished UI transitions for content and state changes - dark mode wipe, number odometer, text decode, drag lift, avatar fan-out, toast stack, swipe actions, checkmark draw, carousel depth, delete collapse. Use when building dashboards, lists, notifications, theme toggles or carousels, or when the user asks for premium animation or says the UI feels static.
---
# High Craft Transitions, set A (state and content)
Source: video "10 High Craft Transitions AI Won't Do Unless You Ask" (part with dark mode wipe).
Working code for all ten: `assets/demo.html`. Copy only the block you need.

| # | Effect | Behaviour in video | Suggested timing | Rule |
|---|---|---|---|---|
|1|Dark mode wipe|New theme spreads like ink from the top|600ms ease-out|View Transitions; instant fallback|
|2|Number odometer|Each digit rolls into place|700ms|tabular-nums; real value in aria-label|
|3|Text decode|Scrambled characters resolve to headline|~800ms|Once only; aria-label holds final text|
|4|Drag lift|Item rises with shadow while dragged|150ms|Also give Up/Down buttons (WCAG 2.5.7)|
|5|Avatar fan-out|Stacked faces spread on hover|250ms|Also on focus-within; tap on touch|
|6|Toast stack|Notifications compressed, then expand|300ms|role="status"; do not auto-hide actions|
|7|Swipe actions|Row slides, action buttons stretch back|200ms|Actions must also be reachable by button|
|8|Checkmark draw|Circle completes, then tick draws|500+300ms|Only after real success|
|9|Carousel depth|Side cards small and blurred, centre sharp|350ms|Previous/Next buttons|
|10|Delete collapse|Row folds, rest close the gap|300ms|Offer Undo|

## Rules
Animate transform and opacity where possible. Honour prefers-reduced-motion. Motion must answer a user action.

## References
`references/video-frames.jpg` shows the original examples; `references/transcript.md` has the speech.
