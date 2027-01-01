/**
 * MovieLook Vocabulary Skills Registry (21 Skills: 1 Master + 20 Specialized).
 *
 * Pure, runtime-agnostic module (zero `node:*` imports) compatible with
 * Cloudflare Workers, Express, and stdio MCP transports.
 *
 * Includes the exact 10-term tables, visible changes, and build hints from
 * the user's MovieLook SKILL.md pack + PLAN-and-prompts guide.
 *
 * NOTE: Code-based Three.js animation planning only — does NOT render MP4 files directly.
 */
import {
  MOVIELOOK_CORE_BLUEPRINT,
  getMovielookTermRecipe,
} from './movielookBlueprints';

export interface MovielookTerm {
  number: number;
  term: string;
  visibleChange: string;
  buildHint: string;
}

export interface MovielookSkillDefinition {
  id: string;
  name: string;
  group: 'MovieLook Vocabulary';
  version: string;
  description: string;
  tags: string[];
  routingKeywords: string[];
  dependencies: string[];
  terms: MovielookTerm[];
  hiwsNote?: string;
}

export const MOVIELOOK_SHARED_RULES = [
  'One term = one visible (for sound: audible) change. Never write "make it realistic".',
  'Apply terms in order 1-10; each stage must keep the earlier ones working.',
  'Single HTML file, Three.js (pinned version). Procedural assets only. Write own shaders if an addon fails to load.',
  'One timeline drives everything, using elapsed seconds; seeded random, so replays match.',
  'Aim for 60 fps: instance repeats, cap pixel ratio at 2, limit shadow lights.',
  'UI: term label and 0/10-10/10 counter, play/pause, replay, per-stage toggle.',
  'Start audio only after a user click.',
] as const;

export const MOVIELOOK_SHARED_WORKFLOW = [
  'Ask for the scene only if none is given.',
  'List the 10 terms with their visible change for that scene (adapt, keep count).',
  'Build the plain blockout, then add stages.',
  'Check every toggle makes a clear difference; fix any that does not.',
] as const;

export const MOVIELOOK_PLAN_AND_PROMPTS_MD = `# MovieLook: Plan ar Prompt

## 20 ta skill (protitay 10 ta term)
terrain, ocean, sky-weather, underwater, camera, smooth-motion, character, materials, vegetation, village, city-night, snow, desert, fire, storm, space, cozy-interior, color-post, magic-particles, sound
(sob naam er age \`movielook-\` ache)

## Plan
1. Ek video te: 1 ta scene skill + \`movielook-camera\` + \`movielook-smooth-motion\` + \`movielook-color-post\`. Sound lagle \`movielook-sound\`.
2. Age blockout, tarpor look, tarpor motion, sheshe sound. Ek barei sob chaiyo na.
3. Protita stage toggle kore dekho. Je term e bodol dekha jay na, seta fix koro.

## Prompt 1: Build
Use movielook-[SCENE], movielook-camera, movielook-smooth-motion and movielook-color-post.
Scene: [e.g. fishing boat near a lighthouse]. Length: 40s. Format: 9:16.
Arc: midday, sunset, dusk, night.
Pick exactly 10 terms in total, mostly from the scene skill. Show the list first, then build one HTML file that starts as a plain blockout and adds one term every 3 seconds, with a 0/10 to 10/10 counter.

## Prompt 2: Smooth kora
The motion feels stiff. Using movielook-smooth-motion, fix: camera path, easing between stages, frame-rate independence, loop seam. Do not change the look.

## Prompt 3: Look bhalo kora
Stage [number] [term] is barely visible. Make its before/after difference obvious. Change nothing else.

## Prompt 4: Reel script
Write a 40s Bangla voiceover for this build: 3s hook, 10 steps of 3s (max 9 words each), payoff, comment CTA.

## Mone rakho
- Eta code diye banano animation: cinematic stylized look pabe, camera-shot er moto photorealism na.
- Claude er page e animation cholbe. MP4 lagle screen record koro.
- Historical Islamic scenes: replace neon/cyberpunk terms with brass oil-lamp glow / lantern glow, and never visually depict Prophet Muhammad ﷺ.
`;

