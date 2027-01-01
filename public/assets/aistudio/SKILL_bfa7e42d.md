---
name: movielook-snow
description: Cinematic code-animation vocabulary for winter cabins, peaks, forests. Use when the user asks for a movie-look animation, reel or Three.js scene involving winter cabins, peaks, forests.
---

# movielook-snow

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
| 1 | snow accumulation | white builds on tops | mask by normal.y |
| 2 | soft drifts | rounded ground | low-frequency displacement |
| 3 | snow sparkle | glints in light | view-dependent noise |
| 4 | layered snowfall | depth in flakes | near and far particles |
| 5 | wind-blown powder | snow streams off ridges | directional emitter |
| 6 | footprint trail | movement recorded | height texture stamps |
| 7 | icicles | cold detail | instanced cones |
| 8 | frost rim | frozen edges | fresnel tint |
| 9 | breath vapor | cold air felt | small puffs |
| 10 | warm window contrast | cozy against blue | emissive orange |
