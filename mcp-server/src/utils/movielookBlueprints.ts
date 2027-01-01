/**
 * MovieLook Deep Instructional Blueprints (21 Skills x 10 Terms = 210 Recipes).
 *
 * Pure, runtime-agnostic module (zero `node:*` imports) compatible with
 * Cloudflare Workers, Express, and stdio MCP transports.
 *
 * Gives Claude concrete Three.js / GLSL / WebAudio code recipes, numeric
 * defaults, before/after toggle checks, and concise Bangla reel narrations
 * (max 9 words) so it never has to guess from a 1-line description.
 */

export interface MovielookTermRecipe {
  threeJsSnippet: string;
  defaultParams: Record<string, number | string>;
  verificationRule: string;
  banglaNarrationLine: string;
  avoidList: string;
}

export const MOVIELOOK_CORE_BLUEPRINT = {
  singleHtmlTemplate: `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>html,body{margin:0;height:100%;overflow:hidden;background:#090b10;font-family:system-ui,sans-serif}
canvas{display:block;width:100%;height:100%}.hud{position:fixed;left:12px;bottom:12px;color:#fff;font-size:13px;background:rgba(0,0,0,.55);padding:8px 12px;border-radius:10px;backdrop-filter:blur(6px)}
.hud button{margin-right:6px;padding:4px 8px;border:0;border-radius:6px;cursor:pointer}.stages{position:fixed;right:12px;top:12px;max-height:70vh;overflow:auto;color:#fff;font-size:11px;background:rgba(0,0,0,.5);padding:8px;border-radius:10px}</style>
</head><body>
<div class="hud"><strong id="stageLbl">0/10 Plain Blockout</strong><br><button id="playBtn">Pause</button><button id="replayBtn">Replay</button></div>
<div class="stages" id="stageToggles"></div>
<script type="module">
import * as THREE from 'https://unpkg.com/three@0.170.0/build/three.module.js';
const mulberry32 = (a) => () => { let t = a += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rng = mulberry32(42);
const ease = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 400);
// Single elapsed timeline: 0..3s blockout, then 10 terms x 3s = 30s, then 7s payoff (40s total)
const DURATION = 40, STEP_SEC = 3, BLOCKOUT_END = 3;
let elapsed = 0, playing = true, last = performance.now();
const manual = new Array(10).fill(null);
function activeStageCount(t){ return Math.max(0, Math.min(10, Math.floor((t - BLOCKOUT_END) / STEP_SEC) + 1)); }
function isEnabled(i, t){ return manual[i] !== null ? manual[i] : i < activeStageCount(t); }
function applyStages(t){ /* toggle stage i visibility/uniforms smoothly with ease(clamp01(...)) */ }
function loop(now){
  const dt = Math.min((now - last) / 1000, 0.05); last = now;
  if (playing) elapsed = (elapsed + dt) % DURATION;
  applyStages(elapsed); renderer.render(scene, camera); requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
</script></body></html>`,
  timelineDefaults: {
    totalDurationSec: 40,
    hookBlockoutSec: '0-3s (plain blockout, split-screen hook)',
    stepIntervalSec: '3s per term (10 steps = 3-33s)',
    payoffSec: '33-40s (full look payoff + time-arc night hold + CTA)',
    timeArc: 'midday (0-12s) -> sunset (12-22s) -> dusk (22-30s) -> night (30-40s)',
    aspectPresets: { '9:16': 'FOV 52, safe bottom 20%', '16:9': 'FOV 42, 2.39:1 optional bars', '1:1': 'FOV 46, centered subject' },
  },
  performanceBudget: [
    'Cap renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)).',
    'Use InstancedMesh for repeated rocks, trees, grass, buildings, rain, stars.',
    'Max 1–2 shadow-casting lights; keep shadow map 1024–2048.',
    'Clamp frame delta: dt = Math.min(rawDt, 0.05) so tab-switches never break motion.',
    'Use pure procedural geometry/CanvasTexture/ShaderMaterial — zero external textures or unpinned CDN addons.',
  ],
  historicalIslamicSafeguards: [
    'Never depict Prophet Muhammad ﷺ visually in any rigged character, silhouette, or light-figure.',
    'In pre-modern Islamic scenes, replace neon/cyberpunk/LED terms with brass oil-lamp glow, hanging lantern pools, and moonlight rim.',
    'Replace holographic HUD or modern signage with parchment manuscripts, geometric lattice (mashrabiya), or astrolabes.',
  ],
} as const;

const r = (
  threeJsSnippet: string,
  defaultParams: Record<string, number | string>,
  verificationRule: string,
  banglaNarrationLine: string,
  avoidList: string
): MovielookTermRecipe => ({ threeJsSnippet, defaultParams, verificationRule, banglaNarrationLine, avoidList });

