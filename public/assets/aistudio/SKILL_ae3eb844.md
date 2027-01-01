---
name: movielook-ocean
description: Cinematic code-animation vocabulary for sea, lake, river, boats. Use when the user asks for a movie-look animation, reel or Three.js scene involving sea, lake, river, boats.
---

# movielook-ocean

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
| 1 | Gerstner waves | flat plane rolls | sum 4 directional waves |
| 2 | normal map ripples | fine surface detail | two scrolling noise normals |
| 3 | Fresnel reflection | horizon mirrors the sky | mix by view angle |
| 4 | depth absorption | shallow teal, deep navy | color by depth |
| 5 | foam mask | white crests and shoreline | wave height and depth threshold |
| 6 | sun glitter | sparkling light path | high-power specular |
| 7 | buoyancy motion | boat rides the waves | sample wave height and normal |
| 8 | wake trail | moving boat leaves foam | fading ribbon |
| 9 | spray particles | crests burst on rocks | emit on impact |
| 10 | horizon haze | sea melts into sky | distance fog |
