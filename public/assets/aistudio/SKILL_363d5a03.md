---
name: movielook-magic-particles
description: Cinematic code-animation vocabulary for fantasy, portals, spells. Use when the user asks for a movie-look animation, reel or Three.js scene involving fantasy, portals, spells.
---

# movielook-magic-particles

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
| 1 | GPU particles | thousands of points | shader-driven motion |
| 2 | curl noise flow | swirling paths | curl of noise field |
| 3 | additive glow | light builds up | additive blending |
| 4 | particle trails | ribbons of energy | position history |
| 5 | color over life | sparks cool and fade | age ramp |
| 6 | portal swirl | doorway of light | polar UV distortion |
| 7 | rune glow | symbols ignite | animated emissive mask |
| 8 | shockwave ring | impact felt | expanding ring |
| 9 | fireflies | gentle living lights | wandering points |
| 10 | dissolve effect | objects appear in sparks | noise threshold |
