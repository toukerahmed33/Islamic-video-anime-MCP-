---
name: movielook-camera
description: Cinematic code-animation vocabulary for any scene that needs film-like movement. Use when the user asks for a movie-look animation, reel or Three.js scene involving any scene that needs film-like movement.
---

# movielook-camera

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
| 1 | establishing shot | whole world revealed | wide FOV, high angle |
| 2 | dolly in | camera approaches subject | ease position |
| 3 | orbit shot | view circles hero | spherical coordinates |
| 4 | crane rise | view lifts over scene | eased height |
| 5 | parallax layers | depth felt in motion | foreground elements |
| 6 | rack focus | attention shifts | animate focus distance |
| 7 | rule of thirds | balanced framing | offset look target |
| 8 | handheld micro-shake | subtle human feel | low-amplitude noise |
| 9 | spline camera path | no jerky turns | CatmullRom curve |
| 10 | letterbox framing | movie aspect | 2.39:1 bars |
