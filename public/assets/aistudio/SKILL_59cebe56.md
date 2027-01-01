---
name: movielook-storm
description: Cinematic code-animation vocabulary for rain, thunder, rough weather. Use when the user asks for a movie-look animation, reel or Three.js scene involving rain, thunder, rough weather.
---

# movielook-storm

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
| 1 | overcast buildup | sky darkens | cloud density ramp |
| 2 | rain sheets | layered rainfall | instanced streaks |
| 3 | splash rings | drops hit ground | expanding decals |
| 4 | puddle ripples | water reacts | normal rings |
| 5 | wind gusts | everything bends together | shared noise |
| 6 | lens droplets | water on camera | refraction spots |
| 7 | lightning bolt | branching strike | midpoint displacement |
| 8 | flash illumination | scene revealed briefly | light spike |
| 9 | rolling mist | low moving haze | noise planes |
| 10 | clearing light | storm breaks | exposure and palette ease |