export const MOVIELOOK_SKILLS: MovielookSkillDefinition[] = [
  /* ── Master Vocabulary Skill (1) ── */
  {
    id: 'movielook-vocabulary',
    name: 'MOVIELOOK Vocabulary (Master)',
    group: 'MovieLook Vocabulary',
    version: '1.0.0',
    description:
      'Turn any plain build into a cinematic movie scene using exactly 10 technical vocabulary terms, in the "Plain Build. Movie Scene. +10 words" reel format. Use when user gives any scene and wants a build prompt, video prompt, or reel script.',
    tags: ['movielook', 'master', 'vocabulary', 'threejs', 'reel', 'veo', 'kling', 'runway'],
    routingKeywords: ['movielook', 'plain build', 'movie scene', '10 words', 'reel script', 'মুভিলুক', '১০ শব্দ'],
    dependencies: [],
    terms: [
      { number: 1, term: 'Geometry break', visibleChange: 'plain blockout breaks up', buildHint: 'noise displacement / erosion / fractured geometry' },
      { number: 2, term: 'Detail modeling', visibleChange: 'boxes gain craft', buildHint: 'procedural modeling / kitbashing' },
      { number: 3, term: 'Environment scatter', visibleChange: 'scene fills naturally', buildHint: 'instanced foliage / procedural scattering' },
      { number: 4, term: 'Material', visibleChange: 'plastic look disappears', buildHint: 'PBR materials / weathered textures / wetness maps' },
      { number: 5, term: 'Shadow + time', visibleChange: 'light shapes depth', buildHint: 'shadow mapping / golden hour / global illumination' },
      { number: 6, term: 'Surface shader', visibleChange: 'elements come alive', buildHint: 'water shader / snow shader / sand shader / caustics' },
      { number: 7, term: 'Volumetric', visibleChange: 'air shows depth', buildHint: 'volumetric light / volumetric fog / god rays' },
      { number: 8, term: 'Emissive', visibleChange: 'warm night anchors', buildHint: 'emissive lighting / window glow / neon glow (swap to oil-lamp glow for historical Islamic scenes)' },
      { number: 9, term: 'Particles', visibleChange: 'air moves visibly', buildHint: 'particle systems / dust motes / embers / rain / fireflies' },
      { number: 10, term: 'Post', visibleChange: 'final cinema look', buildHint: 'bloom and color grading / depth of field / film grain (time arc: midday -> sunset -> dusk -> night)' },
    ],
    hiwsNote:
      'Scene swap: Water = water shader + sea spray | Desert = sand shader + heat haze + dust | Snow = snow shader + snowfall | City night = wetness maps + neon + rain (use oil-lamp glow for historical Islamic scenes) | Interior = god rays + dust motes | Space = rim lighting + lens flare. Output always in 4 parts: A) 1/10–10/10 narration (max 9 words), B) Three.js/Claude Code build prompt, C) Veo/Kling/Runway locked-camera prompt (no cut), D) 35–45s reel script with ALL CAPS CTA. Hard rules: no vague words (realistic, beautiful, detailed, 4K); mandatory time arc midday -> sunset -> dusk -> night.',
  },

  /* ── 20 Specialized MovieLook Scene & Craft Skills ── */
  {
    id: 'movielook-terrain',
    name: 'movielook-terrain',
    group: 'MovieLook Vocabulary',
    version: '1.0.0',
    description:
      'Cinematic code-animation vocabulary for mountains, cliffs, islands, valleys. Use when the user asks for a movie-look animation, reel or Three.js scene involving mountains, cliffs, islands, valleys.',
    tags: ['movielook', 'terrain', 'mountains', 'cliffs', 'threejs'],
    routingKeywords: ['terrain', 'mountain', 'cliff', 'island', 'valley', 'পাহাড়', 'উপত্যকা'],
    dependencies: ['movielook-vocabulary'],
    terms: [
      { number: 1, term: 'noise displacement', visibleChange: 'smooth mesh turns rocky', buildHint: 'fbm vertex offset' },
      { number: 2, term: 'ridged multifractal', visibleChange: 'sharp mountain ridges appear', buildHint: '1-abs(noise), octaves' },
      { number: 3, term: 'erosion shaping', visibleChange: 'gullies and worn slopes', buildHint: 'slope-based height smoothing' },
      { number: 4, term: 'slope-based texturing', visibleChange: 'grass flat, rock steep', buildHint: 'blend by normal.y' },
      { number: 5, term: 'rock scattering', visibleChange: 'boulders break silhouettes', buildHint: 'InstancedMesh, seeded' },
      { number: 6, term: 'triplanar mapping', visibleChange: 'cliffs lose stretched texture', buildHint: 'project on 3 axes' },
      { number: 7, term: 'height fog', visibleChange: 'valleys sink into haze', buildHint: 'fog density by world y' },
      { number: 8, term: 'aerial perspective', visibleChange: 'far peaks turn pale blue', buildHint: 'mix sky color by distance' },
      { number: 9, term: 'rim light', visibleChange: 'ridge edges glow', buildHint: 'fresnel term' },
      { number: 10, term: 'golden hour grade', visibleChange: 'warm peaks, cool shadows', buildHint: 'low sun, split tone' },
    ],
  },
  {
    id: 'movielook-ocean',
    name: 'movielook-ocean',
    group: 'MovieLook Vocabulary',
    version: '1.0.0',
    description:
      'Cinematic code-animation vocabulary for sea, lake, river, boats. Use when the user asks for a movie-look animation, reel or Three.js scene involving sea, lake, river, boats.',
    tags: ['movielook', 'ocean', 'sea', 'river', 'boats', 'threejs'],
    routingKeywords: ['ocean', 'sea', 'lake', 'river', 'boat', 'waves', 'সমুদ্র', 'নদী', 'নৌকা'],
    dependencies: ['movielook-vocabulary'],
    terms: [
      { number: 1, term: 'Gerstner waves', visibleChange: 'flat plane rolls', buildHint: 'sum 4 directional waves' },
      { number: 2, term: 'normal map ripples', visibleChange: 'fine surface detail', buildHint: 'two scrolling noise normals' },
      { number: 3, term: 'Fresnel reflection', visibleChange: 'horizon mirrors the sky', buildHint: 'mix by view angle' },
      { number: 4, term: 'depth absorption', visibleChange: 'shallow teal, deep navy', buildHint: 'color by depth' },
      { number: 5, term: 'foam mask', visibleChange: 'white crests and shoreline', buildHint: 'wave height and depth threshold' },
      { number: 6, term: 'sun glitter', visibleChange: 'sparkling light path', buildHint: 'high-power specular' },
      { number: 7, term: 'buoyancy motion', visibleChange: 'boat rides the waves', buildHint: 'sample wave height and normal' },
      { number: 8, term: 'wake trail', visibleChange: 'moving boat leaves foam', buildHint: 'fading ribbon' },
      { number: 9, term: 'spray particles', visibleChange: 'crests burst on rocks', buildHint: 'emit on impact' },
      { number: 10, term: 'horizon haze', visibleChange: 'sea melts into sky', buildHint: 'distance fog' },
    ],
  },
  {
    id: 'movielook-sky-weather',
    name: 'movielook-sky-weather',
    group: 'MovieLook Vocabulary',
    version: '1.0.0',
    description:
      'Cinematic code-animation vocabulary for skies, clouds, day-night change. Use when the user asks for a movie-look animation, reel or Three.js scene involving skies, clouds, day-night change.',
    tags: ['movielook', 'sky', 'clouds', 'weather', 'day-night', 'threejs'],
    routingKeywords: ['sky', 'clouds', 'twilight', 'day-night', 'sunset', 'আকাশ', 'মেঘ', 'সূর্যাস্ত'],
    dependencies: ['movielook-vocabulary'],
    terms: [
      { number: 1, term: 'gradient skydome', visibleChange: 'flat background gains depth', buildHint: 'shader by view height' },
      { number: 2, term: 'atmospheric scattering', visibleChange: 'blue noon, red dusk', buildHint: 'blend by sun angle' },
      { number: 3, term: 'volumetric clouds', visibleChange: 'soft layered clouds', buildHint: 'noise layers or raymarch' },
      { number: 4, term: 'cloud shadows', visibleChange: 'moving shade on ground', buildHint: 'scrolling noise in light' },
      { number: 5, term: 'sun disk halo', visibleChange: 'glowing sun', buildHint: 'radial falloff' },
      { number: 6, term: 'twilight transition', visibleChange: 'smooth day to night', buildHint: 'interpolate keyframed palette' },
      { number: 7, term: 'starfield twinkle', visibleChange: 'night sky comes alive', buildHint: 'points with phase offset' },
      { number: 8, term: 'moon glow', visibleChange: 'cool night key light', buildHint: 'disk plus directional light' },
      { number: 9, term: 'lightning flash', visibleChange: 'storm lights the scene', buildHint: 'short exposure spike' },
      { number: 10, term: 'rainbow arc', visibleChange: 'colored bow after rain', buildHint: 'additive ring shader' },
    ],
  },
  {
    id: 'movielook-underwater',
    name: 'movielook-underwater',
    group: 'MovieLook Vocabulary',
    version: '1.0.0',
    description:
      'Cinematic code-animation vocabulary for reefs, fish, submarines. Use when the user asks for a movie-look animation, reel or Three.js scene involving reefs, fish, submarines.',
    tags: ['movielook', 'underwater', 'reef', 'fish', 'caustics', 'threejs'],
    routingKeywords: ['underwater', 'reef', 'fish', 'submarine', 'caustics', 'পানির নিচে', 'মাছ'],
    dependencies: ['movielook-vocabulary'],
    terms: [
      { number: 1, term: 'caustics', visibleChange: 'dancing light on seabed', buildHint: 'animated cellular noise' },
      { number: 2, term: 'depth color falloff', visibleChange: 'reds fade to blue', buildHint: 'absorption by distance' },
      { number: 3, term: 'god rays', visibleChange: 'light shafts from surface', buildHint: 'additive moving planes' },
      { number: 4, term: 'marine snow', visibleChange: 'drifting specks', buildHint: 'looping points' },
      { number: 5, term: 'boid schooling', visibleChange: 'fish move as group', buildHint: 'separation, alignment, cohesion' },
      { number: 6, term: 'kelp sway', visibleChange: 'plants ripple', buildHint: 'sine vertex offset by height' },
      { number: 7, term: 'bubble trails', visibleChange: 'rising bubbles', buildHint: 'particles with wobble' },
      { number: 8, term: 'water distortion', visibleChange: 'view gently wavers', buildHint: 'screen UV noise' },
      { number: 9, term: 'bioluminescence', visibleChange: 'creatures glow', buildHint: 'emissive pulse' },
      { number: 10, term: 'depth of field', visibleChange: 'focus on hero fish', buildHint: 'blur by depth' },
    ],
  },
  {
    id: 'movielook-camera',
    name: 'movielook-camera',
    group: 'MovieLook Vocabulary',
    version: '1.0.0',
    description:
      'Cinematic code-animation vocabulary for any scene that needs film-like movement. Use when the user asks for a movie-look animation, reel or Three.js scene involving any scene that needs film-like movement.',
    tags: ['movielook', 'camera', 'dolly', 'orbit', 'spline', 'threejs'],
    routingKeywords: ['camera', 'dolly', 'orbit', 'crane', 'rack focus', 'letterbox', 'ক্যামেরা'],
    dependencies: ['movielook-vocabulary'],
    terms: [
      { number: 1, term: 'establishing shot', visibleChange: 'whole world revealed', buildHint: 'wide FOV, high angle' },
      { number: 2, term: 'dolly in', visibleChange: 'camera approaches subject', buildHint: 'ease position' },
      { number: 3, term: 'orbit shot', visibleChange: 'view circles hero', buildHint: 'spherical coordinates' },
      { number: 4, term: 'crane rise', visibleChange: 'view lifts over scene', buildHint: 'eased height' },
      { number: 5, term: 'parallax layers', visibleChange: 'depth felt in motion', buildHint: 'foreground elements' },
      { number: 6, term: 'rack focus', visibleChange: 'attention shifts', buildHint: 'animate focus distance' },
      { number: 7, term: 'rule of thirds', visibleChange: 'balanced framing', buildHint: 'offset look target' },
      { number: 8, term: 'handheld micro-shake', visibleChange: 'subtle human feel', buildHint: 'low-amplitude noise' },
      { number: 9, term: 'spline camera path', visibleChange: 'no jerky turns', buildHint: 'CatmullRom curve' },
      { number: 10, term: 'letterbox framing', visibleChange: 'movie aspect', buildHint: '2.39:1 bars' },
    ],
  },
  {
    id: 'movielook-smooth-motion',
    name: 'movielook-smooth-motion',
    group: 'MovieLook Vocabulary',
    version: '1.0.0',
    description:
      'Cinematic code-animation vocabulary for making any animation feel fluid. Use when the user asks for a movie-look animation, reel or Three.js scene involving making any animation feel fluid.',
    tags: ['movielook', 'motion', 'easing', 'smooth', 'loop', 'threejs'],
    routingKeywords: ['smooth motion', 'easing', 'delta-time', 'seamless loop', 'stiff', 'মসৃণ'],
    dependencies: ['movielook-vocabulary'],
    terms: [
      { number: 1, term: 'delta-time animation', visibleChange: 'same speed on every screen', buildHint: 'use elapsed seconds' },
      { number: 2, term: 'ease in-out', visibleChange: 'soft starts and stops', buildHint: 'cubic easing' },
      { number: 3, term: 'anticipation', visibleChange: 'wind-up before action', buildHint: 'small reverse move' },
      { number: 4, term: 'overshoot settle', visibleChange: 'lively landing', buildHint: 'damped spring' },
      { number: 5, term: 'follow-through', visibleChange: 'parts keep moving', buildHint: 'delayed child rotation' },
      { number: 6, term: 'arc motion', visibleChange: 'natural paths', buildHint: 'Bezier curves' },
      { number: 7, term: 'squash and stretch', visibleChange: 'weight and elasticity', buildHint: 'volume-preserving scale' },
      { number: 8, term: 'staggered timing', visibleChange: 'objects enter in waves', buildHint: 'index delay' },
      { number: 9, term: 'idle breathing', visibleChange: 'nothing feels frozen', buildHint: 'slow sine' },
      { number: 10, term: 'seamless loop', visibleChange: 'no visible restart', buildHint: 'periodic functions' },
    ],
  },
  {
    id: 'movielook-character',
    name: 'movielook-character',
    group: 'MovieLook Vocabulary',
    version: '1.0.0',
    description:
      'Cinematic code-animation vocabulary for people, animals, mascots. Use when the user asks for a movie-look animation, reel or Three.js scene involving people, animals, mascots.',
    tags: ['movielook', 'character', 'rigging', 'walk-cycle', 'ik', 'threejs'],
    routingKeywords: ['character', 'mascot', 'rigging', 'walk cycle', 'ik', 'চরিত্র'],
    dependencies: ['movielook-vocabulary'],
    terms: [
      { number: 1, term: 'silhouette design', visibleChange: 'readable shape', buildHint: 'distinct proportions' },
      { number: 2, term: 'hierarchical rigging', visibleChange: 'joints bend properly', buildHint: 'nested groups' },
      { number: 3, term: 'walk cycle', visibleChange: 'grounded walking', buildHint: 'contact, passing poses' },
      { number: 4, term: 'foot planting', visibleChange: 'no sliding feet', buildHint: 'lock foot during contact' },
      { number: 5, term: 'inverse kinematics', visibleChange: 'legs reach ground', buildHint: 'two-bone solver' },
      { number: 6, term: 'eye blinks', visibleChange: 'alive face', buildHint: 'random interval' },
      { number: 7, term: 'head look-at', visibleChange: 'notices things', buildHint: 'damped rotation' },
      { number: 8, term: 'secondary motion', visibleChange: 'hair and cloth lag', buildHint: 'spring chain' },
      { number: 9, term: 'toon ramp shading', visibleChange: 'clean stylized light', buildHint: 'stepped gradient' },
      { number: 10, term: 'contact shadow', visibleChange: 'feet touch ground', buildHint: 'soft blob under feet' },
    ],
    hiwsNote:
      'HIWS Islamic safeguard: never use character rigging or silhouettes to depict Prophet Muhammad ﷺ.',
  },
  {
    id: 'movielook-materials',
    name: 'movielook-materials',
    group: 'MovieLook Vocabulary',
    version: '1.0.0',
    description:
      'Cinematic code-animation vocabulary for surfaces that look touchable. Use when the user asks for a movie-look animation, reel or Three.js scene involving surfaces that look touchable.',
    tags: ['movielook', 'materials', 'pbr', 'textures', 'roughness', 'threejs'],
    routingKeywords: ['materials', 'pbr', 'normal map', 'roughness', 'clearcoat', 'ম্যাটেরিয়াল'],
    dependencies: ['movielook-vocabulary'],
    terms: [
      { number: 1, term: 'PBR materials', visibleChange: 'plastic look disappears', buildHint: 'roughness and metalness' },
      { number: 2, term: 'procedural textures', visibleChange: 'surface variation', buildHint: 'canvas noise maps' },
      { number: 3, term: 'normal mapping', visibleChange: 'bumps catch light', buildHint: 'height to normal' },
      { number: 4, term: 'roughness variation', visibleChange: 'uneven highlights', buildHint: 'noise roughness map' },
      { number: 5, term: 'edge wear', visibleChange: 'aged corners', buildHint: 'lighter edges mask' },
      { number: 6, term: 'ambient occlusion', visibleChange: 'creases darken', buildHint: 'vertex or baked AO' },
      { number: 7, term: 'environment reflection', visibleChange: 'metal mirrors world', buildHint: 'environment map' },
      { number: 8, term: 'clearcoat', visibleChange: 'glossy paint layer', buildHint: 'physical material' },
      { number: 9, term: 'subsurface glow', visibleChange: 'wax and leaves pass light', buildHint: 'wrap lighting' },
      { number: 10, term: 'wetness map', visibleChange: 'dark glossy puddles', buildHint: 'lower roughness by mask' },
    ],
  },
  {
    id: 'movielook-vegetation',
    name: 'movielook-vegetation',
    group: 'MovieLook Vocabulary',
    version: '1.0.0',
    description:
      'Cinematic code-animation vocabulary for forests, gardens, fields. Use when the user asks for a movie-look animation, reel or Three.js scene involving forests, gardens, fields.',
    tags: ['movielook', 'vegetation', 'forest', 'garden', 'grass', 'threejs'],
    routingKeywords: ['vegetation', 'forest', 'garden', 'grass', 'trees', 'leaves', 'জঙ্গল', 'বাগান', 'গাছ'],
    dependencies: ['movielook-vocabulary'],
    terms: [
      { number: 1, term: 'instanced grass', visibleChange: 'ground fills with blades', buildHint: 'InstancedMesh' },
      { number: 2, term: 'procedural trees', visibleChange: 'no two alike', buildHint: 'seeded branching' },
      { number: 3, term: 'Poisson scattering', visibleChange: 'natural spacing', buildHint: 'minimum distance sampling' },
      { number: 4, term: 'wind field', visibleChange: 'coordinated swaying', buildHint: 'noise in vertex shader' },
      { number: 5, term: 'translucent leaves', visibleChange: 'backlit glow', buildHint: 'add light from behind' },
      { number: 6, term: 'color variation', visibleChange: 'less repetition', buildHint: 'per-instance hue' },
      { number: 7, term: 'flower clusters', visibleChange: 'spots of color', buildHint: 'patch noise' },
      { number: 8, term: 'falling leaves', visibleChange: 'season feeling', buildHint: 'tumbling instances' },
      { number: 9, term: 'dappled sunlight', visibleChange: 'leaf shade on ground', buildHint: 'moving light mask' },
      { number: 10, term: 'ground mist', visibleChange: 'depth between trunks', buildHint: 'soft planes' },
    ],
  },
  {
    id: 'movielook-village',
    name: 'movielook-village',
    group: 'MovieLook Vocabulary',
    version: '1.0.0',
    description:
      'Cinematic code-animation vocabulary for houses, castles, streets. Use when the user asks for a movie-look animation, reel or Three.js scene involving houses, castles, streets.',
    tags: ['movielook', 'village', 'houses', 'streets', 'castles', 'threejs'],
    routingKeywords: ['village', 'house', 'castle', 'street', 'lantern', 'গ্রাম', 'বাড়ি', 'রাস্তা'],
    dependencies: ['movielook-vocabulary'],
    terms: [
      { number: 1, term: 'modular kitbashing', visibleChange: 'boxes become buildings', buildHint: 'reusable parts' },
      { number: 2, term: 'procedural facades', visibleChange: 'doors and windows', buildHint: 'grid rules' },
      { number: 3, term: 'roof variation', visibleChange: 'lively skyline', buildHint: 'random pitch and color' },
      { number: 4, term: 'beveled edges', visibleChange: 'edges catch light', buildHint: 'rounded geometry' },
      { number: 5, term: 'cobblestone paths', visibleChange: 'ground tells a route', buildHint: 'instanced stones' },
      { number: 6, term: 'prop dressing', visibleChange: 'lived-in feeling', buildHint: 'barrels, carts, fences' },
      { number: 7, term: 'chimney smoke', visibleChange: 'homes occupied', buildHint: 'rising soft sprites' },
      { number: 8, term: 'window glow', visibleChange: 'warm evening life', buildHint: 'emissive windows' },
      { number: 9, term: 'lantern pools', visibleChange: 'lit streets', buildHint: 'limited point lights' },
      { number: 10, term: 'banner flutter', visibleChange: 'wind is visible', buildHint: 'vertex wave' },
    ],
  },
  {
    id: 'movielook-city-night',
    name: 'movielook-city-night',
    group: 'MovieLook Vocabulary',
    version: '1.0.0',
    description:
      'Cinematic code-animation vocabulary for neon streets, cyberpunk, rooftops. Use when the user asks for a movie-look animation, reel or Three.js scene involving neon streets, cyberpunk, rooftops.',
    tags: ['movielook', 'city-night', 'neon', 'cyberpunk', 'rain', 'threejs'],
    routingKeywords: ['city night', 'neon', 'cyberpunk', 'rooftop', 'asphalt', 'শহরের রাত'],
    dependencies: ['movielook-vocabulary'],
    terms: [
      { number: 1, term: 'skyline silhouettes', visibleChange: 'deep city layers', buildHint: 'instanced towers' },
      { number: 2, term: 'window grid lights', visibleChange: 'towers come alive', buildHint: 'emissive shader' },
      { number: 3, term: 'neon tubes', visibleChange: 'bright signs with invented names', buildHint: 'emissive curves' },
      { number: 4, term: 'wet asphalt reflections', visibleChange: 'lights mirrored on road', buildHint: 'mirrored scene, roughness' },
      { number: 5, term: 'light trails', visibleChange: 'traffic streaks', buildHint: 'moving ribbons' },
      { number: 6, term: 'steam vents', visibleChange: 'street atmosphere', buildHint: 'rising sprites' },
      { number: 7, term: 'rain streaks', visibleChange: 'night rain', buildHint: 'instanced lines' },
      { number: 8, term: 'colored rim light', visibleChange: 'subjects separate', buildHint: 'cyan and magenta' },
      { number: 9, term: 'anamorphic flare', visibleChange: 'horizontal light streaks', buildHint: 'additive planes' },
      { number: 10, term: 'teal-orange grade', visibleChange: 'cinema palette', buildHint: 'color shader' },
    ],
    hiwsNote:
      'HIWS historical note: for pre-modern Islamic historical scenes, replace neon tubes, wet asphalt, light trails, and cyan/magenta rim lights with brass oil-lamp glow, wet limestone reflections, and moonlight rim contrast.',
  },
  {
    id: 'movielook-snow',
    name: 'movielook-snow',
    group: 'MovieLook Vocabulary',
    version: '1.0.0',
    description:
      'Cinematic code-animation vocabulary for winter cabins, peaks, forests. Use when the user asks for a movie-look animation, reel or Three.js scene involving winter cabins, peaks, forests.',
    tags: ['movielook', 'snow', 'winter', 'cabin', 'frost', 'threejs'],
    routingKeywords: ['snow', 'winter', 'cabin', 'icicles', 'frost', 'বরফ', 'শীত'],
    dependencies: ['movielook-vocabulary'],
    terms: [
      { number: 1, term: 'snow accumulation', visibleChange: 'white builds on tops', buildHint: 'mask by normal.y' },
      { number: 2, term: 'soft drifts', visibleChange: 'rounded ground', buildHint: 'low-frequency displacement' },
      { number: 3, term: 'snow sparkle', visibleChange: 'glints in light', buildHint: 'view-dependent noise' },
      { number: 4, term: 'layered snowfall', visibleChange: 'depth in flakes', buildHint: 'near and far particles' },
      { number: 5, term: 'wind-blown powder', visibleChange: 'snow streams off ridges', buildHint: 'directional emitter' },
      { number: 6, term: 'footprint trail', visibleChange: 'movement recorded', buildHint: 'height texture stamps' },
      { number: 7, term: 'icicles', visibleChange: 'cold detail', buildHint: 'instanced cones' },
      { number: 8, term: 'frost rim', visibleChange: 'frozen edges', buildHint: 'fresnel tint' },
      { number: 9, term: 'breath vapor', visibleChange: 'cold air felt', buildHint: 'small puffs' },
      { number: 10, term: 'warm window contrast', visibleChange: 'cozy against blue', buildHint: 'emissive orange' },
    ],
  },
  {
    id: 'movielook-desert',
    name: 'movielook-desert',
    group: 'MovieLook Vocabulary',
    version: '1.0.0',
    description:
      'Cinematic code-animation vocabulary for dunes, caravans, ruins. Use when the user asks for a movie-look animation, reel or Three.js scene involving dunes, caravans, ruins.',
    tags: ['movielook', 'desert', 'dunes', 'caravan', 'ruins', 'threejs'],
    routingKeywords: ['desert', 'dunes', 'caravan', 'ruins', 'sand', 'মরুভূমি', 'কাফেলা', 'বালি'],
    dependencies: ['movielook-vocabulary'],
    terms: [
      { number: 1, term: 'dune displacement', visibleChange: 'flat becomes dunes', buildHint: 'directional noise' },
      { number: 2, term: 'wind ripples', visibleChange: 'fine sand lines', buildHint: 'normal pattern' },
      { number: 3, term: 'sand sparkle', visibleChange: 'grains glint', buildHint: 'noise specular' },
      { number: 4, term: 'crest sand drift', visibleChange: 'sand blows off ridges', buildHint: 'particles' },
      { number: 5, term: 'heat haze', visibleChange: 'horizon shimmers', buildHint: 'screen distortion' },
      { number: 6, term: 'long shadows', visibleChange: 'shape of dunes', buildHint: 'low sun' },
      { number: 7, term: 'weathered ruins', visibleChange: 'history appears', buildHint: 'broken modular blocks' },
      { number: 8, term: 'dust devils', visibleChange: 'rotating columns', buildHint: 'spiral particles' },
      { number: 9, term: 'warm fog', visibleChange: 'distance glows amber', buildHint: 'tinted fog' },
      { number: 10, term: 'star night shift', visibleChange: 'cool desert night', buildHint: 'palette interpolation' },
    ],
  },
  {
    id: 'movielook-fire',
    name: 'movielook-fire',
    group: 'MovieLook Vocabulary',
    version: '1.0.0',
    description:
      'Cinematic code-animation vocabulary for campfire, torches, forge. Use when the user asks for a movie-look animation, reel or Three.js scene involving campfire, torches, forge.',
    tags: ['movielook', 'fire', 'campfire', 'torches', 'forge', 'threejs'],
    routingKeywords: ['fire', 'flame', 'campfire', 'torch', 'forge', 'embers', 'আগুন', 'মশাল'],
    dependencies: ['movielook-vocabulary'],
    terms: [
      { number: 1, term: 'noise flame shader', visibleChange: 'flames lick upward', buildHint: 'scrolling noise mask' },
      { number: 2, term: 'color temperature ramp', visibleChange: 'white core, red tips', buildHint: 'gradient lookup' },
      { number: 3, term: 'flickering light', visibleChange: 'surroundings breathe', buildHint: 'noise intensity' },
      { number: 4, term: 'rising embers', visibleChange: 'sparks float', buildHint: 'curl-noise particles' },
      { number: 5, term: 'smoke column', visibleChange: 'soft dark plume', buildHint: 'expanding sprites' },
      { number: 6, term: 'heat distortion', visibleChange: 'air ripples', buildHint: 'UV offset' },
      { number: 7, term: 'charred material', visibleChange: 'burnt logs glow in cracks', buildHint: 'emissive mask' },
      { number: 8, term: 'firelit shadows', visibleChange: 'shadows dance', buildHint: 'shadow-casting point light' },
      { number: 9, term: 'ground glow', visibleChange: 'warm circle', buildHint: 'light falloff' },
      { number: 10, term: 'night vignette', visibleChange: 'eye drawn to fire', buildHint: 'edge darkening' },
    ],
  },
  {
    id: 'movielook-storm',
    name: 'movielook-storm',
    group: 'MovieLook Vocabulary',
    version: '1.0.0',
    description:
      'Cinematic code-animation vocabulary for rain, thunder, rough weather. Use when the user asks for a movie-look animation, reel or Three.js scene involving rain, thunder, rough weather.',
    tags: ['movielook', 'storm', 'rain', 'thunder', 'lightning', 'threejs'],
    routingKeywords: ['storm', 'rain', 'thunder', 'lightning', 'puddle', 'ঝড়', 'বৃষ্টি', 'বজ্রপাত'],
    dependencies: ['movielook-vocabulary'],
    terms: [
      { number: 1, term: 'overcast buildup', visibleChange: 'sky darkens', buildHint: 'cloud density ramp' },
      { number: 2, term: 'rain sheets', visibleChange: 'layered rainfall', buildHint: 'instanced streaks' },
      { number: 3, term: 'splash rings', visibleChange: 'drops hit ground', buildHint: 'expanding decals' },
      { number: 4, term: 'puddle ripples', visibleChange: 'water reacts', buildHint: 'normal rings' },
      { number: 5, term: 'wind gusts', visibleChange: 'everything bends together', buildHint: 'shared noise' },
      { number: 6, term: 'lens droplets', visibleChange: 'water on camera', buildHint: 'refraction spots' },
      { number: 7, term: 'lightning bolt', visibleChange: 'branching strike', buildHint: 'midpoint displacement' },
      { number: 8, term: 'flash illumination', visibleChange: 'scene revealed briefly', buildHint: 'light spike' },
      { number: 9, term: 'rolling mist', visibleChange: 'low moving haze', buildHint: 'noise planes' },
      { number: 10, term: 'clearing light', visibleChange: 'storm breaks', buildHint: 'exposure and palette ease' },
    ],
  },
  {
    id: 'movielook-space',
    name: 'movielook-space',
    group: 'MovieLook Vocabulary',
    version: '1.0.0',
    description:
      'Cinematic code-animation vocabulary for spaceships, planets, stations. Use when the user asks for a movie-look animation, reel or Three.js scene involving spaceships, planets, stations.',
    tags: ['movielook', 'space', 'planet', 'spaceship', 'nebula', 'threejs'],
    routingKeywords: ['space', 'planet', 'spaceship', 'nebula', 'asteroid', 'মহাকাশ', 'গ্রহ'],
    dependencies: ['movielook-vocabulary'],
    terms: [
      { number: 1, term: 'greeble detail', visibleChange: 'hull feels huge', buildHint: 'instanced small parts' },
      { number: 2, term: 'rim lighting', visibleChange: 'ship separates from black', buildHint: 'strong back light' },
      { number: 3, term: 'planet atmosphere', visibleChange: 'blue edge halo', buildHint: 'fresnel shell' },
      { number: 4, term: 'nebula clouds', visibleChange: 'colored depth', buildHint: 'fbm skydome' },
      { number: 5, term: 'parallax starfield', visibleChange: 'sense of speed', buildHint: 'layered points' },
      { number: 6, term: 'engine plume', visibleChange: 'thrust visible', buildHint: 'additive noise cone' },
      { number: 7, term: 'hologram HUD', visibleChange: 'glowing interface', buildHint: 'scanline shader' },
      { number: 8, term: 'asteroid field', visibleChange: 'scale and danger', buildHint: 'instanced displaced rocks' },
      { number: 9, term: 'lens flare', visibleChange: 'bright star hits lens', buildHint: 'additive sprites' },
      { number: 10, term: 'warp streaks', visibleChange: 'jump to speed', buildHint: 'stretched stars' },
    ],
  },
  {
    id: 'movielook-cozy-interior',
    name: 'movielook-cozy-interior',
    group: 'MovieLook Vocabulary',
    version: '1.0.0',
    description:
      'Cinematic code-animation vocabulary for rooms, libraries, cafes. Use when the user asks for a movie-look animation, reel or Three.js scene involving rooms, libraries, cafes.',
    tags: ['movielook', 'interior', 'library', 'room', 'cafe', 'threejs'],
    routingKeywords: ['interior', 'room', 'library', 'cafe', 'cozy', 'window shaft', 'কক্ষ', 'গ্রন্থাগার'],
    dependencies: ['movielook-vocabulary'],
    terms: [
      { number: 1, term: 'room kitbashing', visibleChange: 'empty box furnished', buildHint: 'modular props' },
      { number: 2, term: 'window light shafts', visibleChange: 'sun enters room', buildHint: 'additive beam' },
      { number: 3, term: 'dust motes', visibleChange: 'air visible in light', buildHint: 'slow particles' },
      { number: 4, term: 'soft shadows', visibleChange: 'gentle edges', buildHint: 'PCF soft shadow' },
      { number: 5, term: 'bounce light fill', visibleChange: 'corners not black', buildHint: 'hemisphere light' },
      { number: 6, term: 'lamp warmth', visibleChange: 'pools of light', buildHint: 'warm point lights' },
      { number: 7, term: 'fabric roughness', visibleChange: 'soft cloth look', buildHint: 'high roughness' },
      { number: 8, term: 'curtain sway', visibleChange: 'breeze felt', buildHint: 'vertex wave' },
      { number: 9, term: 'cup steam', visibleChange: 'warm drink', buildHint: 'wispy sprites' },
      { number: 10, term: 'rain on window', visibleChange: 'calm outside mood', buildHint: 'droplet shader' },
    ],
  },
  {
    id: 'movielook-color-post',
    name: 'movielook-color-post',
    group: 'MovieLook Vocabulary',
    version: '1.0.0',
    description:
      'Cinematic code-animation vocabulary for final film look for any scene. Use when the user asks for a movie-look animation, reel or Three.js scene involving final film look for any scene.',
    tags: ['movielook', 'color', 'post', 'aces', 'bloom', 'threejs'],
    routingKeywords: ['color', 'post', 'aces', 'bloom', 'vignette', 'film grain', 'কালার গ্রেডিং'],
    dependencies: ['movielook-vocabulary'],
    terms: [
      { number: 1, term: 'linear color pipeline', visibleChange: 'correct light mixing', buildHint: 'sRGB output' },
      { number: 2, term: 'ACES tone mapping', visibleChange: 'highlights roll off', buildHint: 'renderer setting' },
      { number: 3, term: 'exposure animation', visibleChange: 'eye adapts', buildHint: 'eased exposure' },
      { number: 4, term: 'bloom', visibleChange: 'bright parts glow', buildHint: 'threshold and blur' },
      { number: 5, term: 'split toning', visibleChange: 'cool shadows, warm highlights', buildHint: 'shader by luminance' },
      { number: 6, term: 'contrast S-curve', visibleChange: 'punchier image', buildHint: 'curve in final pass' },
      { number: 7, term: 'vignette', visibleChange: 'focus to center', buildHint: 'radial darkening' },
      { number: 8, term: 'film grain', visibleChange: 'organic texture', buildHint: 'animated noise, subtle' },
      { number: 9, term: 'chromatic aberration', visibleChange: 'slight lens edge', buildHint: 'tiny RGB offset' },
      { number: 10, term: 'fade transition', visibleChange: 'clean scene change', buildHint: 'timed overlay' },
    ],
  },
  {
    id: 'movielook-magic-particles',
    name: 'movielook-magic-particles',
    group: 'MovieLook Vocabulary',
    version: '1.0.0',
    description:
      'Cinematic code-animation vocabulary for fantasy, portals, spells. Use when the user asks for a movie-look animation, reel or Three.js scene involving fantasy, portals, spells.',
    tags: ['movielook', 'particles', 'magic', 'portal', 'fireflies', 'threejs'],
    routingKeywords: ['magic', 'particles', 'portal', 'fireflies', 'dissolve', 'কণা'],
    dependencies: ['movielook-vocabulary'],
    terms: [
      { number: 1, term: 'GPU particles', visibleChange: 'thousands of points', buildHint: 'shader-driven motion' },
      { number: 2, term: 'curl noise flow', visibleChange: 'swirling paths', buildHint: 'curl of noise field' },
      { number: 3, term: 'additive glow', visibleChange: 'light builds up', buildHint: 'additive blending' },
      { number: 4, term: 'particle trails', visibleChange: 'ribbons of energy', buildHint: 'position history' },
      { number: 5, term: 'color over life', visibleChange: 'sparks cool and fade', buildHint: 'age ramp' },
      { number: 6, term: 'portal swirl', visibleChange: 'doorway of light', buildHint: 'polar UV distortion' },
      { number: 7, term: 'rune glow', visibleChange: 'symbols ignite', buildHint: 'animated emissive mask' },
      { number: 8, term: 'shockwave ring', visibleChange: 'impact felt', buildHint: 'expanding ring' },
      { number: 9, term: 'fireflies', visibleChange: 'gentle living lights', buildHint: 'wandering points' },
      { number: 10, term: 'dissolve effect', visibleChange: 'objects appear in sparks', buildHint: 'noise threshold' },
    ],
  },
  {
    id: 'movielook-sound',
    name: 'movielook-sound',
    group: 'MovieLook Vocabulary',
    version: '1.0.0',
    description:
      'Cinematic code-animation vocabulary for soundtrack made in code for any scene. Use when the user asks for a movie-look animation, reel or Three.js scene involving soundtrack made in code for any scene.',
    tags: ['movielook', 'sound', 'webaudio', 'sfx', 'soundtrack', 'threejs'],
    routingKeywords: ['sound', 'webaudio', 'riser', 'reverb', 'spatial panning', 'সাউন্ড'],
    dependencies: ['movielook-vocabulary'],
    terms: [
      { number: 1, term: 'ambient bed', visibleChange: 'world has air', buildHint: 'filtered noise in WebAudio' },
      { number: 2, term: 'wind layer', visibleChange: 'gusts follow visuals', buildHint: 'modulated filter' },
      { number: 3, term: 'water layer', visibleChange: 'waves heard', buildHint: 'enveloped noise' },
      { number: 4, term: 'impact SFX', visibleChange: 'actions land', buildHint: 'short low oscillator' },
      { number: 5, term: 'riser', visibleChange: 'tension builds', buildHint: 'upward sweep' },
      { number: 6, term: 'music pad', visibleChange: 'emotional base', buildHint: 'detuned oscillators' },
      { number: 7, term: 'beat sync', visibleChange: 'changes hit on rhythm', buildHint: 'one shared timeline' },
      { number: 8, term: 'spatial panning', visibleChange: 'sound follows object', buildHint: 'StereoPanner' },
      { number: 9, term: 'reverb space', visibleChange: 'room size felt', buildHint: 'generated impulse' },
      { number: 10, term: 'loudness balance', visibleChange: 'nothing clips', buildHint: 'gain and compressor' },
    ],
  },
];

