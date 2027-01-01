---
name: movielook-sky-weather
description: Cinematic code-animation vocabulary for skies, clouds, day-night change. Use when the user asks for a movie-look animation, reel or Three.js scene involving skies, clouds, day-night change.
---

# movielook-sky-weather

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
| 1 | gradient skydome | flat background gains depth | shader by view height |
| 2 | atmospheric scattering | blue noon, red dusk | blend by sun angle |
| 3 | volumetric clouds | soft layered clouds | noise layers or raymarch |
| 4 | cloud shadows | moving shade on ground | scrolling noise in light |
| 5 | sun disk halo | glowing sun | radial falloff |
| 6 | twilight transition | smooth day to night | interpolate keyframed palette |
| 7 | starfield twinkle | night sky comes alive | points with phase offset |
| 8 | moon glow | cool night key light | disk plus directional light |
| 9 | lightning flash | storm lights the scene | short exposure spike |
| 10 | rainbow arc | colored bow after rain | additive ring shader |
