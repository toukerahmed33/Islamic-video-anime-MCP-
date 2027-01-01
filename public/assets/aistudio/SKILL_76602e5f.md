---
name: movielook-vegetation
description: Cinematic code-animation vocabulary for forests, gardens, fields. Use when the user asks for a movie-look animation, reel or Three.js scene involving forests, gardens, fields.
---

# movielook-vegetation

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
| 1 | instanced grass | ground fills with blades | InstancedMesh |
| 2 | procedural trees | no two alike | seeded branching |
| 3 | Poisson scattering | natural spacing | minimum distance sampling |
| 4 | wind field | coordinated swaying | noise in vertex shader |
| 5 | translucent leaves | backlit glow | add light from behind |
| 6 | color variation | less repetition | per-instance hue |
| 7 | flower clusters | spots of color | patch noise |
| 8 | falling leaves | season feeling | tumbling instances |
| 9 | dappled sunlight | leaf shade on ground | moving light mask |
| 10 | ground mist | depth between trunks | soft planes |
