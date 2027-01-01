# MovieLook: Plan ar Prompt

## 20 ta skill (protitay 10 ta term)
terrain, ocean, sky-weather, underwater, camera, smooth-motion, character, materials, vegetation, village, city-night, snow, desert, fire, storm, space, cozy-interior, color-post, magic-particles, sound
(sob naam er age `movielook-` ache)

## Plan
1. Bundle unzip koro. Bhitorer protita zip ekta alada skill.
2. Claude er Skills settings e upload koro (code execution on thakte hobe). Prothome 4 ta dao: ocean, camera, smooth-motion, color-post.
3. Ek video te: 1 ta scene skill + camera + smooth-motion + color-post. Sound lagle sound.
4. Age blockout, tarpor look, tarpor motion, sheshe sound. Ek barei sob chaiyo na.
5. Protita stage toggle kore dekho. Je term e bodol dekha jay na, seta fix koro.

## Prompt 1: Build
Use movielook-[SCENE], movielook-camera, movielook-smooth-motion and movielook-color-post.
Scene: [e.g. fishing boat near a lighthouse]. Length: 40s. Format: 9:16.
Arc: midday, sunset, dusk, night.
Pick exactly 10 terms in total, mostly from the scene skill. Show the list first, then build one HTML file
that starts as a plain blockout and adds one term every 3 seconds, with a 0/10 to 10/10 counter.

## Prompt 2: Smooth kora
The motion feels stiff. Using movielook-smooth-motion, fix: camera path, easing between stages,
frame-rate independence, loop seam. Do not change the look.

## Prompt 3: Look bhalo kora
Stage [number] [term] is barely visible. Make its before/after difference obvious. Change nothing else.

## Prompt 4: Reel script
Write a 40s Bangla voiceover for this build: 3s hook, 10 steps of 3s (max 9 words each), payoff, comment CTA.

## Mone rakho
- Eta code diye banano animation: cinematic stylized look pabe, camera-shot er moto photorealism na.
- Claude er page e animation cholbe. MP4 lagle screen record koro.
