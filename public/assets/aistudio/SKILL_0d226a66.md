---
name: movielook-city-night
description: Cinematic code-animation vocabulary for neon streets, cyberpunk, rooftops. Use when the user asks for a movie-look animation, reel or Three.js scene involving neon streets, cyberpunk, rooftops.
---

# movielook-city-night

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
| 1 | skyline silhouettes | deep city layers | instanced towers |
| 2 | window grid lights | towers come alive | emissive shader |
| 3 | neon tubes | bright signs with invented names | emissive curves |
| 4 | wet asphalt reflections | lights mirrored on road | mirrored scene, roughness |
| 5 | light trails | traffic streaks | moving ribbons |
| 6 | steam vents | street atmosphere | rising sprites |
| 7 | rain streaks | night rain | instanced lines |
| 8 | colored rim light | subjects separate | cyan and magenta |
| 9 | anamorphic flare | horizontal light streaks | additive planes |
| 10 | teal-orange grade | cinema palette | color shader |
