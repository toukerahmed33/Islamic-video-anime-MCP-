---
name: movielook-sound
description: Cinematic code-animation vocabulary for soundtrack made in code for any scene. Use when the user asks for a movie-look animation, reel or Three.js scene involving soundtrack made in code for any scene.
---

# movielook-sound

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
| 1 | ambient bed | world has air | filtered noise in WebAudio |
| 2 | wind layer | gusts follow visuals | modulated filter |
| 3 | water layer | waves heard | enveloped noise |
| 4 | impact SFX | actions land | short low oscillator |
| 5 | riser | tension builds | upward sweep |
| 6 | music pad | emotional base | detuned oscillators |
| 7 | beat sync | changes hit on rhythm | one shared timeline |
| 8 | spatial panning | sound follows object | StereoPanner |
| 9 | reverb space | room size felt | generated impulse |
| 10 | loudness balance | nothing clips | gain and compressor |