export function findMovielookSkill(id: string): MovielookSkillDefinition | undefined {
  const norm = id.trim().toLowerCase();
  return MOVIELOOK_SKILLS.find((s) => s.id.toLowerCase() === norm);
}

export function getEnrichedMovielookSkill(skill: MovielookSkillDefinition) {
  return {
    ...skill,
    sharedRules: [...MOVIELOOK_SHARED_RULES],
    sharedWorkflow: [...MOVIELOOK_SHARED_WORKFLOW],
    terms: skill.terms.map((t) => {
      const recipe = getMovielookTermRecipe(skill.id, t.number);
      return {
        ...t,
        threeJsSnippet: recipe?.threeJsSnippet ?? t.buildHint,
        defaultParams: recipe?.defaultParams ?? {},
        verificationRule: recipe?.verificationRule ?? t.visibleChange,
        banglaNarrationLine: recipe?.banglaNarrationLine ?? `${t.term}। দৃশ্যে স্পষ্ট পরিবর্তন আসে।`,
        avoidList: recipe?.avoidList ?? 'Never write vague words like realistic, beautiful, or 4K.',
      };
    }),
    coreBlueprint: {
      timelineDefaults: MOVIELOOK_CORE_BLUEPRINT.timelineDefaults,
      performanceBudget: [...MOVIELOOK_CORE_BLUEPRINT.performanceBudget],
      historicalIslamicSafeguards: [...MOVIELOOK_CORE_BLUEPRINT.historicalIslamicSafeguards],
      singleHtmlTemplate: MOVIELOOK_CORE_BLUEPRINT.singleHtmlTemplate,
    },
  };
}

