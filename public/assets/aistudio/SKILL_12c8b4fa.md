---
name: movielook-smooth-motion
description: Cinematic code-animation vocabulary for making any animation feel fluid. Use when the user asks for a movie-look animation, reel or Three.js scene involving making any animation feel fluid.
---

# movielook-smooth-motion

## Rules
- One term = one visible (for sound: audible) change. Never write "make it realistic".
- Apply terms in order 1-10; each stage must keep the earlier ones working.
- Single HTML file, Three.js (pinned version). Procedural assets only. Write own shaders if an addon fails to load.
- One timeline drives everything, using elapsed seconds; seeded random, so replays match.
- Aim for 60 fps: instance repeats, cap pixel ratio at 2, limit shadow lights.
- UI: term label and 0/10-10/10 counter, play/pause, replay, per-stage toggle.
- Start audio only after a user click.
## Workflow
1. Ask for the scene only if none is given.
2. List the 10 terms with their visible change for that scene (adapt, keep count).
3. Build the plain blockout, then add stages.
4. Check every toggle makes a clear difference; fix any that does not.
## Terms
| # | Term | Visible change | Build hint |
|---|---|---|---|
| 1 | delta-time animation | same speed on every screen | use elapsed seconds |
| 2 | ease in-out | soft starts and stops | cubic easing |
| 3 | anticipation | wind-up before action | small reverse move |
| 4 | overshoot settle | lively landing | damped spring |
| 5 | follow-through | parts keep moving | delayed child rotation |
| 6 | arc motion | natural paths | Bezier curves |
| 7 | squash and stretch | weight and elasticity | volume-preserving scale |
| 8 | staggered timing | objects enter in waves | index delay |
| 9 | idle breathing | nothing feels frozen | slow sine |
| 10 | seamless loop | no visible restart | periodic functions |
