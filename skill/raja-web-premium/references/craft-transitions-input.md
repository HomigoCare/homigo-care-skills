# High Craft Transitions, set B (controls and input)
Source: video "10 High Craft Transitions AI Won't Do Unless You Ask" (part with magnetic button).
Working code for all ten: `assets/transitions-input.html`. Copy only the block you need.

| # | Effect | Behaviour in video | Suggested timing | Rule |
|---|---|---|---|---|
|1|Magnetic button|Button and label lean toward the cursor|150ms|Max ~6px; mouse only|
|2|Toggle squash|Knob slides, stretches, rounds again|250ms|role="switch" + aria-checked|
|3|Tab pill glide|Front edge moves first, back edge catches up|200ms / 350ms|aria-pressed or proper tabs|
|4|Hold to confirm|Early release drains back, nothing deleted|1200ms hold|Works with Space/Enter; offer a dialog alternative|
|5|Button to progress|Button becomes the progress bar, then a button|real progress|Disable while running|
|6|Search expand|Icon opens into a full field|300ms|Focus input; Esc closes|
|7|Skeleton handoff|Skeleton reveals content, no hard swap|300ms|Same dimensions|
|8|Origin-aware menu|Menu grows from the button pressed|180ms|transform-origin at trigger; Esc closes|
|9|Velocity tilt|Faster drag, more tilt|spring back 200ms|Cap ~15deg|
|10|Liquid heart|Liquid fills the heart and settles|600ms|aria-pressed; update count|

## Rules
Animate transform and opacity where possible. Honour prefers-reduced-motion. Every effect needs a keyboard path.

## References
`references/craft-transitions-input-frames.jpg` shows the original examples; `references/craft-transitions-input-transcript.md` has the speech.
