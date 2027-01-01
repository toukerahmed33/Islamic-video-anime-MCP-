---
name: movielook-cozy-interior
description: Cinematic code-animation vocabulary for rooms, libraries, cafes. Use when the user asks for a movie-look animation, reel or Three.js scene involving rooms, libraries, cafes.
---

# movielook-cozy-interior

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
| 1 | room kitbashing | empty box furnished | modular props |
| 2 | window light shafts | sun enters room | additive beam |
| 3 | dust motes | air visible in light | slow particles |
| 4 | soft shadows | gentle edges | PCF soft shadow |
| 5 | bounce light fill | corners not black | hemisphere light |
| 6 | lamp warmth | pools of light | warm point lights |
| 7 | fabric roughness | soft cloth look | high roughness |
| 8 | curtain sway | breeze felt | vertex wave |
| 9 | cup steam | warm drink | wispy sprites |
| 10 | rain on window | calm outside mood | droplet shader |
