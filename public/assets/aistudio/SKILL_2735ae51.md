---
name: movielook-village
description: Cinematic code-animation vocabulary for houses, castles, streets. Use when the user asks for a movie-look animation, reel or Three.js scene involving houses, castles, streets.
---

# movielook-village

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
| 1 | modular kitbashing | boxes become buildings | reusable parts |
| 2 | procedural facades | doors and windows | grid rules |
| 3 | roof variation | lively skyline | random pitch and color |
| 4 | beveled edges | edges catch light | rounded geometry |
| 5 | cobblestone paths | ground tells a route | instanced stones |
| 6 | prop dressing | lived-in feeling | barrels, carts, fences |
| 7 | chimney smoke | homes occupied | rising soft sprites |
| 8 | window glow | warm evening life | emissive windows |
| 9 | lantern pools | lit streets | limited point lights |
| 10 | banner flutter | wind is visible | vertex wave |
