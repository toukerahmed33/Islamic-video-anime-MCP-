---
name: movielook-materials
description: Cinematic code-animation vocabulary for surfaces that look touchable. Use when the user asks for a movie-look animation, reel or Three.js scene involving surfaces that look touchable.
---

# movielook-materials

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
| 1 | PBR materials | plastic look disappears | roughness and metalness |
| 2 | procedural textures | surface variation | canvas noise maps |
| 3 | normal mapping | bumps catch light | height to normal |
| 4 | roughness variation | uneven highlights | noise roughness map |
| 5 | edge wear | aged corners | lighter edges mask |
| 6 | ambient occlusion | creases darken | vertex or baked AO |
| 7 | environment reflection | metal mirrors world | environment map |
| 8 | clearcoat | glossy paint layer | physical material |
| 9 | subsurface glow | wax and leaves pass light | wrap lighting |
| 10 | wetness map | dark glossy puddles | lower roughness by mask |
