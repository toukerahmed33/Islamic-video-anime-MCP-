---
name: movielook-character
description: Cinematic code-animation vocabulary for people, animals, mascots. Use when the user asks for a movie-look animation, reel or Three.js scene involving people, animals, mascots.
---

# movielook-character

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
| 1 | silhouette design | readable shape | distinct proportions |
| 2 | hierarchical rigging | joints bend properly | nested groups |
| 3 | walk cycle | grounded walking | contact, passing poses |
| 4 | foot planting | no sliding feet | lock foot during contact |
| 5 | inverse kinematics | legs reach ground | two-bone solver |
| 6 | eye blinks | alive face | random interval |
| 7 | head look-at | notices things | damped rotation |
| 8 | secondary motion | hair and cloth lag | spring chain |
| 9 | toon ramp shading | clean stylized light | stepped gradient |
| 10 | contact shadow | feet touch ground | soft blob under feet |