export function renderMovielookSkillMarkdown(skill: MovielookSkillDefinition): string {
  const enriched = getEnrichedMovielookSkill(skill);
  const lines: string[] = [
    '---',
    `name: ${skill.id}`,
    `description: "${skill.description.replace(/"/g, '\\"')}"`,
    `version: ${skill.version}`,
    `category: "${skill.group}"`,
    `tags: [${skill.tags.map((t) => `"${t}"`).join(', ')}]`,
    `dependencies: [${skill.dependencies.map((d) => `"${d}"`).join(', ')}]`,
    '---',
    '',
    `# ${skill.name}`,
    '',
    '## Core Rules (Hard Constraints)',
    ...MOVIELOOK_SHARED_RULES.map((r) => `- ${r}`),
    '',
    '## Execution Workflow',
    ...MOVIELOOK_SHARED_WORKFLOW.map((w, i) => `${i + 1}. ${w}`),
    '',
    '## 10 Technical Terms — Full Executable Blueprint',
    '| # | Term | Visible Change | Default Params | Bangla Reel Narration (≤9 words) |',
    '|---|---|---|---|---|',
    ...enriched.terms.map(
      (t) =>
        `| ${t.number}/10 | **${t.term}** | ${t.visibleChange} | \`${JSON.stringify(t.defaultParams)}\` | ${t.banglaNarrationLine} |`
    ),
    '',
    '## Code Recipes, Toggle Checks & Anti-Patterns',
    ...enriched.terms.flatMap((t) => [
      `### ${t.number}/10 — ${t.term}`,
      `- **Code / Shader Recipe:** \`${t.threeJsSnippet}\``,
      `- **Toggle Verification:** ${t.verificationRule}`,
      `- **Avoid:** ${t.avoidList}`,
      '',
    ]),
    '## Shared Timeline & Performance Budget',
    `- **Total Length:** ${MOVIELOOK_CORE_BLUEPRINT.timelineDefaults.totalDurationSec}s (${MOVIELOOK_CORE_BLUEPRINT.timelineDefaults.hookBlockoutSec} | ${MOVIELOOK_CORE_BLUEPRINT.timelineDefaults.stepIntervalSec} | ${MOVIELOOK_CORE_BLUEPRINT.timelineDefaults.payoffSec})`,
    `- **Mandatory Time Arc:** ${MOVIELOOK_CORE_BLUEPRINT.timelineDefaults.timeArc}`,
    ...MOVIELOOK_CORE_BLUEPRINT.performanceBudget.map((p) => `- ${p}`),
    '',
    '## Single-HTML Three.js Starter Skeleton (Pinned v0.170.0)',
    '```html',
    MOVIELOOK_CORE_BLUEPRINT.singleHtmlTemplate,
    '```',
  ];

  if (skill.hiwsNote) {
    lines.push('', '## HIWS Compatibility & Safeguard Note', `- ${skill.hiwsNote}`);
  }

  lines.push(
    '',
    '## Honest Scope & Islamic Safeguards',
    ...MOVIELOOK_CORE_BLUEPRINT.historicalIslamicSafeguards.map((s) => `- ${s}`),
    '- Pre-production code-animation instructions only — does NOT render MP4 files directly (screen-record Claude preview for MP4).',
    ''
  );
  return lines.join('\n');
}
