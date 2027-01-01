---
name: movielook-color-post
description: Cinematic code-animation vocabulary for final film look for any scene. Use when the user asks for a movie-look animation, reel or Three.js scene involving final film look for any scene.
---

# movielook-color-post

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
| 1 | linear color pipeline | correct light mixing | sRGB output |
| 2 | ACES tone mapping | highlights roll off | renderer setting |
| 3 | exposure animation | eye adapts | eased exposure |
| 4 | bloom | bright parts glow | threshold and blur |
| 5 | split toning | cool shadows, warm highlights | shader by luminance |
| 6 | contrast S-curve | punchier image | curve in final pass |
| 7 | vignette | focus to center | radial darkening |
| 8 | film grain | organic texture | animated noise, subtle |
| 9 | chromatic aberration | slight lens edge | tiny RGB offset |
| 10 | fade transition | clean scene change | timed overlay |