export const MOVIELOOK_TERM_RECIPES: Record<string, MovielookTermRecipe[]> = {
  'movielook-vocabulary': [
    r('pos.y += fbm(pos.xz * freq) * amp; geo.computeVertexNormals();', { freq: 0.12, amp: 2.2 }, 'Flat cube/plane silhouettes break into organic contours.', 'জিওমেট্রি ব্রেক। সমতল ব্লক ভেঙে বাস্তব আকার নেয়।', 'Never write "make geometry realistic".'),
    r('const group = new THREE.Group(); // add beveled roof, arch, trim, mullions', { bevel: 0.06, segments: 2 }, 'Bare boxes gain readable architectural trim and bevels.', 'ডিটেইল মডেলিং। সাধারণ বক্সে জানালা, খিলান ও নকশা আসে।', 'Avoid cluttered micro-noise invisible from hero camera.'),
    r('const im = new THREE.InstancedMesh(geo, mat, count); // seeded positions', { count: 400, minScale: 0.7 }, 'Empty ground fills organically with varied clustered props.', 'স্ক্যাটার। ফাঁকা মাঠ ভরে ওঠে গাছ ও পাথরে।', 'Do not use Math.random(); always use seeded PRNG.'),
    r('new THREE.MeshStandardMaterial({ map, roughnessMap, bumpMap, roughness: 0.85 })', { roughness: 0.82, metalness: 0.05 }, 'Uniform plastic sheen becomes matte weathered grain.', 'ম্যাটেরিয়াল। প্লাস্টিক ভাব দূর হয়ে প্রকৃত টেক্সচার আসে।', 'No plastic roughness <0.25 on stone or plaster.'),
    r('sun.position.setFromSphericalCoords(50, phi, theta); dirLight.castShadow = true;', { phiDeg: 72, shadowMap: 2048 }, 'Long soft shadows sculpt depth as sun drops.', 'শ্যাডো ও সময়। দীর্ঘ ছায়ায় দৃশ্যে গভীরতা ফুটে ওঠে।', 'Avoid flat noon ambient-only lighting.'),
    r('new THREE.ShaderMaterial({ uniforms: { uTime }, vertexShader, fragmentShader })', { waveAmp: 0.35, speed: 1.0 }, 'Water/sand/snow surfaces visibly animate and react.', 'সারফেস শেডার। পানি, বালি বা বরফ জীবন্ত হয়ে ওঠে।', 'Keep shader math NaN-safe (max(x, 0.0001)).'),
    r('new THREE.ShaderMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })', { opacity: 0.14, density: 0.025 }, 'Air catches visible light shafts and hazy depth.', 'ভলিউমেট্রিক। বাতাসে আলোর রশ্মি ও কুয়াশা ভাসে।', 'Avoid milky whiteout fog hiding foreground hero.'),
    r('mat.emissive.setHex(0xffb454); mat.emissiveIntensity = 1.6;', { color: '#ffb454', intensity: 1.6 }, 'Warm lanterns/windows anchor dusk and night frames.', 'এমিসিভ। অন্ধকারে প্রদীপ ও জানালার উষ্ণ আলো জ্বলে।', 'Swap neon to oil-lamp glow in historical scenes.'),
    r('const pts = new THREE.Points(bufGeo, ptsMat); // curl/drift update by uTime', { count: 600, size: 0.08 }, 'Drifting dust, embers, rain, or fireflies fill air.', 'পার্টিকেল। বাতাসে ধূলিকণা, বৃষ্টি বা স্ফুলিঙ্গ উড়ে।', 'Never spawn particles frozen or too large.'),
    r('renderer.toneMapping = THREE.ACESFilmicToneMapping; // + bloom + grade + vignette', { exposure: 1.08, bloom: 0.35 }, 'Final frame hits cinema contrast and soft highlight roll-off.', 'পোস্ট প্রসেসিং। কালার গ্রেডিং ও ব্লুমে সিনেমার লুক আসে।', 'No harsh over-bloom washing out details.'),
  ],
  'movielook-terrain': [
    r('const h = fbm(x * 0.08, z * 0.08, 4) * 8.0; pos.setY(i, h);', { octaves: 4, freq: 0.08, amp: 8 }, 'Smooth plane turns into rolling rocky hills.', 'নয়েজ ডিসপ্লেসমেন্ট। সমতল মাটি উঁচুনিচু পাহাড় হয়ে যায়।', 'Call computeVertexNormals() after displacement.'),
    r('const r = 1.0 - Math.abs(noise(p)); h += Math.pow(r, 2.0) * amp;', { octaves: 5, ridgePow: 2.0 }, 'Rounded bumps sharpen into dramatic mountain crests.', 'রিজড ফ্র্যাক্টাল। ভোঁতা টিলায় ধারালো পাহাড়ের চূড়া ওঠে।', 'Avoid overly spiky needle terrain.'),
    r('if (slope > 0.35) h = mix(h, neighborAvg, erosionFactor);', { slopeMin: 0.35, factor: 0.5 }, 'Slopes carve smooth gullies and talus aprons.', 'ইরোশন শেপিং। ঢালে বৃষ্টির খাঁজ ও ক্ষয়ের দাগ পড়ে।', 'Keep ridge silhouettes crisp, do not over-smooth.'),
    r('float g = smoothstep(0.65, 0.9, vNormal.y); col = mix(rockCol, grassCol, g);', { grassSlope: 0.72 }, 'Flat terraces turn grassy while steep cliffs show stone.', 'স্লোপ টেক্সচার। সমতলে ঘাস, খাড়া ঢালে নগ্ন পাথর।', 'Avoid flat single-color terrain material.'),
    r('im.setMatrixAt(i, dummy.matrix); // filter slope < 0.75, seeded scale', { boulders: 180, scaleRange: '0.4-1.8' }, 'Scattered boulders break straight cliff silhouettes.', 'রক স্ক্যাটার। পাথর ছড়িয়ে পড়ে পাহাড়ের কিনারা ভাঙে।', 'Sink rocks 25% into slope so none float.'),
    r('vec3 w = abs(vN); w /= (w.x + w.y + w.z); col = tx*w.x + ty*w.y + tz*w.z;', { uvScale: 0.15 }, 'Vertical cliffs stop stretching textures vertically.', 'ট্রাইপ্ল্যানার। খাড়া পাহাড়ে টেনে ধরা টেক্সচার ঠিক হয়।', 'No planar-only UV on cliffs.'),
    r('fogFactor = exp(-pow(max(worldY - fogBase, 0.0) * density, 2.0));', { fogBase: -2, density: 0.12 }, 'Low valleys fill softly with misty depth.', 'হাইট ফগ। নিচু উপত্যকা হালকা কুয়াশায় ডুবে যায়।', 'Keep foreground hero ridge above fog cap.'),
    r('col = mix(col, skyHorizon, smoothstep(40.0, 220.0, dist));', { nearDist: 40, farDist: 220 }, 'Distant mountain layers fade toward pale sky blue.', 'অ্যারিয়াল পারসপেক্টিভ। দূরের পাহাড় নীলচে আভায় মিলিয়ে যায়।', 'Match sky horizon hex to fog color.'),
    r('float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0); col += sunCol * rim * 0.6;', { rimPow: 3.0, gain: 0.6 }, 'Backlit ridge edges glow cleanly against deep shadow.', 'রিম লাইট। সূর্যের আলোয় পাহাড়ের কিনারা উজ্জ্বল হয়।', 'Keep rim subtle; never clip ridges to white.'),
    r('// split-tone: shadowTint #1f334d, highlightTint #ffb673, low sun elevation', { sunElevDeg: 11, warmth: 0.45 }, 'Scene shifts to warm peaks and cool slate shadows.', 'গোল্ডেন আওয়ার। উষ্ণ চূড়া ও শীতল ছায়ার সিনেম্যাটিক রঙ।', 'Do not apply before sky/light shift.'),
  ],
  'movielook-ocean': [
    r('p.x += Q * A * D.x * cos(w*dot(D,xz) + phi*t); p.y += A * sin(...);', { waves: 4, steepness: 0.32 }, 'Flat blue sheet rolls into curved directional swells.', 'গার্স্টনার ওয়েভ। সমতল পানি গড়িয়ে চলা ঢেউ হয়ে যায়।', 'Sum steepness Q <= 1.0 to avoid self-intersection.'),
    r('vec3 n = normalize(nA(uv + t*0.03) + nB(uv*1.7 - t*0.02));', { tileScale: 6.0, speed: 0.03 }, 'Broad swells gain crisp wind-driven micro-ripples.', 'নরমাল রিপলস। ঢেউয়ের গায়ে সূক্ষ্ম বাতাসের ঢেউ খেলে।', 'Avoid tiling seams by using coprime speeds.'),
    r('float F = 0.02 + 0.98 * pow(1.0 - max(dot(N, V), 0.0), 5.0);', { F0: 0.02 }, 'Grazing horizon reflects sky while top-down sees depth.', 'ফ্রেনেল রিফ্লেকশন। দিগন্তের পানি আকাশের প্রতিচ্ছবি ধরে।', 'Never set 100% mirror reflection straight down.'),
    r('vec3 c = mix(shallowTeal, deepNavy, 1.0 - exp(-depth * 0.45));', { shallow: '#1d8a8a', deep: '#071b33' }, 'Coastal shallows turn turquoise and open sea deep navy.', 'ডেপথ অ্যাবসর্পশন। অগভীর পানি ফিরোজা, গভীর সমুদ্র গাঢ় নীল।', 'Avoid uniform neon-blue water.'),
    r('float foam = smoothstep(0.55, 0.95, crest) + smoothstep(0.9, 0.0, depth);', { crestMin: 0.55, shoreDepth: 0.9 }, 'White sea-foam traces wave peaks and rocky shoreline.', 'ফোম মাস্ক। ঢেউয়ের চূড়া ও তীরে সাদা ফেনা জমে।', 'Break foam mask with noise so edges look organic.'),
    r('float spec = pow(max(dot(reflect(-L, N), V), 0.0), 180.0) * 2.5;', { shininess: 180, strength: 2.5 }, 'Dancing sun-glitter lane points straight to sun disk.', 'সান গ্লিটার। সূর্যের দিকে পানিতে ঝলমলে আলোর পথ তৈরি হয়।', 'Keep sun low enough for dramatic streak.'),
    r('boat.position.y = waveH(x, z, t); boat.rotation.set(pitch, yaw, roll);', { sampleOffset: 1.2 }, 'Hull pitches and rolls physically on incoming swells.', 'বয়ান্সি মোশন। নৌকা সত্যিকারের ঢেউয়ে দোল খায়।', 'Avoid rigid sine bob detached from shader waves.'),
    r('// trailing ribbon mesh fading alpha by age behind stern', { ribbonLen: 14, fadeSec: 3.5 }, 'Moving boat carves a fading white V-shaped wake.', 'ওয়েক ট্রেইল। চলন্ত নৌকার পেছনে ফেনার রেখা ছড়ায়।', 'Match wake fade speed to boat velocity.'),
    r('// instanced burst droplets triggered when crest > threshold near rock', { droplets: 120, gravity: -9.8 }, 'Impact points burst with animated upward spray mist.', 'স্প্রে পার্টিকেল। পাথরে ঢেউ ভেঙে পানির ছিটা ছড়িয়ে পড়ে।', 'Do not emit spray continuously on calm water.'),
    r('scene.fog = new THREE.FogExp2(horizonHex, 0.008);', { density: 0.008 }, 'Distant water edge dissolves softly into sky glow.', 'হরাইজন হেজ। দূরের সমুদ্র আর আকাশ একসাথে মিশে যায়।', 'Eliminate hard flat horizon line.'),
  ],
  'movielook-sky-weather': [
    r('vec3 sky = mix(horizonCol, zenithCol, pow(max(dir.y, 0.0), 0.55));', { power: 0.55 }, 'Solid background becomes a deep vertical sky dome.', 'গ্রেডিয়েন্ট স্কাই। একরঙা আকাশে গভীর রঙের স্তর আসে।', 'Use BackSide sphere following camera position.'),
    r('// blend Rayleigh blue midday -> Mie warm amber sunset by sun dot', { sunElev: '0..70deg' }, 'Sky shifts organically from crisp noon blue to dusk amber.', 'অ্যাটমোস্ফেরিক স্ক্যাটারিং। দুপুরের নীল আকাশ লালচে গোধূলিতে বদলায়।', 'Never jump sun color abruptly.'),
    r('float d = smoothstep(coverage, 1.0, fbm(uv + uTime * speed));', { coverage: 0.48, layers: 2 }, 'Flat sky fills with layered drifting cloud decks.', 'ভলিউমেট্রিক ক্লাউড। আকাশে স্তরযুক্ত নরম মেঘ ভেসে বেড়ে।', 'Avoid heavy raymarch >24 steps on mobile.'),
    r('// project scrolling cloud fbm onto ground directional light intensity', { contrast: 0.35 }, 'Soft shadow patches glide steadily across landscape.', 'ক্লাউড শ্যাডো। মাটির ওপর মেঘের চলন্ত ছায়া পড়ে।', 'Keep shade contrast subtle (20–35%).'),
    r('float halo = exp(-acos(dot(dir, sunDir)) * 18.0) + smoothstep(...);', { diskRad: 0.03, haloExp: 18 }, 'Crisp sun core blooms softly inside warm halo.', 'সান ডিস্ক হ্যালো। সূর্যের চারপাশে নরম আলোর বলয় জ্বলে।', 'Avoid flat yellow disc without atmospheric glow.'),
    r('// keyframe interpolate palette array: midday -> sunset -> dusk -> night', { keys: 4 }, 'Entire world transitions smoothly across four times of day.', 'টুইলাইট ট্রানজিশন। দিন থেকে গোধূলি হয়ে রাতে রঙ বদলায়।', 'Time arc is mandatory in MovieLook reels.'),
    r('// Points on shell: alpha = 0.4 + 0.6 * sin(uTime * freq + phase)', { stars: 900, minElev: 0.08 }, 'Night sky reveals subtly twinkling varied stars.', 'স্টারফিল্ড টুইঙ্কল। রাতের আকাশে ঝিকিমিকি তারা জেগে ওঠে।', 'Fade stars to zero during bright midday.'),
    r('// soft moon disc + cool directional key #9bb8ff intensity 0.45', { moonHex: '#9bb8ff', intensity: 0.45 }, 'Cool moonlight shapes night silhouettes without black crush.', 'মুন গ্লো। রাতের দৃশ্যে শীতল চাঁদের আলো পড়ে।', 'Do not leave night scenes pitch black.'),
    r('if (flash > 0) renderer.toneMappingExposure = base + flash * 1.4;', { peakFlash: 1.4, decayMs: 180 }, 'Brief lightning spike reveals cloud underside and terrain.', 'লাইটনিং ফ্ল্যাশ। বিজলির ঝলকে মুহূর্তেই আকাশ আলোকিত হয়।', 'Never strobe rapidly (>1 flash/sec).'),
    r('// additive spectral arc opposite sunDir after rain fades', { innerDeg: 40, outerDeg: 42 }, 'Soft translucent rainbow bridges clearing sky.', 'রেনবো আর্ক। বৃষ্টির পর আকাশে মৃদু রঙধনু ভেসে ওঠে।', 'Keep rainbow opacity <=0.25 so it feels real.'),
  ],
  'movielook-underwater': [
    r('float c = pow(voronoi(uv * 8.0 + t * 0.4), 3.0) * atten;', { scale: 8, intensity: 0.8 }, 'Seabed dances with animated sunlight ripple nets.', 'কস্টিক্স। সমুদ্রতলে সূর্যের আলোর নেচে ওঠা নকশা পড়ে।', 'Fade caustics cleanly with water depth.'),
    r('vec3 att = exp(-dist * vec3(0.18, 0.06, 0.02)); col *= att;', { redFalloff: 0.18, blueFalloff: 0.02 }, 'Warm reds vanish first leaving deep cyan-blue distance.', 'ডেপথ ফলঅফ। দূরে লাল রঙ হারিয়ে নীল আভা ছড়ায়।', 'Do not apply uniform gray fog underwater.'),
    r('// crossed additive cone planes swaying slowly from surface', { shafts: 6, opacity: 0.11 }, 'Diagonal shafts slice downward from overhead ripples.', 'গড রেজ। ওপর থেকে আলোর স্তম্ভ পানির নিচে নামে।', 'Always set depthWrite: false on shafts.'),
    r('// wrapping Points drifting slowly downward & sideways', { specks: 500, size: 0.04 }, 'Fine organic plankton specks convey thick water volume.', 'মেরিন স্নো। পানির ভেতর ক্ষুদ্র কণা ভেসে থাকে।', 'Avoid fast snow-storm speeds underwater.'),
    r('// steer each fish with separation + alignment + cohesion vectors', { fishCount: 60, speed: 2.2 }, 'Schools bank and turn smoothly as a living swarm.', 'বয়েড স্কুলিং। মাছের ঝাঁক একসাথে বাঁক নিয়ে সাঁতরায়।', 'Keep fish clear of coral collision spheres.'),
    r('pos.x += sin(uTime * 1.5 + pos.y * 0.8) * pow(uv.y, 1.5) * 0.4;', { swayAmp: 0.4, speed: 1.5 }, 'Seaweed ribbons bend smoothly from anchored bases.', 'কেল্প সোয়ে। সামুদ্রিক উদ্ভিদ স্রোতের তালে দোলে।', 'Lock base vertex y=0 so stems stay planted.'),
    r('// upward wobble: x += sin(t*4 + id) * 0.06; scale up with age', { bubbles: 90, riseSpeed: 1.4 }, 'Bubbles wobble and expand gently toward surface.', 'বাবল ট্রেইল। নিচ থেকে বুদ্বুদ দুলে দুলে ওপরে ওঠে।', 'Avoid straight linear vertical streams.'),
    r('uv += vec2(sin(uv.y*20+t), cos(uv.x*18+t)) * 0.0025;', { distortion: 0.0025 }, 'Frame breathes with subtle liquid refraction shimmer.', 'ওয়াটার ডিস্টর্শন। পুরো দৃশ্যে হালকা পানির ঢেউ লাগে।', 'Keep distortion tiny so text stays sharp.'),
    r('emissiveIntensity = 0.6 + 0.8 * (0.5 + 0.5 * sin(t * 2.0 + phase));', { pulseHz: 0.32 }, 'Deep creatures softly pulse with cool cyan-teal light.', 'বায়োলুমিনেসেন্স। গভীর অন্ধকারে প্রাণীর গায়ে নরম আলো জ্বলে।', 'Keep neon bloom restrained.'),
    r('// soft circle-of-confusion blur weighted by abs(depth - focus)', { focusDist: 8, aperture: 0.012 }, 'Hero fish stays razor sharp while reef melts soft.', 'ডেপথ অব ফিল্ড। মূল মাছে ফোকাস, পেছনের অংশ নরম ঝাপসা।', 'Animate focus cleanly without popping.'),
  ],
  'movielook-camera': [
    r('camera.fov = 52; camera.position.set(0, 18, 36); camera.lookAt(0, 2, 0);', { fov: 52, elevY: 18 }, 'High wide opening maps entire geography immediately.', 'এস্টাব্লিশিং শট। শুরুতেই পুরো দৃশ্য ও পরিবেশ দেখা যায়।', 'Avoid tight cropped opening losing context.'),
    r('camera.position.lerpVectors(startPos, heroOffset, ease(tNorm));', { travelPct: 0.35 }, 'Measured glide draws viewer straight toward focal hero.', 'ডলি ইন। ক্যামেরা ধীরে ধীরে মূল বিষয়ের কাছে যায়।', 'Use eased lerp, never linear stop.'),
    r('cam.setFromSphericalCoords(radius, polar, startAz + t * span);', { arcDeg: 110, radius: 18 }, 'Camera orbits smoothly showcasing 3D parallax depth.', 'অরবিট শট। ক্যামেরা মূল বস্তুর চারপাশে মসৃণভাবে ঘোরে।', 'Keep horizon level (zero unwanted Dutch roll).'),
    r('camera.position.y = mix(2.2, 14.0, ease(tNorm)); camera.lookAt(hero);', { startY: 2.2, endY: 14 }, 'Graceful vertical lift unveils scale over foreground.', 'ক্রেন রাইজ। নিচ থেকে ধীরে ওপরে উঠে বিশালতা দেখায়।', 'Pair lift with slight downward lookAt tilt.'),
    r('// place arch/foliage frame at 25% of hero distance from lens', { fgRatio: 0.25 }, 'Foreground frame sweeps past faster creating cinema depth.', 'প্যারালাক্স লেয়ার। সামনের ও পেছনের বস্তু আলাদা গতিতে সরে।', 'Never obscure hero face or key prop.'),
    r('focusDist = mix(fgDist, bgDist, ease(smoothstep(0.4, 0.7, tNorm)));', { transitionSec: 2.0 }, 'Crisp focus glides deliberately from near prop to hero.', 'র‍্যাক ফোকাস। ফোকাস নরমভাবে সামনের বস্তু থেকে দূরে সরে।', 'Do not snap focus instantaneously.'),
    r('const offset = rightVec.clone().multiplyScalar(shift); lookAt.add(offset);', { shiftPct: 0.16 }, 'Subject sits on power-point thirds with clean lead room.', 'রুল অব থার্ডস। মূল বিষয়কে ফ্রেমের সুষম অংশে রাখা হয়।', 'Avoid dead-center framing on every shot.'),
    r('cam.rotation.z += fbm1D(t * 1.4) * 0.004; cam.position.y += ...', { amp: 0.004, freq: 1.4 }, 'Feather-light drift feels operator-held, not robotic.', 'হ্যান্ডহেল্ড মাইক্রো-শেক। সূক্ষ্ম দোলায় মানবিক ক্যামেরার অনুভূতি আসে।', 'Zero aggressive jarring screen shake.'),
    r('const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");', { tension: 0.5 }, 'Multi-point camera flight turns with silky continuity.', 'স্প্লাইন পাথ। ক্যামেরা ঝাঁকুনি ছাড়া মসৃণ বাঁক নেয়।', 'Keep control points evenly spaced.'),
    r('// top/bottom CSS bars: height 11% (optional off in 9:16 reels)', { ratio: '2.39:1', barColor: '#000' }, 'Widescreen bars lock unmistakable cinema aspect ratio.', 'লেটারবক্স ফ্রেমিং। সিনেমার মতো চওড়া অনুপাতে ফ্রেম লক হয়।', 'Disable thick bars on 9:16 mobile reels.'),
  ],
  'movielook-smooth-motion': [
    r('const dt = Math.min((now - last) / 1000, 0.05); elapsed += dt;', { maxDt: 0.05 }, 'Identical playback speed across 30, 60, and 120 Hz screens.', 'ডেল্টা-টাইম। সব স্ক্রিনে অ্যানিমেশন একই স্বাভাবিক গতিতে চলে।', 'Never write x += 0.01 per frame without dt.'),
    r('const e = t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t+2, 3)/2;', { curve: 'easeInOutCubic' }, 'Mechanical linear starts soften into weighted glides.', 'ইজ ইন-আউট। শুরু আর শেষ হয় নরম ও স্বাভাবিক গতিতে।', 'No linear robotic pop-ins between stages.'),
    r('const ant = -Math.sin(clamp01(u / 0.2) * Math.PI) * 0.12;', { pullback: 0.12, leadPct: 0.2 }, 'Small pull-back primes the eye before big reveal.', 'অ্যান্টিসিপেশন। বড় নড়াচড়ার আগে ছোট্ট প্রস্তুতি দেখা যায়।', 'Keep anticipation brief (<0.3s).'),
    r('const y = 1 - Math.exp(-6*u) * Math.cos(12*u);', { damping: 6, freq: 12 }, 'Popping parts bounce slightly and settle with weight.', 'ওভারশুট সেটেল। অংশগুলো হালকা দুলে জায়গামতো স্থির হয়।', 'Avoid endless rubbery oscillation.'),
    r('childRot += (parentRot - childRot) * (1 - Math.exp(-k * dt));', { lagK: 5.5 }, 'Sails, cloth, and branches trail main motion gracefully.', 'ফলো-থ্রু। মূল নড়াচড়ার পর বাড়তি অংশ কিছুটা পরে থামে।', 'Do not bind lag directly to frame rate.'),
    r('const pos = p0*(1-u)^2 + 2*c*(1-u)*u + p1*u^2;', { curve: 'quadraticBezier' }, 'Moving objects sweep through natural organic arcs.', 'আর্ক মোশন। সোজা রেখার বদলে বস্তু বাঁকা পথে চলে।', 'Avoid straight diagonal mechanical sliding.'),
    r('const sy = 1 + stretch; const sxz = 1 / Math.sqrt(sy);', { maxStretch: 0.18 }, 'Impacts convey real mass while preserving volume.', 'স্কোয়াশ অ্যান্ড স্ট্রেচ। ভর ও স্থিতিস্থাপকতা চোখে স্পষ্ট হয়।', 'Keep <=18% for dignified documentary feel.'),
    r('const localU = clamp01((t - i * 0.08) / 0.55);', { staggerSec: 0.08, dur: 0.55 }, 'Trees, bricks, or lamps ripple onto screen in waves.', 'স্ট্যাগার্ড টাইমিং। জিনিসগুলো একসাথে না এসে ধাপে ধাপে আসে।', 'Never pop 200 props on the exact same frame.'),
    r('group.position.y += Math.sin(elapsed * 1.1) * 0.03;', { freqHz: 0.18, amp: 0.03 }, 'Nothing ever looks frozen during long holds.', 'আইডল ব্রিদিং। স্থির দৃশ্যেও মৃদু প্রাণের ছোঁয়া থাকে।', 'Keep breath amplitude micro-subtle.'),
    r('const a = (elapsed / DURATION) * Math.PI * 2; // sin(a), cos(a)', { duration: 40 }, 'Frame 0 and final frame match with zero jump.', 'সিমলেস লুপ। শেষ ফ্রেম থেকে শুরুতে ফিরলে কোনো ঝাঁকুনি নেই।', 'Avoid non-periodic random drift across loop seam.'),
  ],
  'movielook-character': [
    r('// Build distinct head/shoulder/robe ratio tested as pure black silhouette', { ratio: 'tall vs compact' }, 'Characters stay instantly recognizable even in shadow.', 'সিলুয়েট ডিজাইন। ছায়াতেও চরিত্রকে আলাদা চেনা যায়।', 'Never depict Prophet Muhammad ﷺ.'),
    r('root.add(hips); hips.add(torso, legL, legR); torso.add(head, armL, armR);', { joints: 8 }, 'Limbs pivot cleanly from sockets with zero detachment.', 'রিগিং। জোড়াগুলো নিখুঁতভাবে ঘুরে শরীর নড়াচড়া করে।', 'Never rotate detached meshes around world origin.'),
    r('const stride = sin(phase); hips.y = base + abs(cos(phase)) * 0.08;', { speed: 1.6, bob: 0.08 }, 'Balanced contact, down, passing, and up poses.', 'ওয়াক সাইকেল। হাঁটার ছন্দ ও শরীরের ওঠানামা স্বাভাবিক হয়।', 'Avoid stiff sliding feet.'),
    r('// clamp stance foot Y=0 and hold world X until swing phase begins', { lockPhase: '0..0.5' }, 'Support foot anchors firmly to ground with zero skate.', 'ফুট প্ল্যান্টিং। হাঁটার সময় পা মাটিতে আটকে থাকে, পিছলায় না।', 'Always verify against ground plane height.'),
    r('// 2-bone law of cosines IK for knee bend toward terrain height', { upperLen: 0.45, lowerLen: 0.45 }, 'Legs bend naturally on stairs, dunes, or slopes.', 'ইনভার্স কাইনেম্যাটিক্স। ঢালু মাটিতেও পা সঠিকভাবে বসে।', 'Clamp target distance < 99% limb sum.'),
    r('if (blinkTimer < 0.12) eyeGroup.scale.y = 0.08;', { intervalSec: '2.5-5.0' }, 'Irregular blinks give quiet warmth and alertness.', 'আই ব্লিঙ্কস। চোখের পলক পড়ায় চরিত্র জীবন্ত লাগে।', 'Avoid metronomic exact-interval blinking.'),
    r('head.rotation.y = damp(head.rotation.y, targetYaw, 4.0, dt);', { maxYawDeg: 50, k: 4 }, 'Head turns gently to track focal props or light.', 'হেড লুক-অ্যাট। চরিত্র স্বাভাবিকভাবে আশপাশের দিকে তাকায়।', 'Clamp neck angle so it never snaps backward.'),
    r('// 3-node spring chain trailing head/shoulders for scarf or cloak hem', { nodes: 3, stiffness: 12 }, 'Cloak and sash drift behind movement organically.', 'সেকেন্ডারি মোশন। পোশাকের আঁচল নড়াচড়ার পর হালকা দোলে।', 'Avoid stiff plywood-like cloaks.'),
    r('new THREE.MeshToonMaterial({ gradientMap: threeStepDataTex })', { bands: 3 }, 'Clean stepped light/shadow bands unify stylized art.', 'টুন র‍্যাম্প শেডিং। পরিষ্কার ও শৈল্পিক আলোর স্তর তৈরি হয়।', 'Use NearestFilter on gradientMap.'),
    r('// soft radial alpha disc under root.xz, scale slightly by height', { radius: 0.55, opacity: 0.35 }, 'Character locks solidly to floor with grounded weight.', 'কন্টাক্ট শ্যাডো। পায়ের নিচে নরম ছায়ায় ওজন বোঝা যায়।', 'Never let character appear floating.'),
  ],
  'movielook-materials': [
    r('new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0.0 })', { stoneRough: 0.85, brassMetal: 0.9 }, 'Flat toy sheen gives way to physically distinct matter.', 'পিবিআর ম্যাটেরিয়াল। প্লাস্টিক ভাব দূর হয়ে বাস্তব ধাতু-পাথর আসে।', 'Never set metalness=1 on non-metal wood/stone.'),
    r('// 256px offscreen CanvasTexture layered value noise + cracks', { texSize: 256, repeat: 4 }, 'Zero flat solid colors; every tile shows hand-crafted grain.', 'প্রসিডিউরাল টেক্সচার। কোডেই তৈরি হয় পাথর ও কাঠের নকশা।', 'Zero external image URLs required.'),
    r('// Sobel gradient from height canvas -> tangent RGB normalMap', { normalScale: 0.8 }, 'Raking sunlight reveals crisp mortar lines and grain.', 'নরমাল ম্যাপিং। আলো পড়লে পৃষ্ঠের খাঁজ ও উঁচুনিচু ফুটে ওঠে।', 'Avoid excessive bump scale (>1.5).'),
    r('mat.roughnessMap = noiseTex; // vary 0.55–0.92 across surface', { min: 0.55, max: 0.92 }, 'Specular patches break uniform matte or shiny slabs.', 'রাফনেস ভ্যারিয়েশন। পৃষ্ঠের কোথাও বেশি, কোথাও কম আলো চকচক করে।', 'Keep roughness map colorSpace NoColorSpace.'),
    r('col = mix(baseCol, wornEdge, smoothstep(0.6, 0.95, curvature));', { wearAmt: 0.35 }, 'Exposed stone/wood corners brighten from age and touch.', 'এজ ওয়্যার। পুরোনো কোণগুলোতে হালকা ক্ষয়ের দাগ দেখা যায়।', 'Apply subtly on edges, not entire mesh.'),
    r('col *= mix(0.45, 1.0, aoFactor); // dark creases near floor/corners', { aoMin: 0.45 }, 'Architectural joints and recesses gain grounded darkness.', 'অ্যাম্বিয়েন্ট অক্লুশন। কোণা ও ভাঁজে গভীর ছায়া জমে।', 'Do not crush creases to pure #000.'),
    r('const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(envScene).texture;', { envInt: 0.8 }, 'Brass, water, and glass mirror the true surrounding sky.', 'এনভায়রনমেন্ট রিফ্লেকশন। ধাতু ও কাঁচে চারপাশের আকাশ প্রতিফলিত হয়।', 'Update env softly when day shifts to night.'),
    r('new THREE.MeshPhysicalMaterial({ clearcoat: 0.8, clearcoatRoughness: 0.12 })', { clearcoat: 0.8 }, 'Ceramic glaze or lacquered wood catches a crisp second sheen.', 'ক্লিয়ারকোট। সিরামিক বা বার্নিশ কাঠের ওপর চকচকে প্রলেপ আসে।', 'Never use clearcoat on dry mudbrick.'),
    r('float sss = pow(clamp(dot(V, -L), 0.0, 1.0), 3.0) * 0.45;', { sssGain: 0.45 }, 'Wax, parchment, and foliage glow warmly when backlit.', 'সাবসারফেস গ্লো। পেছনের আলো পাতায় ও মোমে নরমভাবে ভেদ করে।', 'Keep hue warm-tinted, not flat white.'),
    r('roughness = mix(baseR, 0.08, puddleMask); albedo *= mix(1.0, 0.55, puddleMask);', { puddleRough: 0.08, darken: 0.55 }, 'Wet patches darken and mirror sky/lanterns cleanly.', 'ওয়েটনেস ম্যাপ। ভেজা জায়গাগুলো গাঢ় ও আয়নার মতো চকচকে হয়।', 'Darken albedo wherever wetness rises.'),
  ],
  'movielook-vegetation': [
    r('const im = new THREE.InstancedMesh(bladeGeo, grassMat, 4000);', { blades: 4000, height: '0.25-0.6' }, 'Bare ground blankets densely in swaying grass tufts.', 'ইনস্ট্যান্সড গ্রাস। মাঠ ভরে ওঠে হাজারো ঘাসের ফলায়।', 'Never create 4000 separate Mesh objects.'),
    r('// recursive branch cylinder generator driven by seeded PRNG', { depth: 4, taper: 0.68 }, 'Unique organic trunks and forks eliminate clone look.', 'প্রসিডিউরাল ট্রি। প্রতিটি গাছ আলাদা ও প্রাকৃতিক আকার পায়।', 'Cap branch depth <=4 for 60 fps.'),
    r('// Bridson-style min-distance placement keeping paths clear', { minDist: 2.2 }, 'Groves cluster naturally without overlapping trunks.', 'পয়সন স্ক্যাটারিং। গাছগুলোর মাঝে প্রাকৃতিক ও সুষম ফাঁকা থাকে।', 'Exclude hero camera corridor from spawns.'),
    r('pos.x += fbm(worldXZ*0.2 + uTime*0.8) * tipMask * 0.35;', { windAmp: 0.35, speed: 0.8 }, 'Gusts ripple together across grass and canopy in waves.', 'উইন্ড ফিল্ড। বাতাসের ঝাপটায় সব ঘাস-পাতা এক ছন্দে দোলে।', 'Keep trunk base locked with tipMask.'),
    r('col += leafCol * pow(max(dot(-L, V), 0.0), 2.5) * 0.5;', { gain: 0.5 }, 'Sunlit canopies shine luminous chartreuse from behind.', 'ট্রান্সলুসেন্ট লিভস। রোদে পাতাগুলো ভেতর থেকে সোনালি জ্বলে।', 'Avoid neon-green oversaturation.'),
    r('im.setColorAt(i, new THREE.Color().setHSL(0.24+r*0.08, 0.55, 0.38+r*0.1));', { hueJitter: 0.08 }, 'Subtle olive, sage, and gold tints remove uniformity.', 'কালার ভ্যারিয়েশন। প্রতিটি গাছে ও পাতায় রঙের সূক্ষ্ম বৈচিত্র্য।', 'Keep palette cohesive to season.'),
    r('// small instanced flower dots placed via patch noise > 0.65', { clusters: 220 }, 'Selective meadow pockets bloom with accent dots.', 'ফ্লাওয়ার ক্লাস্টার। ঘাসের ফাঁকে রঙিন ফুলের ঝোপ ফোটে।', 'Avoid confetti scattering uniformly.'),
    r('// instanced flat leaves spiraling downward with dual sine tumble', { leaves: 140, fallSpeed: 0.9 }, 'Drifting leaves add seasonal motion through mid-air.', 'ফলিং লিভস। বাতাসে ঝরা পাতা ঘুরতে ঘুরতে নিচে নামে।', 'Reset smoothly above canopy when hitting y=0.'),
    r('// multiply ground light by scrolling soft leaf-canopy alpha mask', { contrast: 0.4 }, 'Sunlit spots dapple gently across paths and robes.', 'ড্যাপল্ড সানলাইট। গাছের ফাঁক গলে মাটিতে ছোপ ছোপ রোদ পড়ে।', 'Keep gobo mask softly blurred.'),
    r('// layered horizontal transparent haze cards between tree rows', { opacity: 0.1 }, 'Silhouetted trunks separate cleanly into misty layers.', 'গ্রাউন্ড মিস্ট। গাছের ফাঁকে হালকা কুয়াশা গভীরতা বাড়ায়।', 'Use depthWrite: false & fade edges.'),
  ],
  'movielook-village': [
    r('// reusable parts: wall, archDoor, shutter, balcony, dome/gable', { modules: 6 }, 'Plain block houses upgrade instantly into rich architecture.', 'মডুলার কিটব্যাশিং। সাধারণ বাক্সগুলো সাজানো বাড়িতে পরিণত হয়।', 'Keep module pivot at base corner for snapping.'),
    r('// deterministic grid rule spawning arched openings + lintels per floor', { floors: '1-3', margin: 0.6 }, 'Every facade gains varied doors, shutters, and recesses.', 'প্রসিডিউরাল ফ্যাসাড। দেওয়ালে দরজা, জানালা ও কার্নিশ বসে।', 'Ensure windows never overlap walls/corners.'),
    r('// randomize pitch/parapet height & muted terracotta/plaster tint', { hueShift: 0.04 }, 'Skyline breaks flat box tops into lively historical contours.', 'রুফ ভ্যারিয়েশন। ছাদের ভিন্ন ভিন্ন আকারে স্কাইলাইন জীবন্ত হয়।', 'Lock roof typology to chosen period.'),
    r('// ExtrudeGeometry with bevelEnabled: true, bevelThickness: 0.04', { bevel: 0.04 }, 'Chamfered masonry edges catch warm sunlit rim highlights.', 'বেভেলড এজ। বাড়ির ধারালো কোণে আলো পড়ে মসৃণ লাগে।', 'Keep bevel segments <=2 for low poly.'),
    r('const im = new THREE.InstancedMesh(stoneGeo, mat, 500); // laid along curve', { stones: 500, gap: 0.05 }, 'Curved cobblestone lanes visually lead the eye into town.', 'কববলস্টোন পাথ। পাথরের রাস্তা দর্শকের দৃষ্টি ভেতরে নিয়ে যায়।', 'Sink stones slightly flush with ground plane.'),
    r('// add wooden carts, clay amphorae, baskets, awnings along wall base', { propsPerHouse: 3 }, 'Everyday trade props transform empty sets into living streets.', 'প্রপ ড্রেসিং। কলসি, গাড়ি ও ঝুড়িতে রাস্তা প্রাণবন্ত হয়।', 'Keep historical props strictly period-matched.'),
    r('// rising soft sprites drifting along windVector, scaling 0.3 -> 2.2', { puffs: 35, lifeSec: 4 }, 'Gentle hearth smoke signals occupied evening homes.', 'চিমনি স্মোক। বাড়ির ওপর থেকে ধোঁয়া উঠে জীবনের ইঙ্গিত দেয়।', 'Fade alpha smoothly at spawn and top.'),
    r('winMat.emissive.setHex(0xffb35c); winMat.emissiveIntensity = duskCurve;', { color: '#ffb35c', intensity: 1.5 }, 'Warm amber windows glow welcomingly as dusk falls.', 'উইন্ডো গ্লো। সন্ধ্যার পর জানালায় উষ্ণ প্রদীপের আলো জ্বলে।', 'Stagger random window on/off phases.'),
    r('// max 2–3 key PointLights + emissive halos for distant lanterns', { lights: 3, distance: 12 }, 'Pools of golden light punctuate quiet evening alleys.', 'ল্যান্টার্ন পুলস। গলির মোড়ে লণ্ঠনের আলোয় বৃত্ত তৈরি হয়।', 'Avoid 20+ real PointLights killing fps.'),
    r('pos.x += sin(uTime * 3.0 + uv.y * 5.0) * uv.y * 0.25;', { amp: 0.25, speed: 3 }, 'Market cloth awnings and banners flutter in steady breeze.', 'ব্যানার ফ্লাটার। বাতাসে পতাকা ও কাপড়ের ছাউনি নড়তে থাকে।', 'Anchor top edge vertex y=0.'),
  ],
  'movielook-city-night': [
    r('const im = new THREE.InstancedMesh(boxGeo, darkMat, 140); // tiered heights', { towers: 140, maxH: 45 }, 'Deep layered skyline gives huge urban scale.', 'স্কাইলাইন সিলুয়েট। স্তরে স্তরে শহরের উঁচু দিগন্ত তৈরি হয়।', 'Swap to minarets/domes for historical Islam.'),
    r('// shader modulo grid + hash seed for random lit room clusters', { rows: 18, cols: 6 }, 'Silhouetted blocks flicker alive with warm interior grids.', 'উইন্ডো গ্রিড। আঁধারে ভবনের জানালাগুলোয় আলো জেগে ওঠে।', 'Keep >=50% windows dark for contrast.'),
    r('// TubeGeometry along invented sign curves with emissive bloom', { emissive: 2.2 }, 'Glowing signs paint color accents along narrow streets.', 'নিয়ন টিউব। উজ্জ্বল সাইনবোর্ডে রাতের রাস্তা রঙ্গিন হয়।', 'HISTORICAL SWAP: use brass oil-lamp glow.'),
    r('// flip reflection probe / mirror pass + roughnessMap puddles', { puddleRough: 0.06 }, 'Rain-slick streets double every glowing lamp vertically.', 'ওয়েট রিফ্লেকশন। ভেজা রাস্তায় আলোর সুন্দর প্রতিচ্ছবি পড়ে।', 'HISTORICAL SWAP: wet limestone reflections.'),
    r('// thin additive ribbon quads sliding along lane splines', { speed: 12, count: 18 }, 'Distant traffic streaks convey nocturnal city energy.', 'লাইট ট্রেইল। রাস্তায় আলোর দ্রুত রেখা বয়ে যায়।', 'Omit modern traffic in pre-modern settings.'),
    r('// rising translucent billboard plumes near grates/bakers', { opacity: 0.16, scale: 2.6 }, 'Soft illuminated steam clouds reveal street depth.', 'স্টিম ভেন্ট। রাস্তা থেকে ওঠা বাষ্পে আলো ছড়িয়ে পড়ে।', 'Keep plumes faint behind foreground hero.'),
    r('const im = new THREE.InstancedMesh(thinBox, rainMat, 900); // steep fall', { drops: 900, speed: 24 }, 'Crisp angled rain streaks slice across glowing lights.', 'রেইন স্ট্রিকস। ঝলমলে আলোর সামনে বৃষ্টির ধারা নামে।', 'Align streak angle with shared wind vector.'),
    r('// dual directional rim lights separating dark foreground roof', { rimA: '#4fe0ff', rimB: '#ff52b8' }, 'Subjects pop crisply away from deep night haze.', 'কালারড রিম লাইট। রঙিন কিনারায় বিষয় অন্ধকার থেকে আলাদা হয়।', 'HISTORICAL SWAP: moonlight + warm oil-lamp.'),
    r('// wide flat additive glow plane stretched horizontally x6', { scaleX: 6, opacity: 0.25 }, 'Brightest lamps cast subtle wide cinema lens streaks.', 'অ্যানামরফিক ফ্লেয়ার। তীব্র আলোয় আনুভূমিক লেন্স রেখা আসে।', 'Keep rare on 1–2 brightest lights only.'),
    r('// split-tone shader: shadows teal #0f2c3a, highlights amber #ff9f4a', { balance: 0.5 }, 'Cool night blues lock cleanly against warm lamp anchors.', 'টিল-অরেঞ্জ গ্রেড। শীতল ছায়া আর উষ্ণ আলোয় সিনেমার রঙ।', 'Avoid muddying skin tones green.'),
  ],
  'movielook-snow': [
    r('float mask = smoothstep(0.45, 0.8, vWorldNormal.y); col = mix(base, snow, mask);', { threshold: 0.6 }, 'Crisp white snow settles naturally on upward faces only.', 'স্নো অ্যাকুমুলেশন। ছাদ আর ডালের ওপরের দিকে বরফ জমে।', 'Never cover undersides of roofs with white.'),
    r('pos.y += fbm(pos.xz * 0.06, 2) * 1.6; // smooth low-freq pillowing', { freq: 0.06, amp: 1.6 }, 'Sharp ground corners soften into wind-sculpted drifts.', 'সফট ড্রিফটস। মাটির ধারগুলো নরম বরফের ঢিবি হয়ে যায়।', 'Keep drift slopes rounded.'),
    r('float gl = step(0.992, hash3(floor(worldPos*40.0))) * max(dot(R,V),0.0);', { density: 0.992 }, 'Tiny micro-facets twinkle as camera shifts angle.', 'স্নো স্পার্কেল। ক্যামেরা ঘুরলে বরফের কণা ঝিকমিক করে।', 'Keep glint subtle so snow stays soft.'),
    r('// 2 Points layers: big soft close flakes + fine slow distant flakes', { near: 250, far: 900 }, 'Parallax falling flakes immediately sell winter depth.', 'লেয়ার্ড স্নোফল। কাছের বড় ও দূরের ছোট তুষারপাত গভীরতা দেয়।', 'Apply gentle horizontal wind sway.'),
    r('// directional emitter sweeping off ridge crests at wind angle', { particles: 200, speed: 6 }, 'Horizontal powder ribbons stream dramatically off peaks.', 'উইন্ড পাউডার। বাতাসে পাহাড়ের চূড়া থেকে বরফ উড়ে যায়।', 'Emit only from high windward ridges.'),
    r('// offscreen CanvasTexture stamping dark soft ovals along path', { stampRad: 0.03 }, 'Footprints press visibly into untouched snow behind walker.', 'ফুটপ্রিন্ট ট্রেইল। হেঁটে যাওয়ার পর বরফে পায়ের ছাপ পড়ে।', 'Darken interior with cool blue tint.'),
    r('// instanced tapered clear cones under eaves, varied length', { count: 70, rough: 0.08 }, 'Glinting icicles hang delicately along roof trims.', 'আইসিকলস। ছাদের কিনারা থেকে স্বচ্ছ বরফের শলাকা ঝোলে।', 'Vary lengths randomly so none look copied.'),
    r('col += vec3(0.65, 0.85, 1.0) * pow(1.0 - max(dot(N,V),0.0), 3.0) * 0.5;', { rimHex: '#a6d9ff' }, 'Freezing edges catch crisp cyan-blue frost highlight.', 'ফ্রস্ট রিম। ঠান্ডা কিনারায় হালকা নীলচে তুষার আভা আসে।', 'Keep rim cool to contrast warm cabin.'),
    r('// tiny soft white puffs pulsing from character every breath cycle', { intervalSec: 3.2 }, 'Exhaled vapor puffs instantly sell sub-zero air.', 'ব্রেথ ভেপার। নিশ্বাসের হালকা ভাপে শীতের তীব্রতা বোঝা যায়।', 'Fade puff out quickly within 1.2s.'),
    r('winMat.emissive.setHex(0xff9d3b); // warm 2600K vs snow 7500K', { warmHex: '#ff9d3b', intensity: 1.8 }, 'Cozy amber windows glow warmly against blue winter dusk.', 'ওয়ার্ম কনট্রাস্ট। নীল বরফের মাঝে উষ্ণ জানালার আলো জ্বলে।', 'Pair with gentle bounce spill on snow.'),
  ],
  'movielook-desert': [
    r('h += (1.0 - abs(sin(dot(xz, windDir)*0.22 + fbm*1.5))) * 3.8;', { waveFreq: 0.22, height: 3.8 }, 'Flat desert erupts into sweeping curved barchan ridges.', 'ডিউন ডিসপ্লেসমেন্ট। সমতল মরুভূমি উঁচুনিচু বালিয়াড়ি হয়ে যায়।', 'Avoid bumpy grass-hill noise; keep ridges directional.'),
    r('// high-freq normal ripples perpendicular to wind direction', { rippleScale: 32, strength: 0.45 }, 'Sunlight reveals crisp wind-carved sand striations.', 'উইন্ড রিপলস। বালির গায়ে বাতাসের সূক্ষ্ম ঢেউরেখা ফুটে ওঠে।', 'Align ripples 90° to prevailing wind.'),
    r('float sg = pow(hash(floor(p*60.0)), 6.0) * sunSpec * 0.7;', { scale: 60 }, 'Golden quartz sparkles glint lightly across lit dunes.', 'স্যান্ড স্পার্কেল। রোদে বালির সূক্ষ্ম দানা ঝিকমিক করে।', 'Keep glint softer than snow.'),
    r('// thin low particle plumes lifting off dune crests only', { particles: 260, speed: 5 }, 'Fine sand veils stream gracefully off sharp ridge tops.', 'ক্রেস্ট স্যান্ড ড্রিফট। বালিয়াড়ির চূড়া দিয়ে মিহি বালি উড়ে যায়।', 'Do not cover entire sky in brown opacity.'),
    r('// subtle horizon screen UV wave above ground band', { yBand: '0.35-0.55', amp: 0.002 }, 'Distant ridges shimmer convincingly in scorching noon air.', 'হিট হেজ। দূরের দিগন্তে গরম বাতাসের কাঁপন দেখা যায়।', 'Disable heat haze once dusk/night arrives.'),
    r('sun.position.set(45, 9, -20); // crisp grazing azimuth', { elevDeg: 11 }, 'Long dark slip-faces carve stark geometric desert relief.', 'লং শ্যাডো। নিচু সূর্যের ছায়ায় বালিয়াড়ির আকার স্পষ্ট হয়।', 'Never shoot desert exclusively at flat high noon.'),
    r('// weathered stone columns/arches half-buried in sand slope', { buryDepth: 0.35 }, 'Half-buried masonry anchors scale and ancient history.', 'ওয়েদার্ড রুইনস। বালিতে ডোবা পুরোনো স্থাপত্যে ইতিহাস ফুটে ওঠে।', 'Match ruin architecture to exact era.'),
    r('// rotating vertical spiral Points column drifting slowly', { count: 160, radius: 1.4 }, 'Far dust vortex brings dynamic desert life.', 'ডাস্ট ডেভিল। দূরে বাতাসে ঘূর্ণায়মান বালির স্তম্ভ ওঠে।', 'Keep opacity gentle in midground.'),
    r('scene.fog = new THREE.FogExp2(0xd8a86c, 0.011);', { fogHex: '#d8a86c', density: 0.011 }, 'Horizon melts into warm amber atmospheric dust haze.', 'ওয়ার্ম ফগ। দূরের দিগন্ত সোনালি বালির কুয়াশায় মিশে যায়।', 'Shift fog hex to indigo #14203b at night.'),
    r('// interpolate warm dune amber -> cool indigo moon + bright stars', { nightHex: '#14203b' }, 'Blazing sunset cools cleanly into luminous starry night.', 'স্টার নাইট শিফট। গরম মরুভূমি ঠান্ডা নক্ষত্রখচিত রাতে বদলায়।', 'Keep moonlight key soft blue.'),
  ],
  'movielook-fire': [
    r('// alpha *= smoothstep(0.2, 0.8, fbm(vec2(uv.x*3, uv.y*2 - t*2.4)) * (1-uv.y))', { riseSpeed: 2.4 }, 'Static orange cone erupts into licking layered flames.', 'নয়েজ ফ্লেম শেডার। স্থির শঙ্কু থেকে জীবন্ত আগুনের শিখা ওঠে।', 'Use 2–3 crossed alpha planes, zero opaque mesh.'),
    r('vec3 c = mix(vec3(1.0,0.2,0.02), vec3(1.0,0.95,0.7), pow(heat, 1.5));', { coreHex: '#fff2b3', tipHex: '#ff3305' }, 'Flames shift physically from hot white core to ember red.', 'কালার র‍্যাম্প। ভেতরে সাদা গরম আর আগায় লালচে শিখা।', 'Avoid flat uniform orange fire.'),
    r('light.intensity = base + (fbm1D(t * 9.0) * 0.6);', { freq: 9.0, variance: 0.6 }, 'Warm firelight breathes rhythmically across nearby faces.', 'ফ্লিকারিং লাইট। আশপাশের দেওয়ালে আলো কাঁপতে থাকে।', 'Keep flicker organic noise, never sine strobe.'),
    r('// Points drifting upward with curl offset + cooling orange->gray', { sparks: 180, lifeSec: 2.5 }, 'Glowing sparks swirl gracefully upward into night air.', 'রাইজিং এম্বারস। আগুনের স্ফুলিঙ্গ ঘুরতে ঘুরতে ওপরে ওড়ে।', 'Scale sparks down as they cool.'),
    r('// soft dark alpha sprites widening upward past flame tips', { puffs: 40, maxScale: 3.0 }, 'Delicate smoke plume curls steadily above heat source.', 'স্মোক কলাম। শিখার ওপর থেকে নরম কালচে ধোঁয়া ওঠে।', 'Keep smoke below bloom threshold.'),
    r('// small local UV refraction cone rising directly above flames', { amp: 0.008 }, 'Background air shimmers visibly above hot coals.', 'হিট ডিস্টর্শন। আগুনের ওপরের বাতাস কাঁপতে দেখা যায়।', 'Confine distortion mask cleanly above flame.'),
    r('emissiveMap = crackNoise; emissiveIntensity = 1.2 + 0.5*sin(t*3);', { crackInt: 1.4 }, 'Burnt wood glows vividly inside pulsing ember fissures.', 'চার্ড ম্যাটেরিয়াল। পোড়া কাঠের ফাটলে গনগনে আভা জ্বলে।', 'Set base bark dark matte charcoal (#191614).'),
    r('fireLight.castShadow = true; fireLight.position.y = 0.65;', { mapSize: 1024, radius: 14 }, 'Dynamic shadows dance realistically away from logs.', 'ফায়ারলিট শ্যাডো। কাঠ ও পাথরের ছায়া আলোর সাথে নাচে।', 'Keep only 1 shadow-casting fire light.'),
    r('// radial warm light falloff disc tinting ground around pit', { radius: 6, color: '#ff8a2b' }, 'Warm sanctuary pool carves clear focus out of night.', 'গ্রাউন্ড গ্লো। আগুনের চারপাশে মাটিতে উষ্ণ আলোর বৃত্ত।', 'Fall off quadratically to cool blue night.'),
    r('// radial screen darkening outside hero campfire pool', { strength: 0.45, radius: 0.65 }, 'Viewers lock straight onto dancing warmth in darkness.', 'নাইট ভিনেট। চারপাশ গাঢ় হয়ে নজর আগুনে স্থির হয়।', 'Never darken bright fire core.'),
  ],
  'movielook-storm': [
    r('cloudDensity = mix(0.2, 0.85, ease(u)); sunInt *= mix(1.0, 0.25, u);', { targetDensity: 0.85 }, 'Bright blue afternoon thickens into brooding slate clouds.', 'ওভারকাস্ট বিল্ডআপ। পরিষ্কার আকাশ ভারী কালো মেঘে ঢেকে যায়।', 'Ramp overcast smoothly over 3s.'),
    r('const rain = new THREE.InstancedMesh(streakGeo, mat, 1400); // wind tilt', { drops: 1400, tiltDeg: 14 }, 'Layered near/far rain curtains slice diagonally across view.', 'রেইন শিটস। বাতাসের তালে বাঁকা বৃষ্টির স্তর নামে।', 'Use low opacity (0.28–0.45) white-blue streaks.'),
    r('// expanding ring decals triggered on ground hit positions', { rings: 90, maxScale: 0.45 }, 'Visible splash crowns pop wherever rain strikes stone.', 'স্প্ল্যাশ রিং। মাটিতে ফোঁটা পড়ে ছোট ছোট বৃত্ত ছড়ায়।', 'Fade alpha sharply as radius expands.'),
    r('// concentric expanding wave normals inside puddle masks', { ripples: 4, freq: 18 }, 'Standing puddles ripple continuously under heavy downpour.', 'পাডল রিপলস। জমে থাকা পানিতে বৃষ্টির ঢেউ ওঠে।', 'Combine with dark low-roughness wetness map.'),
    r('const gust = fbm1D(elapsed * 0.7) * 0.5 + 0.5; // drive trees/rain/cloth', { sharedVar: 'gust' }, 'Trees, banners, rain, and mist surge together on one gust.', 'উইন্ড গাস্টস। একই দমকা হাওয়ায় গাছ, বৃষ্টি ও কাপড় দোলে।', 'Always share one global wind variable.'),
    r('// transparent refraction circle droplets sliding down viewport UV', { drops: 18, slideSpeed: 0.12 }, 'Beaded water droplets cling and slide down the camera lens.', 'লেন্স ড্রপলেটস। ক্যামেরার কাঁচে বৃষ্টির ফোঁটা গড়িয়ে পড়ে।', 'Keep center focal zone clear of huge blobs.'),
    r('// midpoint-displacement LineSegments branching bolt, 120ms life', { depth: 4, lifeMs: 120 }, 'Jagged branching bolt flashes briefly between cloud and ridge.', 'লাইটনিং বোল্ট। মেঘ থেকে মাটিতে বাঁকা বজ্রপাত নেমে আসে।', 'Keep bolt jagged, never straight laser line.'),
    r('exposure = baseExp + boltPulse * 1.6; skyFlash = boltPulse;', { boost: 1.6 }, 'Entire wet landscape jumps out stark white-blue for 1 frame.', 'ফ্ল্যাশ ইলুমিনেশন। বজ্রের আলোয় মুহূর্তেই পুরো দৃশ্য উজ্জ্বল হয়।', 'Never strobe rapidly.'),
    r('// scrolling low soft noise billboards skimming ground', { layers: 4, opacity: 0.14 }, 'Heavy rolling fog banks push quickly across wet valleys.', 'রোলিং মিস্ট। নিচু কুয়াশা দ্রুত বাতাসের সাথে বয়ে যায়।', 'Keep close foreground legible.'),
    r('sunInt = mix(0.25, 1.15, ease(clearU)); skyWarm = clearU;', { warmthHex: '#ffca82' }, 'Storm tears open revealing warm silver-gold clearing light.', 'ক্লিয়ারিং লাইট। ঝড় শেষে মেঘ ছিঁড়ে নরম আলো বেরিয়ে আসে।', 'Match wind drop and rain taper to clearU.'),
  ],
  'movielook-space': [
    r('// InstancedMesh small bevel panels scattered on hull face normals', { greebles: 600 }, 'Giant silhouette breaks into unmistakable colossal scale.', 'গ্রিবল ডিটেইল। সমতল হালের গায়ে অসংখ্য যন্ত্রাংশে বিশালত্ব আসে।', 'Cluster panels along seams, not uniform dots.'),
    r('rimLight.position.set(-20, 8, -30); rimLight.intensity = 2.8;', { rimInt: 2.8, hex: '#88cfff' }, 'Razor-sharp bright edge carves dark hull cleanly from black.', 'রিম লাইটিং। কালো মহাকাশে যানের কিনারা উজ্জ্বল হয়ে ওঠে।', 'Never leave dark hull invisible on #000.'),
    r('// BackSide slightly larger sphere with Fresnel pow(1-dot, 4.0) glow', { scale: 1.04, pow: 4.0 }, 'Planet edge wraps cleanly inside luminous blue halo.', 'প্ল্যানেট অ্যাটমোস্ফিয়ার। গ্রহের কিনারায় নীল বায়ুমণ্ডলের বলয়।', 'Additive blending + depthWrite: false.'),
    r('// fbm skydome blending deep indigo #060916, teal, subtle amber dust', { octaves: 4, sat: 0.45 }, 'Dead pitch void transforms into deep luminous cosmic dust.', 'নেবুলা ক্লাউড। কালো আকাশে রঙিন মহাজাগতিক ধূলিকণা ছড়ায়।', 'Keep saturation cinematic, not neon rainbow.'),
    r('// 3 depth Points shells translating at 0.2x, 0.5x, 1.0x ship speed', { stars: 2200 }, 'Layered speed-offset stars instantly feel huge momentum.', 'প্যারালাক্স স্টারফিল্ড। ভিন্ন গতির তারায় গতির অনুভূতি আসে।', 'Vary star colors subtly (white/blue/warm).'),
    r('// additive stretched noise cone pulsing at thruster nozzles', { pulseFreq: 22, core: '#d9f4ff' }, 'Vibrant plasma cone flickers energetically behind engines.', 'ইঞ্জিন প্লাম। থ্রাস্টার থেকে জ্বলন্ত নীলচে শিখা বেরিয়ে আসে।', 'Pair with small bloom anchor.'),
    r('// scanline fragment shader: sin(uv.y * 120) * 0.15 + edge border', { opacity: 0.65, color: '#58e8ff' }, 'Clean floating telemetry planes glow crisply near hero.', 'হলোগ্রাম HUD। শূন্যে স্বচ্ছ নীলচে স্ক্যানলাইন ইন্টারফেস ভাসে।', 'HISTORICAL SWAP: astrolabe/parchment chart.'),
    r('// InstancedMesh displaced icosahedrons rotating on seeded axes', { rocks: 180, segs: 2 }, 'Slow tumbling debris anchors speed and immense scale.', 'অ্যাস্টেরয়েড ফিল্ড। ঘুরন্ত পাথরখণ্ডে ঝুঁকি ও গভীরতা বাড়ে।', 'Keep flight path center uncluttered.'),
    r('// additive flare sprites aligned strictly along sun-to-center axis', { ghosts: 4, opacity: 0.28 }, 'Blinding star triggers crisp cinema optic flare rings.', 'লেন্স ফ্লেয়ার। উজ্জ্বল তারার আলোয় ক্যামেরায় ফ্লেয়ার পড়ে।', 'Hide flare automatically when occluded.'),
    r('// stretch starline Z-scale smoothly proportional to warpFactor', { maxStretch: 18 }, 'Points pull seamlessly into blazing hyperspace lines.', 'ওয়ার্প স্ট্রিকস। তারাগুলো টেনে লম্বা আলোর রেখা হয়ে যায়।', 'Ease warp acceleration and exit cleanly.'),
  ],
  'movielook-cozy-interior': [
    r('// modular props: bookshelf, archWindow, woodenDesk, rug, oilLamp', { props: 16 }, 'Empty room box populates into rich scholarly sanctuary.', 'রুম কিটব্যাশিং। ফাঁকা ঘরে তাক, ডেস্ক, গালিচা ও বই বসে।', 'Leave clear negative space along sightline.'),
    r('// angled translucent cone planes descending from window mullions', { shafts: 3, opacity: 0.14 }, 'Warm sunlight shafts cut boldly across shaded interior.', 'উইন্ডো লাইট শ্যাফট। জানালা দিয়ে ঘরে আলোর স্তম্ভ নামে।', 'Match beam angle exactly to outdoor sun.'),
    r('// tiny Points drifting gently upward only inside shaft bounds', { motes: 220, size: 0.03 }, 'Floating dust specs make sunlight feel thick and peaceful.', 'ডাস্ট মোটস। আলোর রশ্মির ভেতর ধূলিকণা ধীরে উড়ে বেড়ায়।', 'Keep motes invisible in unlit corners.'),
    r('renderer.shadowMap.type = THREE.PCFSoftShadowMap; sun.shadow.radius = 4;', { radius: 4, mapSize: 2048 }, 'Window grill shadows melt softly across floor rugs.', 'সফট শ্যাডো। কড়া দাগের বদলে নরম ও কোমল ছায়া পড়ে।', 'Avoid harsh jagged low-res shadows.'),
    r('new THREE.HemisphereLight(0xdce8ff, 0x8b623c, 0.55);', { skyHex: '#dce8ff', groundHex: '#8b623c' }, 'Shadowed corners lift gently with warm wood/sky bounce.', 'বাউন্স লাইট ফিল। ঘরের অন্ধকার কোণেও নরম প্রতিফলিত আলো।', 'Keep fill dimmer than window key.'),
    r('lamp.color.setHex(0xffa74f); lamp.decay = 2; lamp.distance = 9;', { kelvin: '2400K', intensity: 2.2 }, 'Brass oil lamps carve inviting pools beside cool dusk.', 'ল্যাম্প ওয়ার্মথ। টেবিলে প্রদীপের উষ্ণ ও আরামদায়ক আলো।', 'Ideal for Abbasid/Andalusi libraries.'),
    r('fabricMat.roughness = 0.94; fabricMat.sheen = 0.45;', { roughness: 0.94, sheen: 0.45 }, 'Rugs, curtains, and robes feel soft and woven, never shiny.', 'ফ্যাব্রিক রাফনেস। কাপড় ও গালিচায় নরম বুননের অনুভূতি আসে।', 'Never leave low roughness on wool/linen.'),
    r('curtainPos.z += sin(uTime * 1.4 + uv.y * 4.0) * (1.0 - uv.y) * 0.16;', { amp: 0.16, speed: 1.4 }, 'Translucent curtain drifts lazily beside open window.', 'কার্টেন সোয়ে। খোলা জানালার পর্দা মৃদু বাতাসে দোলে।', 'Lock curtain top rod y=1.'),
    r('// thin twisting soft alpha sprites rising from teacup/brazier', { wisps: 18, lifeSec: 3.0 }, 'Delicate curling steam adds tactile warmth to table.', 'কাপ স্টিম। চায়ের কাপ থেকে হালকা বাষ্প কুণ্ডলী পাকিয়ে ওঠে।', 'Keep opacity subtle <=0.22.'),
    r('// procedural scrolling streak droplets + trail mask on windowpane', { trails: 24, speed: 0.25 }, 'Rain trails trickling outside amplify quiet indoor refuge.', 'রেইন অন উইন্ডো। জানালার কাঁচে বৃষ্টির ধারায় শান্ত আবহ আসে।', 'Slightly blur outside sky behind glass.'),
  ],
  'movielook-color-post': [
    r('renderer.outputColorSpace = THREE.SRGBColorSpace; // keep lights linear', { space: 'SRGBColorSpace' }, 'Accurate physical falloff and natural light blends.', 'লিনিয়ার পাইপলাইন। আলোর মিশ্রণ ও ছায়া সঠিকভাবে কাজ করে।', 'Double-check textures use right colorSpace.'),
    r('renderer.toneMapping = THREE.ACESFilmicToneMapping;', { mode: 'ACESFilmic' }, 'Blazing highlights roll smoothly instead of clipping white.', 'এসিইএস টোন ম্যাপিং। অতিরিক্ত উজ্জ্বল অংশ মসৃণভাবে নিয়ন্ত্রিত হয়।', 'Never skip tone mapping with bloom.'),
    r('renderer.toneMappingExposure = mix(0.92, 1.18, ease(arcU));', { dayExp: 0.96, nightExp: 1.15 }, 'Virtual eye adapts smoothly from midday glare to warm night.', 'এক্সপোজার অ্যানিমেশন। দিন-রাতে চোখের মতো আলোর মান বদলায়।', 'Avoid sudden brightness pops.'),
    r('// UnrealBloomPass (or custom mip-blur) threshold 0.9, strength 0.35', { threshold: 0.9, strength: 0.35 }, 'Bright lamps, glitter, and sky rims gain gentle cinema halo.', 'ব্লুম। উজ্জ্বল আলোর চারপাশে কোমল সোনালি আভা ছড়ায়।', 'Keep threshold >=0.85 so white walls stay crisp.'),
    r('col = mix(col * shadowCool, col * hiWarm, smoothstep(0.25, 0.75, luma));', { shadow: '#8cb4d9', highlight: '#ffcf91' }, 'Cool shadows cleanly oppose warm luminous highlights.', 'স্প্লিট টোনিং। ছায়ায় শীতল আর আলোয় উষ্ণ সিনেম্যাটিক রঙ।', 'Apply subtly (20–35% mix).'),
    r('col = mix(col, col * col * (3.0 - 2.0 * col), 0.35);', { amount: 0.35 }, 'Gentle S-curve adds punchy depth without crushing blacks.', 'কনট্রাস্ট এস-কার্ভ। ছবিতে স্পষ্ট গভীরতা ও উজ্জ্বলতা আসে।', 'Never crush shadow detail to flat #000.'),
    r('col *= 1.0 - smoothstep(0.45, 0.95, length(uv - 0.5)) * 0.38;', { strength: 0.38 }, 'Darkened corners naturally focus attention onto center hero.', 'ভিনেট। চারপাশ হালকা গাঢ় হয়ে নজর মাঝখানে থাকে।', 'Keep vignette feather wide and soft.'),
    r('col += (hash(uv * 1000.0 + fract(uTime)) - 0.5) * 0.035;', { grain: 0.035 }, 'Ultra-fine animated grain kills flat digital banding.', 'ফিল্ম গ্রেইন। ডিজিটাল মসৃণতা ভেঙে আসল ফিল্মের অনুভূতি আসে।', 'Keep grain <=0.04 so video stays clean.'),
    r('col = vec3(tex(uv+off).r, tex(uv).g, tex(uv-off).b);', { edgePx: 0.0018 }, 'Whisper-thin fringe on far corners hints real glass optics.', 'ক্রোম্যাটিক অ্যাবারেশন। কিনারায় সূক্ষ্ম অপটিক্যাল লেন্সের ছোঁয়া।', 'Zero heavy rainbow smear in center.'),
    r('overlay.style.opacity = clamp01(Math.max(1-t/0.6, (t-(D-0.6))/0.6));', { fadeSec: 0.6 }, 'Clean dark fade cushions reel opening and loop seam.', 'ফেড ট্রানজিশন। শুরু ও শেষ হয় মসৃণ সিনেমাটিক ফেডে।', 'Keep fades brisk (0.4–0.8s).'),
  ],
  'movielook-magic-particles': [
    r('// BufferGeometry with per-particle seed, phase, speed attributes in VS', { count: 4000, size: 0.07 }, 'Thousands of sparkling points drift effortlessly at 60 fps.', 'জিপিইউ পার্টিকেল। হাজারো কণা মসৃণভাবে শূন্যে ভাসে।', 'Update motion in vertex shader, not CPU loop.'),
    r('vec3 vel = curlNoise(pos * 0.35 + uTime * 0.25) * 0.9;', { freq: 0.35, speed: 0.9 }, 'Swirling organic vortex currents replace random linear drift.', 'কার্ল নয়েজ ফ্লো। কণাগুলো ঘূর্ণায়মান প্রাকৃতিক স্রোতে চলে।', 'Keep motion bounded so particles return.'),
    r('blending: THREE.AdditiveBlending, depthWrite: false, transparent: true', { alpha: 0.45 }, 'Overlapping particles build luminous glowing energy cores.', 'অ্যাডিটিভ গ্লো। কণা জমলেই উজ্জ্বল আলোর আভা তৈরি হয়।', 'Keep per-particle alpha <=0.5 to avoid whiteout.'),
    r('// trail ribbon keeping last N curved spline samples per emitter', { trailLen: 12 }, 'Comets and sparks carve sweeping luminous energy ribbons.', 'পার্টিকেল ট্রেইল। চলন্ত কণার পেছনে আলোর রেখা ভাসে।', 'Fade alpha smoothly along tail UVs.'),
    r('vec3 c = mix(hotCore, coolFade, age); alpha *= sin(age * 3.14159);', { lifeSec: 2.8 }, 'Sparks ignite bright white-gold and cool gracefully away.', 'কালার ওভার লাইফ। কণার বয়সের সাথে রঙ ও উজ্জ্বলতা বদলায়।', 'Avoid abrupt pop-out at end of life.'),
    r('float a = atan(p.y, p.x) + (1.0 / (len + 0.15)) * 2.0 - t;', { twist: 2.0 }, 'Polar vortex pulls glowing rings smoothly into center.', 'পোর্টাল সোয়ার্ল। আলোর ঘূর্ণায়মান প্রবেশদ্বার তৈরি হয়।', 'Frame portal as focal background anchor.'),
    r('// procedural geometric pattern canvas driving animated emissive mask', { pulseHz: 0.4 }, 'Carved geometric motifs ignite softly in wave sequence.', 'রুন গ্লো। নকশাগুলো ছন্দময় আলোয় ধীরে জেগে ওঠে।', 'HISTORICAL SWAP: geometric calligraphy glow.'),
    r('ring.scale.setScalar(0.2 + ease(u)*8.0); mat.opacity = (1 - u)*0.8;', { durSec: 1.2 }, 'Crisp expanding pulse ring marks dramatic stage transitions.', 'শকওয়েভ রিং। পরিবর্তনের সময় আলোর তরঙ্গ ছড়িয়ে পড়ে।', 'Pair with subtle low impact SFX.'),
    r('pos += vec3(sin(t*0.8+id), cos(t*1.1+id*2), sin(t*0.6+id)) * 1.2;', { count: 110, pulse: 2.1 }, 'Gentle pulsing fireflies weave calmly through night foliage.', 'ফায়ারফ্লাইজ। রাতের বাগানে জোনাকি পোকা নরম আলোয় ওড়ে।', 'Keep warm yellow-green hue #d8ff66.'),
    r('if (noise(worldPos * 2.0) < uDissolve) discard; // glowing edge rim', { edgeWidth: 0.08 }, 'Objects assemble/vanish along glowing sparkling thresholds.', 'ডিজলভ ইফেক্ট। কণার ভেতর দিয়ে বস্তু ধীরে দৃশ্যমান হয়।', 'Add warm rim right beside discard threshold.'),
  ],
  'movielook-sound': [
    r('// white noise buffer -> BiquadFilter lowpass 420Hz gain 0.08', { cutoffHz: 420, gain: 0.08 }, 'Silent void gains warm subtle acoustic room/air bed.', 'অ্যাম্বিয়েন্ট বেড। নীরব দৃশ্যে প্রাকৃতিক বাতাসের মৃদু শব্দ আসে।', 'Always create AudioContext after user click.'),
    r('bp.frequency.setTargetAtTime(250 + gust * 700, t, 0.15);', { baseHz: 250, sweep: 700 }, 'Wind whooshes dynamically in sync with visual gusts.', 'উইন্ড লেয়ার। দৃশ্যের দমকা হাওয়ার সাথে শব্দের সুর বদলায়।', 'Avoid harsh high-frequency hiss.'),
    r('// bandpass noise modulated by 0.18Hz wave LFO envelope', { lfoHz: 0.18, q: 1.8 }, 'Rhythmic gentle waves wash in sync with crest peaks.', 'ওয়াটার লেয়ার। ঢেউ ওঠার সাথে মিলিয়ে পানির কলকল শব্দ।', 'Keep waves softer than narration.'),
    r('osc.frequency.exponentialRampToValueAtTime(42, t + 0.25);', { startHz: 110, endHz: 42 }, 'Deep muted thump anchors transitions and impacts.', 'ইমপ্যাক্ট এসএফএক্স। দৃশ্য বদলালে গভীর ও স্পষ্ট ধাক্কা বাজে।', 'Short decay <=0.35s to avoid mud.'),
    r('filt.frequency.exponentialRampToValueAtTime(2400, t + 2.6);', { durSec: 2.6, topHz: 2400 }, 'Subtle rising air builds anticipation before payoff.', 'রাইজার। চূড়ান্ত দৃশ্যের আগে ধীরে উত্তেজনা বাড়ে।', 'Resolve cleanly into impact or silence.'),
    r('// 3 slightly detuned triangle oscillators -> lowpass 600Hz', { chord: 'Dm9', detuneCents: 6 }, 'Restrained warm harmonic pad underscores emotional arc.', 'মিউজিক প্যাড। নিচে নরম ও শান্ত আবহ সুর বাজে।', 'Respect no-music/vocal-only policy.'),
    r('// schedule cue triggers strictly from shared `elapsed` step markers', { stepSec: 3 }, 'Every sound hits on the exact visual 1/10–10/10 frame.', 'বিট সিঙ্ক। প্রতিটি শব্দের ছন্দ দৃশ্যের পরিবর্তনের সাথে মেলে।', 'Never use independent setInterval timers.'),
    r('const p = ctx.createStereoPanner(); p.pan.value = clamp(screenX, -1, 1);', { range: '-1..+1' }, 'Birds, boat, or sparks pan accurately left-to-right.', 'স্পেশাল প্যানিং। বস্তুর অবস্থানের সাথে শব্দ ডানে-বামে সরে।', 'Keep narration strictly centered (pan=0).'),
    r('// procedural exponentially decaying stereo noise ImpulseResponse', { sec: 2.2, wet: 0.22 }, 'Sound naturally echoes like stone hall or wide canyon.', 'রিভার্ব স্পেস। ঘরের বা উপত্যকার আসল প্রতিধ্বনি তৈরি হয়।', 'Keep wet mix <=0.25 for crisp clarity.'),
    r('const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14;', { thresholdDb: -14, ratio: 4 }, 'Loudness stays balanced across all layers with zero clip.', 'লাউডনেস ব্যালান্স। কোনো শব্দই অতিরিক্ত চড়ে বা ফেটে যায় না।', 'Master gain <=0.85 before compressor.'),
  ],
};

export function getMovielookTermRecipe(skillId: string, termNumber: number): MovielookTermRecipe | undefined {
  const list = MOVIELOOK_TERM_RECIPES[skillId.trim().toLowerCase()];
  if (!list) return undefined;
  return list[termNumber - 1];
}
