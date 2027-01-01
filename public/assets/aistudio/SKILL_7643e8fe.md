---
name: movielook-underwater
description: Cinematic code-animation vocabulary for reefs, fish, submarines. Use when the user asks for a movie-look animation, reel or Three.js scene involving reefs, fish, submarines.
---

# movielook-underwater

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
| 1 | caustics | dancing light on seabed | animated cellular noise |
| 2 | depth color falloff | reds fade to blue | absorption by distance |
| 3 | god rays | light shafts from surface | additive moving planes |
| 4 | marine snow | drifting specks | looping points |
| 5 | boid schooling | fish move as group | separation, alignment, cohesion |
| 6 | kelp sway | plants ripple | sine vertex offset by height |
| 7 | bubble trails | rising bubbles | particles with wobble |
| 8 | water distortion | view gently wavers | screen UV noise |
| 9 | bioluminescence | creatures glow | emissive pulse |
| 10 | depth of field | focus on hero fish | blur by depth |
