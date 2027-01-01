---
name: movielook-space
description: Cinematic code-animation vocabulary for spaceships, planets, stations. Use when the user asks for a movie-look animation, reel or Three.js scene involving spaceships, planets, stations.
---

# movielook-space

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
| 1 | greeble detail | hull feels huge | instanced small parts |
| 2 | rim lighting | ship separates from black | strong back light |
| 3 | planet atmosphere | blue edge halo | fresnel shell |
| 4 | nebula clouds | colored depth | fbm skydome |
| 5 | parallax starfield | sense of speed | layered points |
| 6 | engine plume | thrust visible | additive noise cone |
| 7 | hologram HUD | glowing interface | scanline shader |
| 8 | asteroid field | scale and danger | instanced displaced rocks |
| 9 | lens flare | bright star hits lens | additive sprites |
| 10 | warp streaks | jump to speed | stretched stars |
