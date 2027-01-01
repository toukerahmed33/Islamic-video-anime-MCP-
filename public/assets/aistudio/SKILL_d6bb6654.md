---
name: movielook-desert
description: Cinematic code-animation vocabulary for dunes, caravans, ruins. Use when the user asks for a movie-look animation, reel or Three.js scene involving dunes, caravans, ruins.
---

# movielook-desert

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
| 1 | dune displacement | flat becomes dunes | directional noise |
| 2 | wind ripples | fine sand lines | normal pattern |
| 3 | sand sparkle | grains glint | noise specular |
| 4 | crest sand drift | sand blows off ridges | particles |
| 5 | heat haze | horizon shimmers | screen distortion |
| 6 | long shadows | shape of dunes | low sun |
| 7 | weathered ruins | history appears | broken modular blocks |
| 8 | dust devils | rotating columns | spiral particles |
| 9 | warm fog | distance glows amber | tinted fog |
| 10 | star night shift | cool desert night | palette interpolation |
