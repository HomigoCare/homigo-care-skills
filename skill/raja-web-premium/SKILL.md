---
name: raja-web-premium
description: Build or upgrade websites and app screens to a premium level with real icons, a working hero, purposeful motion and correct mobile sizing. Use for any website, landing page or UI request, including when the user says it looks simple, cheap or AI-made, or asks for premium design in Urdu or Roman Urdu.
---
# Raja Web Premium

## Start
1. Look at `assets/premium-sample.html` for the quality bar. Do not copy its brand, colours or layout; design for the new subject.
2. Read the reference you need:
   - `references/web-design-terms.md`: 20 terms and how to build them
   - `references/ai-slop-fixes.md`: 15 fixes
   - `references/craft-transitions-state.md` and `references/craft-transitions-input.md`: 20 transitions, code in `assets/transitions-*.html`

The files in `assets/transitions-*.html` are bare test benches. Never deliver them as design; restyle each effect to the product.

## Premium rules
- Plan first: subject, audience, one accent, type scale, one memorable element.
- The hero shows the real product working, not decoration.
- Real assets: ask for the client's photos and logo. Without them, build real working UI. Never use emoji as icons.
- One SVG icon set (for example Lucide) at one stroke width.
- Embed or self-host a real typeface; fluid sizes with `clamp()`.
- Motion answers a tap. Use few effects, each where it means something.
- Include empty, error, loading and undo states. Buttons must do what they say.
- No invented reviews, numbers or client names presented as real.

## Before delivery
Screenshot at 390px and 1360px, light and dark. Check there is no sideways scroll or console error, click every control, and run `python scripts/slop_check.py page.html`.
