/**
 * HIWS Advanced Documentary Animation Skills Registry (20 Skills).
 *
 * Pure, runtime-agnostic module (zero `node:*` imports) compatible with
 * Cloudflare Workers, Express, and stdio MCP transports.
 *
 * Every skill defines:
 * - unique id, name, group, version, description
 * - clear instructions and multi-step workflow
 * - input and output schema summaries
 * - trigger conditions and acyclic dependencies
 * - quality checklist and concrete example usage
 * - deterministic exportable SKILL.md generator
 */

export type DocumentarySkillGroup =
  | 'Script Intelligence'
  | 'Historical Reconstruction'
  | 'Character Animation'
  | 'Cinematic Production'
  | 'Audio and Post Production'
  | 'Production Management';

export interface DocumentarySkillDefinition {
  id: string;
  name: string;
  group: DocumentarySkillGroup;
  version: string;
  description: string;
  instructions: string;
  workflow: string[];
  inputSchema: Record<string, string>;
  outputSchema: Record<string, string>;
  triggerConditions: string[];
  dependencies: string[];
  qualityChecklist: string[];
  exampleUsage: {
    inputSummary: string;
    expectedOutputSummary: string;
  };
  tags: string[];
  routingKeywords: string[];
}

export const DOCUMENTARY_SKILL_SCHEMA_VERSION = '1.0.0';

export const DOCUMENTARY_SKILLS: DocumentarySkillDefinition[] = [
  /* ── 1. Script Intelligence (3) ── */
  {
    id: 'script-intelligence',
    name: 'Script Intelligence',
    group: 'Script Intelligence',
    version: '1.0.0',
    description:
      'Parses raw English or Bengali documentary scripts to determine subject, historical period, emotional context, target audience, narrative purpose, and optimal production style before any scene is generated.',
    instructions:
      'Read the entire documentary script first. Extract explicit and implicit period markers, geographic locations, recurring entities, emotional registers, pacing needs, and whether the content calls for 2.5D parallax storytelling or true 3D animation. Flag Islamic depiction sensitivities and missing historical dates immediately.',
    workflow: [
      'Normalize script text while preserving Arabic, Bengali, and honorific symbols (ﷺ).',
      'Detect primary language, script length, speaking pace (WPM), and estimated runtime.',
      'Infer subject domain, historical era/century, region, and audience profile.',
      'Identify narrative purpose (educate, commemorate, investigate, inspire reflection).',
      'Select appropriate production mode (2.5D Parallax vs. Realistic 3D vs. Hybrid).',
      'Output structured analysis brief and downstream skill routing recommendations.',
    ],
    inputSchema: {
      script: 'string (required, 10–25,000 chars, English or Bengali)',
      target_audience: 'string (optional)',
      preferred_style: 'enum: auto | 2.5d-parallax | realistic-3d | hybrid',
      aspect_ratio: 'enum: 16:9 | 9:16 | 1:1',
    },
    outputSchema: {
      language: 'string (en | bn | mixed)',
      subjectSummary: 'string',
      detectedPeriod: 'string',
      emotionalContext: 'string[]',
      audienceProfile: 'string',
      narrativePurpose: 'string',
      recommendedProductionMode: '2.5d-parallax | realistic-3d | hybrid',
      safeguardFlags: 'string[]',
    },
    triggerConditions: [
      'Always runs first at Stage 1 of any documentary script workflow.',
      'User submits a raw script, outline, or premise requesting cinematic planning.',
    ],
    dependencies: [],
    qualityChecklist: [
      'Script parsed completely before any scene breakdown begins.',
      'Distinguishes single-period vs. multi-century documentary scope.',
      'Explicitly separates 2D/2.5D parallax simulation from true 3D production.',
      'Islamic visual and quotation safeguards checked before downstream steps.',
    ],
    exampleUsage: {
      inputSummary: '900-word script on 10th-century Cordoba libraries and scholars.',
      expectedOutputSummary: 'Detected Umayyad al-Andalus (10th c.), educational documentary tone, 2.5D/3D hybrid strategy.',
    },
    tags: ['script', 'analysis', 'intelligence', 'routing'],
    routingKeywords: ['documentary', 'script', 'parse', 'analyze', 'স্ক্রিপ্ট', 'বিশ্লেষণ', 'ডকুমেন্টারি'],
  },
  {
    id: 'documentary-story-architect',
    name: 'Documentary Story Architect',
    group: 'Script Intelligence',
    version: '1.0.0',
    description:
      'Transforms an analyzed script into a disciplined multi-act documentary narrative architecture with key events, turning points, evidence reveals, and pacing balance.',
    instructions:
      'Organize the documentary into clear narrative movements (Hook, Historical Context, Rising Inquiry, Turning Point, Evidence Climax, Reflection/Legacy). Assign realistic duration proportions driven by the script content—never force identical durations onto every act or event.',
    workflow: [
      'Consume script analysis metadata and narrative purpose.',
      'Segment script passages into chronological or thematic story beats.',
      'Map key events, causal links, and tension/reveal anchors.',
      'Balance exposition density with breathing room and visual moments.',
      'Deliver act-level durations, objectives, and transition hooks.',
    ],
    inputSchema: {
      script: 'string (required)',
      target_duration_sec: 'number (optional, 15–7200)',
      narrative_framework: 'enum: classic-3-act | investigative | chronological | thematic',
    },
    outputSchema: {
      acts: 'Array<{ actNumber, title, purpose, durationSec, keyEvents[], emotionalTarget }>',
      totalEstimatedDurationSec: 'number',
      pacingCurve: 'string[]',
      keyTurningPoints: 'string[]',
    },
    triggerConditions: [
      'Stage 2 of the documentary pipeline after script-intelligence.',
      'User asks for documentary structure, outline, beats, or act breakdown.',
    ],
    dependencies: ['script-intelligence'],
    qualityChecklist: [
      'Opening hook establishes stakes within the first 5–12% of runtime.',
      'Act durations vary organically with narrative weight.',
      'Historical evidence reveals occur clearly before interpretive conclusions.',
    ],
    exampleUsage: {
      inputSummary: 'Script about the House of Wisdom translation movement (8 min).',
      expectedOutputSummary: '4-act investigative arc with chronological pacing and turning-point reveal.',
    },
    tags: ['narrative', 'structure', 'acts', 'pacing'],
    routingKeywords: ['structure', 'act', 'outline', 'story', 'pacing', 'কাঠামো', 'গল্প', 'পর্ব'],
  },
  {
    id: 'emotional-journey-design',
    name: 'Emotional Journey Design',
    group: 'Script Intelligence',
    version: '1.0.0',
    description:
      'Maps audience emotional progression scene by scene so visuals, pacing, lighting, voiceover delivery, and silence support contemplative historical storytelling.',
    instructions:
      'Assign a restrained, dignified emotional register to each narrative beat (e.g. wonder, solemnity, intellectual curiosity, tension, quiet resolution). Avoid manipulative melodrama in religious history documentaries; use pacing shifts, scale contrast, and intentional silence.',
    workflow: [
      'Inspect story acts and turning points.',
      'Plot emotional intensity (1–10) and dominant mood per beat.',
      'Recommend visual/audio reinforcement (lighting warmth, lens distance, silence pauses).',
      'Flag abrupt emotional whiplash and insert breathing beats.',
    ],
    inputSchema: {
      acts_summary: 'string or structured act list',
      tone_constraint: 'enum: dignified-documentary | contemplative | urgent-investigative | educational-warm',
    },
    outputSchema: {
      emotionalCurve: 'Array<{ beat, mood, intensity, visualCue, audioCue }>',
      climaxBeat: 'string',
      silenceIntervals: 'string[]',
    },
    triggerConditions: [
      'Paired with documentary-story-architect for multi-scene documentaries.',
      'Script contains moral reflection, tragedy, triumph, or dramatic tension.',
    ],
    dependencies: ['documentary-story-architect'],
    qualityChecklist: [
      'Tone stays dignified and respectful for Islamic historical subjects.',
      'Emotional peaks have contrasting quiet setup/release beats.',
      'Every mood cue maps cleanly to camera, lighting, and sound choices.',
    ],
    exampleUsage: {
      inputSummary: 'Fall of Baghdad 1258 documentary outline.',
      expectedOutputSummary: 'Arc from luminous scholarship (5/10) to mounting dread (8/10) to solemn elegiac silence (3/10).',
    },
    tags: ['emotion', 'pacing', 'tone', 'arc'],
    routingKeywords: ['emotion', 'mood', 'tone', 'tension', 'feeling', 'আবেগ', 'অনুভূতি', 'মুড'],
  },

  /* ── 2. Historical Reconstruction (3) ── */
  {
    id: 'historical-research-verification',
    name: 'Historical Research & Verification',
    group: 'Historical Reconstruction',
    version: '1.0.0',
    description:
      'Extracts factual claims from documentary scripts, classifies evidence tiers, flags disputed or speculative details, and blocks fabricated hadith gradings or invented quotations.',
    instructions:
      'Scan every sentence for dates, rulers, cities, architectural claims, scientific achievements, Qur\'an/hadith references, and quoted speech. Classify each as Verified Fact, Scholarly Interpretation, Disputed Report, or Artistic Reconstruction. Never fabricate citations, page numbers, hadith gradings, or claims of ijma.',
    workflow: [
      'Extract atomic historical claims from script segments.',
      'Classify evidence category and confidence level per claim.',
      'Detect Qur\'an/hadith/quote references requiring primary text verification.',
      'Identify disputed narratives needing balanced multi-view phrasing.',
      'Emit scholarly verification warnings and safer narration alternatives.',
    ],
    inputSchema: {
      script: 'string (required)',
      period: 'string (optional)',
      supplied_sources: 'string[] (optional)',
    },
    outputSchema: {
      claims: 'Array<{ claimId, text, classification, confidence, verificationStatus, evidenceNeeded, warning }>',
      verificationSummary: 'object',
      safeguardViolations: 'string[]',
    },
    triggerConditions: [
      'Stage 3 of every historical documentary workflow.',
      'Script mentions dates, hadith, Qur\'an, chronicles, scholars, or disputed events.',
    ],
    dependencies: ['script-intelligence'],
    qualityChecklist: [
      'Zero fabricated references, hadith gradings, or consensus claims.',
      'Clearly separates Verified Fact, Interpretation, Disputed Report, and Reconstruction.',
      'Scenes with speculative dialogue or architecture carry verification warnings.',
    ],
    exampleUsage: {
      inputSummary: 'Script quoting a famous anecdote about an Abbasid judge.',
      expectedOutputSummary: 'Flags anecdote as adab/literary chronicle requiring primary edition check before labeling authentic.',
    },
    tags: ['verification', 'evidence', 'hadith', 'sources'],
    routingKeywords: ['claim', 'verify', 'source', 'evidence', 'hadith', 'quran', 'দাবি', 'সূত্র', 'হাদীস', 'প্রমাণ'],
  },
  {
    id: 'historical-world-builder',
    name: 'Historical World Builder',
    group: 'Historical Reconstruction',
    version: '1.0.0',
    description:
      'Constructs period-locked architectural, urban, geographic, and climatic environment Bibles with clear boundaries between attested remains and artistic reconstruction.',
    instructions:
      'Lock each location to one specific century and region. Specify terrain, water systems, street geometry, masonry, roofing, interiors, and vegetation. Explicitly mark speculative elevations or vanished quarters as Artistic Reconstruction so later centuries never bleed in.',
    workflow: [
      'Identify unique locations across the script and group by period.',
      'Lock regional materials (mud-brick, kiln brick, limestone, gypsum plaster, timber).',
      'Document spatial layout, scale landmarks, and ambient props.',
      'Establish day/night and seasonal weather rules for continuity.',
      'Mark confidence status and required anachronism negatives.',
    ],
    inputSchema: {
      locations: 'string[]',
      period: 'string',
      region: 'string',
      evidence_notes: 'string (optional)',
    },
    outputSchema: {
      environments: 'Array<{ locationId, name, period, materials[], architecture, weatherRules, dayNightStates, evidenceStatus, negativeConstraints[] }>',
    },
    triggerConditions: [
      'Stage 4 whenever scenes include cities, buildings, courts, markets, deserts, or interiors.',
    ],
    dependencies: ['historical-research-verification'],
    qualityChecklist: [
      'No cross-century architectural bleeding (e.g. Ottoman domes in 7th-c. Hijaz).',
      'Every location carries an explicit location_id and weather/time continuity rules.',
      'Speculative structural details are labeled Artistic Reconstruction.',
    ],
    exampleUsage: {
      inputSummary: 'Early Abbasid Baghdad canal market and paper workshop.',
      expectedOutputSummary: 'Kiln-brick & juss plaster palette, canal barges, wooden stalls, no later Mamluk ablaq masonry.',
    },
    tags: ['worldbuilding', 'architecture', 'environment', 'period'],
    routingKeywords: ['city', 'architecture', 'environment', 'world', 'location', 'শহর', 'স্থাপত্য', 'পরিবেশ'],
  },
  {
    id: 'cultural-authenticity-design',
    name: 'Cultural Authenticity Design',
    group: 'Historical Reconstruction',
    version: '1.0.0',
    description:
      'Ensures period-accurate textiles, garments, domestic objects, writing tools, trade goods, etiquette, and everyday civic life tailored to region, century, and social class.',
    instructions:
      'Avoid generic orientalist tropes. Match fibers (linen, wool, cotton, silk for elites), natural dyes, footwear, headgear, lamps, vessels, and market practices strictly to attested regional norms. Note where evidence is sparse and flag symbolic alternatives when direct depiction is inappropriate.',
    workflow: [
      'Determine socioeconomic tier, occupation, climate, and period.',
      'Specify authentic garments, dyes, weave textures, and accessories.',
      'List period-accurate props (parchment/rag paper, reed pens, brass oil lamps, clay amphorae).',
      'Document respectful cultural gestures and spatial etiquette.',
      'Compile banned anachronisms and orientalist clichés.',
    ],
    inputSchema: {
      period: 'string',
      region: 'string',
      social_roles: 'string[]',
    },
    outputSchema: {
      costumePalette: 'object[]',
      authenticProps: 'string[]',
      etiquetteNotes: 'string[]',
      bannedTropes: 'string[]',
    },
    triggerConditions: [
      'Triggered alongside historical-world-builder and character-continuity-engine.',
    ],
    dependencies: ['historical-world-builder'],
    qualityChecklist: [
      'No synthetic fabrics, modern eyewear, plastic props, or anachronistic weapons.',
      'Class and climate distinctions clearly represented.',
      'Avoids stereotypical Hollywood orientalist clichés.',
    ],
    exampleUsage: {
      inputSummary: '10th-century Andalusi bookbinder and student.',
      expectedOutputSummary: 'Undyed wool/linen tunics, leather-bound quires, reed qalam, carved olive-wood desk, indigo/ochre trims.',
    },
    tags: ['culture', 'costume', 'props', 'authenticity'],
    routingKeywords: ['costume', 'prop', 'culture', 'garment', 'tradition', 'পোশাক', 'সংস্কৃতি'],
  },

  /* ── 3. Character Animation (3) ── */
  {
    id: 'character-continuity-engine',
    name: 'Character Continuity Engine',
    group: 'Character Animation',
    version: '1.0.0',
    description:
      'Creates reusable Character Bibles with immutable visual anchors, silhouette notes, age/expression sheets, wardrobe palettes, and prop locks across every scene.',
    instructions:
      'Assign each character a unique character_id. Lock face/age archetype (or anonymous silhouette for sensitive figures), height proportions, costume layers, dye palette, and signature props. Enforce absolute prohibition: never create a visual profile or likeness for Prophet Muhammad ﷺ.',
    workflow: [
      'Extract recurring named/anonymous roles from the script.',
      'Apply Islamic sacred depiction safeguard gate immediately.',
      'Define silhouette, proportions, palette swatches, and prop locks.',
      'Generate turnaround/reference sheet specification (front, 3/4, profile, expression row).',
      'Attach immutable continuity constraints to inject into scene prompts.',
    ],
    inputSchema: {
      characters: 'Array<{ nameOrRole, ageGroup, occupation, period, appearanceNotes? }>',
      style_mode: 'string',
    },
    outputSchema: {
      characterBible: 'Array<{ characterId, role, visualAnchors, wardrobeLock, propsLock, referenceSheetSpec, continuityRules[], safeguardStatus }>',
    },
    triggerConditions: [
      'Stage 4 whenever the script features recurring human figures or archetypes.',
    ],
    dependencies: ['cultural-authenticity-design'],
    qualityChecklist: [
      'Zero visual depiction profiles generated for Prophet Muhammad ﷺ.',
      'Every character has a locked palette, wardrobe, and prop list.',
      'Reference sheet covers front, 3/4, profile, and expression cues.',
    ],
    exampleUsage: {
      inputSummary: 'Elderly astronomer and young apprentice in 9th-c. Baghdad.',
      expectedOutputSummary: 'Distinct silhouettes, saffron vs. slate-indigo wool robes, brass astrolabe prop lock.',
    },
    tags: ['character', 'continuity', 'bible', 'wardrobe'],
    routingKeywords: ['character', 'bible', 'continuity', 'costume', 'avatar', 'চরিত্র', 'কন্টিনিউটি'],
  },
  {
    id: 'advanced-character-animation',
    name: 'Advanced Character Animation',
    group: 'Character Animation',
    version: '1.0.0',
    description:
      'Directs physically grounded character acting, facial micro-expressions, eye-line discipline, weight shifts, secondary cloth motion, and Wardrobe-Rule I2V action instructions.',
    instructions:
      'Choreograph restrained, believable documentary acting. Break performance into anticipation, main action, and settle phases. When targeting AI Image-to-Video, obey the Wardrobe Rule: describe motion, expression, and camera only—do not re-describe locked clothing details.',
    workflow: [
      'Read scene emotional register and character objective.',
      'Define primary gesture, posture, weight distribution, and breath rhythm.',
      'Specify facial micro-expressions and eye-line target.',
      'Add secondary motion cues (robe hem, scarf drift, lantern swing).',
      'Distinguish 2.5D puppet/parallax rig notes from full 3D skeletal/facial rig notes.',
    ],
    inputSchema: {
      character_id: 'string',
      scene_action: 'string',
      emotion: 'string',
      production_mode: '2.5d-parallax | realistic-3d | hybrid',
    },
    outputSchema: {
      actingBeat: 'object',
      facialExpressions: 'string[]',
      bodyLanguage: 'string[]',
      secondaryMotion: 'string[]',
      i2vActionPrompt: 'string',
    },
    triggerConditions: [
      'Stage 7 when scenes involve character performance, dialogue, or emotional close-ups.',
    ],
    dependencies: ['character-continuity-engine', 'emotional-journey-design'],
    qualityChecklist: [
      'Naturalistic, non-exaggerated performance suited to documentary realism.',
      'Separates 2.5D layered motion from true 3D rig animation instructions.',
      'I2V motion prompt obeys the Wardrobe Rule.',
    ],
    exampleUsage: {
      inputSummary: 'Scholar pauses mid-writing, lifts eyes toward courtyard light.',
      expectedOutputSummary: 'Subtle brow soften, wrist settle on parchment, slight tunic sleeve lag, 3–4s smooth hold.',
    },
    tags: ['animation', 'acting', 'expression', 'i2v'],
    routingKeywords: ['animation', 'acting', 'expression', 'motion', 'gesture', 'অ্যানিমেশন', 'অভিনয়', 'ভঙ্গি'],
  },
  {
    id: 'crowd-and-background-animation',
    name: 'Crowd and Background Animation',
    group: 'Character Animation',
    version: '1.0.0',
    description:
      'Plans believable market crowds, caravan trails, natural wind/water/foliage motion, birds, dust motes, and smoke drift while avoiding distracting background loops.',
    instructions:
      'Layer background life in three depth tiers (near passersby, mid market/caravan flow, far silhouettes). Define density, movement vectors, natural ambient motion (palm fronds, cloth awnings, courtyard ripples, hearth smoke), and clear technical differences between 2.5D looping sprites and 3D crowd simulation.',
    workflow: [
      'Assess scene location scale and time of day to choose realistic crowd density.',
      'Assign directional movement paths that never distract from focal action.',
      'Specify natural environmental animation (wind, water, particles, birds).',
      'Tag 2.5D layered playback vs. true 3D boid/navmesh simulation specs.',
    ],
    inputSchema: {
      location_id: 'string',
      time_of_day: 'string',
      crowd_density: 'none | sparse | moderate | bustling',
      production_mode: '2.5d-parallax | realistic-3d | hybrid',
    },
    outputSchema: {
      crowdInstructions: 'object',
      naturalEnvironmentMotion: 'string[]',
      performanceBudgetNote: 'string',
    },
    triggerConditions: [
      'Markets, city establishing shots, mosques/courtyards, caravans, or exterior landscapes.',
    ],
    dependencies: ['historical-world-builder'],
    qualityChecklist: [
      'Background motion supports foreground narrative instead of competing with it.',
      'Period-accurate transport, animals, and dress across all background groups.',
      'Explicitly separates 2.5D sprite layers from true 3D crowd simulation.',
    ],
    exampleUsage: {
      inputSummary: 'Bustling Karkh canal market at late morning.',
      expectedOutputSummary: 'Tiered porter lanes, slow barge drift, flapping linen awnings, dust shafts in warm sunlight.',
    },
    tags: ['crowd', 'background', 'environment-motion', 'particles'],
    routingKeywords: ['crowd', 'market', 'background', 'caravan', 'wind', 'জনতা', 'ভিড়', 'পরিবেশ'],
  },

  /* ── 4. Cinematic Production (3) ── */
  {
    id: 'cinematic-scene-composition',
    name: 'Cinematic Scene Composition',
    group: 'Cinematic Production',
    version: '1.0.0',
    description:
      'Designs layered visual staging, focal hierarchy, negative space, symbolic framing, and aspect-ratio safe zones across 16:9, 9:16, and 1:1 deliverables.',
    instructions:
      'Guide viewer eye-flow using rule of thirds, architectural leading lines, foreground framing elements, and atmospheric perspective. Provide symbolic environmental storytelling frames when direct depiction is inappropriate. Include explicit framing notes for 16:9, 9:16 (caption safe zones), or 1:1.',
    workflow: [
      'Clarify each shot\'s narrative purpose and focal subject.',
      'Design foreground, midground, and background depth layers.',
      'Define leading lines, visual balance, and breathing space.',
      'Apply aspect-ratio framing and caption safe margins.',
      'Substitute symbolic environmental composition whenever sacred depiction rules apply.',
    ],
    inputSchema: {
      scene_purpose: 'string',
      aspect_ratio: '16:9 | 9:16 | 1:1',
      production_mode: '2.5d-parallax | realistic-3d | hybrid',
    },
    outputSchema: {
      compositionRules: 'string[]',
      depthLayers: 'object',
      safeZones: 'string',
      symbolicAlternative: 'string | null',
    },
    triggerConditions: [
      'Stages 5 and 6 for every visual scene and establishing shot.',
    ],
    dependencies: ['script-intelligence', 'historical-world-builder'],
    qualityChecklist: [
      'Clear single focal anchor per shot.',
      'Safe margins respect 9:16 UI/caption zones or 16:9 cinematic thirds.',
      'No crowded compositions or competing high-contrast background clutter.',
    ],
    exampleUsage: {
      inputSummary: 'Wide 16:9 courtyard library reveal vs. 9:16 mobile reel crop.',
      expectedOutputSummary: 'Arched colonnade framing with central desk anchor; 9:16 bottom 20% reserved for subtitles.',
    },
    tags: ['composition', 'framing', 'aspect-ratio', 'parallax'],
    routingKeywords: ['composition', 'frame', 'layer', 'layout', 'ratio', 'কম্পোজিশন', 'ফ্রেম'],
  },
  {
    id: 'advanced-camera-direction',
    name: 'Advanced Camera Direction',
    group: 'Cinematic Production',
    version: '1.0.0',
    description:
      'Plans motivated shot angles, focal lengths, depth of field, camera rigs/movements, match cuts, and motion continuity across 2.5D and true 3D production modes.',
    instructions:
      'Every camera move must be emotionally or narratively motivated. Specify focal length (14–135mm), aperture/depth-of-field feel, camera height, move curve, and screen-direction continuity across cuts. Explicitly differentiate 2.5D multi-plane pan/zoom from true 3D dolly, crane, orbit, and rack focus.',
    workflow: [
      'Select shot size and angle aligned with scene tension and purpose.',
      'Assign focal length and depth-of-field profile.',
      'Choose motivated camera movement with exact start/end framing.',
      'Verify 180-degree axis and screen-direction continuity across adjacent cuts.',
      'Emit true 3D rig parameters or 2.5D parallax layer speeds as appropriate.',
    ],
    inputSchema: {
      shot_type: 'string',
      emotional_goal: 'string',
      production_mode: '2.5d-parallax | realistic-3d | hybrid',
      aspect_ratio: '16:9 | 9:16 | 1:1',
    },
    outputSchema: {
      angle: 'string',
      lensMm: 'number',
      depthOfField: 'string',
      movement: 'string',
      continuityAxis: 'string',
      modeSpecificSpec: 'string',
    },
    triggerConditions: [
      'Stage 7 for every shot in the storyboard and editing timeline.',
    ],
    dependencies: ['cinematic-scene-composition', 'emotional-journey-design'],
    qualityChecklist: [
      'No unmotivated spinning or hyperactive camera moves in dignified scenes.',
      'True 3D camera rigs never confused with simulated 2.5D zoom/pan.',
      'Match-cut geometry and screen direction remain continuous across cuts.',
    ],
    exampleUsage: {
      inputSummary: 'Transition from close-up ink drop to aerial river delta.',
      expectedOutputSummary: '85mm macro hold -> slow push-in match-cut -> 24mm elevated glide along canal curve.',
    },
    tags: ['camera', 'lens', 'dof', 'cinematography'],
    routingKeywords: ['camera', 'lens', 'dolly', 'zoom', 'angle', 'shot', 'ক্যামেরা', 'লেন্স', 'শট'],
  },
  {
    id: 'cinematic-lighting-atmosphere',
    name: 'Cinematic Lighting & Atmosphere',
    group: 'Cinematic Production',
    version: '1.0.0',
    description:
      'Specifies physically motivated historical lighting (sun, moon, oil lamps, hearth fire), volumetric shafts, atmospheric perspective, color temperature, and day/night/weather continuity.',
    instructions:
      'Restrict light sources strictly to period-accurate physics—solar azimuth, open sky bounce, olive-oil/tallow lamps, candles, braziers. Never introduce electric/LED/neon hues. Maintain sun direction, shadow softness, haze density, and wet/dry surface state consistently across contiguous scenes.',
    workflow: [
      'Lock time of day, solar/lunar angle, and weather state from Environment Bible.',
      'Design key, fill, rim, and practical motivated light ratios.',
      'Specify volumetric rays, dust shafts, fog, or desert heat haze.',
      'Document Kelvin color temperatures and day/night transition bridges.',
      'Separate painted 2.5D gradient/overlay lighting from true 3D global illumination & volumetrics.',
    ],
    inputSchema: {
      location_id: 'string',
      time_of_day: 'string',
      weather: 'string',
      mood: 'string',
      production_mode: '2.5d-parallax | realistic-3d | hybrid',
    },
    outputSchema: {
      keyLight: 'string',
      fillAndRim: 'string',
      practicalSources: 'string[]',
      volumetricAndAtmosphere: 'string',
      colorPaletteHex: 'string[]',
      continuityLock: 'string',
    },
    triggerConditions: [
      'Stage 7 alongside camera direction; mandatory when time of day or weather changes.',
    ],
    dependencies: ['historical-world-builder', 'emotional-journey-design'],
    qualityChecklist: [
      'Zero neon, LED, or unmotivated artificial rim lights.',
      'Key light direction matches across consecutive shots inside the same scene.',
      'Weather and wetness continuity tracked across cuts.',
    ],
    exampleUsage: {
      inputSummary: 'Dusk interior courtyard manuscript room.',
      expectedOutputSummary: 'Cool indigo skylight fill (7000K) vs. warm brass oil lamp key (2400K), gentle dust shafts.',
    },
    tags: ['lighting', 'atmosphere', 'volumetric', 'color'],
    routingKeywords: ['light', 'lighting', 'shadow', 'atmosphere', 'fog', 'weather', 'আলো', 'লাইটিং', 'আবহাওয়া'],
  },
  {
    id: 'movielook-vocabulary',
    name: 'MOVIELOOK Vocabulary',
    group: 'Cinematic Production',
    version: '1.0.0',
    description:
      'Turn any plain build into a cinematic movie scene using exactly 10 technical vocabulary terms, in the "Plain Build. Movie Scene. +10 words" reel format. Use when user gives any scene and wants a build prompt, video prompt, or reel script.',
    instructions:
      'Rule: Never say "make it realistic". Name the exact technique. 1 word = 1 visible transformation. Exactly 10 words. Scene Swap: Water = water shader + sea spray, Desert = sand shader + heat haze + dust, Snow = snow shader + snowfall, City night = wetness maps + neon + rain (for pre-modern Islamic historical scenes, swap neon glow to brass oil-lamp glow / lantern glow to avoid anachronisms), Interior = god rays + dust motes, Space = rim lighting + lens flare. Hard rules: Every term must be visible. No vague words like realistic, beautiful, detailed, 4K. Time arc is mandatory: midday -> sunset -> dusk -> night.',
    workflow: [
      '1. Geometry break: noise displacement / erosion / fractured geometry',
      '2. Detail modeling: procedural modeling / kitbashing',
      '3. Environment scatter: instanced foliage / procedural scattering',
      '4. Material: PBR materials / weathered textures / wetness maps',
      '5. Shadow + time: shadow mapping / golden hour / global illumination',
      '6. Surface shader: water shader / snow shader / sand shader / caustics',
      '7. Volumetric: volumetric light / volumetric fog / god rays',
      '8. Emissive: emissive lighting / window glow / neon glow (or brass oil-lamp glow for historical Islamic scenes)',
      '9. Particles: particle systems / dust motes / embers / rain / fireflies',
      '10. Post: bloom and color grading / depth of field / film grain (time arc mandatory: midday -> sunset -> dusk -> night)',
    ],
    inputSchema: {
      scene: 'string (required — any plain build or historical setting to transform)',
      scene_type: 'enum (optional): water | desert | snow | city-night | interior | space | historical-islamic',
      cta_keyword: 'string (optional — ALL CAPS comment keyword for reel CTA)',
    },
    outputSchema: {
      partA_tenWords: 'Array 1/10 to 10/10 with narration: "[Term]. [Before] turns into [after]." (max 9 words)',
      partB_masterBuildPrompt: 'string (Master build prompt for Claude Code / Three.js)',
      partC_aiVideoPrompt: 'string (AI video prompt for Veo / Kling / Runway, locked camera, no cut)',
      partD_reelScript: 'string (35–45s reel script: 0–3s split-screen hook, 10 steps x 3s, payoff split-screen, CTA comment keyword in ALL CAPS)',
    },
    triggerConditions: [
      'User gives any scene and wants a "Plain Build. Movie Scene. +10 words" reel format.',
      'User asks for a Three.js / Claude Code build prompt, Veo / Kling / Runway locked-camera video prompt, or 35–45s reel script.',
    ],
    dependencies: ['cinematic-scene-composition', 'cinematic-lighting-atmosphere'],
    qualityChecklist: [
      'Exactly 10 visible technical vocabulary terms in the Golden Order (1/10 to 10/10).',
      'Zero vague words: realistic, beautiful, detailed, 4K.',
      'Each narration follows "[Term]. [Before] turns into [after]." in max 9 words.',
      'Time arc included and mandatory: midday -> sunset -> dusk -> night.',
      'Output always contains all 4 parts (A, B, C, D) with locked camera and no cut in Part C.',
      'For pre-modern Islamic historical scenes, replace neon glow with brass oil-lamp glow / lantern glow.',
    ],
    exampleUsage: {
      inputSummary: 'Abbasid Baghdad plain courtyard library transformed with oil-lamp glow instead of neon.',
      expectedOutputSummary: 'Part A (1/10–10/10 exact technical terms + <=9-word narrations), Part B (Three.js build prompt), Part C (Veo/Kling locked-camera prompt), Part D (35–45s reel script with midday->sunset->dusk->night arc & ALL CAPS CTA).',
    },
    tags: ['movielook', 'vocabulary', 'threejs', 'reel', 'prompt', 'veo', 'kling', 'runway'],
    routingKeywords: ['movielook', 'plain build', 'movie scene', '10 words', 'reel script', 'veo', 'kling', 'runway', 'three.js', 'মুভিলুক', 'রিল স্ক্রিপ্ট', '১০ শব্দ'],
  },

  /* ── 5. Audio and Post Production (5) ── */
  {
    id: 'dialogue-and-voice-direction',
    name: 'Dialogue & Voice Direction',
    group: 'Audio and Post Production',
    version: '1.0.0',
    description:
      'Produces documentary narration notes, character dialogue direction, pronunciation guidance, pause timing, and multi-language subtitle formatting plans.',
    instructions:
      'Keep narration calm, authoritative, and source-honest (explicitly signposting interpretations or disputes). Label any dramatized character dialogue clearly as reconstruction. Include target speaking pace (WPM), emphasis words, breath pauses, and bilingual/multi-language subtitle guidelines (EN/BN/AR).',
    workflow: [
      'Separate narrator tracks from character dialogue lines.',
      'Assign voice tone, pace (WPM), emotional warmth, and pause markers.',
      'Flag Arabic/historical names with phonetic pronunciation guidance.',
      'Mark dramatized lines explicitly so audiences never mistake them for verbatim quotes.',
      'Generate multi-language subtitle timing and line-length guidance.',
    ],
    inputSchema: {
      script_segment: 'string',
      languages: 'string[] (e.g. ["en", "bn", "ar"])',
      tone: 'string',
    },
    outputSchema: {
      narrationDirection: 'object',
      dialogueTracks: 'object[]',
      pronunciationGuide: 'string[]',
      subtitlePlan: 'object',
    },
    triggerConditions: [
      'Stage 8 for narrated documentaries, dramatic voiceovers, or multilingual releases.',
    ],
    dependencies: ['documentary-story-architect', 'historical-research-verification'],
    qualityChecklist: [
      'No invented quotations attributed to Prophet Muhammad ﷺ or verified historical figures.',
      'Dramatized speech visibly/audibly tagged as reconstruction.',
      'Subtitle line breaks respect aspect-ratio reading speed (max 17–21 chars/sec).',
    ],
    exampleUsage: {
      inputSummary: 'Bilingual English/Bengali narration segment introducing al-Khwarizmi.',
      expectedOutputSummary: '135 WPM calm cadence, phonetic cue for name, 0.5s pause before thesis line, EN+BN SRT plan.',
    },
    tags: ['narration', 'dialogue', 'voice', 'subtitles'],
    routingKeywords: ['narration', 'dialogue', 'voice', 'subtitle', 'caption', 'ন্যারেশন', 'সংলাপ', 'ভয়েস', 'সাবটাইটেল'],
  },
  {
    id: 'bengali-voice-and-pronunciation-direction',
    name: 'Bengali Voice & Pronunciation Direction',
    group: 'Audio and Post Production',
    version: '1.0.0',
    description:
      'Formats Bengali documentary and Islamic story scripts for natural, non-robotic voiceover delivery (ElevenLabs, Gemini TTS, CapCut TTS) with pause timing, emotional cues, and Arabic/Islamic name pronunciation guidance—zero paid API required.',
    instructions:
      'Convert raw Bengali narration or scripts into voiceover-ready Standard/Conversational Bengali suitable for human or TTS recording. Insert explicit pause cues around দাঁড়ি (।), প্রশ্নচিহ্ন (?), em-dashes, and historical reveals. Provide phonetic Bengali pronunciation guidance for Arabic, Persian, and Islamic historical names plus honorifics (সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম). Never fabricate quotes attributed to Prophet Muhammad ﷺ and never claim an MP3 audio file has been rendered.',
    workflow: [
      'Detect whether the script is long-form documentary (110–120 WPM) or 9:16 vertical short (125–135 WPM).',
      'Clean stiff robotic phrasing into clear, dignified spoken Bengali while preserving factual meaning.',
      'Insert explicit breath/silence timing markers ([পজ ০.৫ সে.], [ধীর ও গম্ভীর], [উদ্দীপনাময়]).',
      'Attach Bengali phonetic pronunciation notes for Arabic/Islamic names, places, and honorifics.',
      'Separate narrator track from character dialogue tracks so multi-voice TTS assembly stays clean.',
      'Output copy-ready script notes tailored for ElevenLabs Multilingual, Google Gemini TTS, or CapCut Android TTS.',
    ],
    inputSchema: {
      script: 'string (Bengali or mixed Bengali/English narration)',
      format: 'enum: documentary | vertical-9x16 | educational',
      tone: 'string (optional, e.g. গম্ভীর, উষ্ণ, চিন্তাশীল)',
    },
    outputSchema: {
      targetPaceWpm: 'number (110–135 WPM)',
      pauseRules: 'string[]',
      pronunciationGlossary: 'Array<{ term, spokenGuide, note }>',
      ttsDeliveryTips: 'string[]',
      honestScopeNotice: 'string (planning/direction only; no MP3 rendered)',
    },
    triggerConditions: [
      'Script contains Bengali text or user requests Bengali voiceover / TTS direction.',
      'User asks how to make Bengali narration sound natural in ElevenLabs, Gemini TTS, or CapCut.',
    ],
    dependencies: ['dialogue-and-voice-direction'],
    qualityChecklist: [
      'Speaking pace fits natural Bengali cadence (110–120 WPM documentary, 125–135 WPM shorts).',
      'Arabic/Islamic names and honorifics (ﷺ) carry accurate Bengali spoken guidance.',
      'Pause cues placed cleanly before punchlines, scripture references, and transitions.',
      'Zero fabricated quotes attributed to Prophet Muhammad ﷺ.',
      'Explicitly clarifies this skill prepares voice-ready text only and does NOT render MP3 audio.',
    ],
    exampleUsage: {
      inputSummary: 'আব্বাসীয় যুগে বাগদাদের বাইতুল হিকমা ও আল-খাওয়ারিজমির অবদান নিয়ে ৯০ সেকেন্ডের বাংলা শর্টস স্ক্রিপ্ট।',
      expectedOutputSummary: '125 WPM শর্টস পেসিং, দাঁড়ি ও রহস্য লাইনের আগে ০.৫ সে. পজ, আরবি নামের বাংলা উচ্চারণ গাইড ও ElevenLabs/CapCut পেস্ট-রেডি নির্দেশনা।',
    },
    tags: ['bengali', 'voice', 'tts', 'pronunciation', 'narration'],
    routingKeywords: ['bengali voice', 'bangla voice', 'tts', 'elevenlabs', 'pronunciation', 'বাংলা ভয়েস', 'ভয়েসওভার', 'উচ্চারণ', 'কণ্ঠ'],
  },
  {
    id: 'immersive-soundscape-design',
    name: 'Immersive Soundscape Design',
    group: 'Audio and Post Production',
    version: '1.0.0',
    description:
      'Designs period-plausible ambient beds, tactile foley, directional SFX, and intentional silence cues without anachronistic modern audio artifacts.',
    instructions:
      'Anchor soundscapes in authentic physics and materials (stone footsteps, linen rustle, reed pen on paper, courtyard water, desert wind, distant animal hooves). Strictly ban modern city rumble, electrical hum, or digital swooshes unless stylized motion accents are requested.',
    workflow: [
      'Map ambient room/exterior tone for each location_id.',
      'List synchronized tactile foley events tied to character/prop actions.',
      'Place atmospheric transitions (J-cuts/L-cuts) to bridge scene cuts seamlessly.',
      'Specify silence drops before critical historical reveals.',
      'Balance relative dB headroom so voice always leads.',
    ],
    inputSchema: {
      location_id: 'string',
      scene_actions: 'string[]',
      weather: 'string',
    },
    outputSchema: {
      ambientBeds: 'string[]',
      foleyCues: 'object[]',
      sfxTransitions: 'string[]',
      silenceBeats: 'string[]',
      mixingHeadroom: 'string',
    },
    triggerConditions: [
      'Stage 8 alongside narration and editing plans.',
    ],
    dependencies: ['historical-world-builder'],
    qualityChecklist: [
      'Zero modern traffic, airplane, electrical, or synthetic sci-fi hums.',
      'Ambient room tone remains continuous across shots in the same location.',
      'Voice clarity protected with clear headroom (-16 to -14 LUFS loudness guide).',
    ],
    exampleUsage: {
      inputSummary: 'Night scriptorium with wind outside and reed pen writing.',
      expectedOutputSummary: 'Muted courtyard breeze (-28 dB), rhythmic qalam scratch, soft parchment turn, oil-wick crackle.',
    },
    tags: ['soundscape', 'sfx', 'foley', 'ambience'],
    routingKeywords: ['sound', 'soundscape', 'sfx', 'foley', 'ambience', 'সাউন্ড', 'শব্দ', 'অ্যাম্বিয়েন্ট'],
  },
  {
    id: 'cinematic-music-direction',
    name: 'Cinematic Music Direction',
    group: 'Audio and Post Production',
    version: '1.0.0',
    description:
      'Plans respectful, scene-based musical direction, tonal palette, tempo, dynamics, and voice-first silence cues—including optional nasheed/vocal-only or minimal acoustic modes.',
    instructions:
      'Let the user\'s cultural/editorial preference govern instrumentation (support acoustic modal, atmospheric drone, vocal-only/percussion-free, or silence-only options). Define entry/exit points, dynamic swells, and ducking under narration. Label musical mood cues clearly as artistic scoring.',
    workflow: [
      'Read emotional journey curve for each act and scene.',
      'Choose appropriate sonic policy (modal acoustic / vocal-only / minimal ambient / silence).',
      'Assign tempo, dynamic intensity (1–5), and cue in/out timings.',
      'Schedule complete music drop-outs for solemn or sacred passages.',
    ],
    inputSchema: {
      emotional_arc: 'string',
      audio_policy: 'enum: minimal-acoustic | vocal-only | ambient-drone | no-music',
    },
    outputSchema: {
      musicCues: 'Array<{ sceneId, cueName, mood, policy, tempoBpm, entryNote, exitNote, duckingDb }>',
      silenceZones: 'string[]',
    },
    triggerConditions: [
      'Stage 8 for full documentary or emotional short production packages.',
    ],
    dependencies: ['emotional-journey-design'],
    qualityChecklist: [
      'Respects user\'s audio preference (including no-music or vocal-only).',
      'Never overpowers spoken narration or solemn historical quotes.',
      'Smooth harmonic transitions and deliberate silence intervals defined.',
    ],
    exampleUsage: {
      inputSummary: 'Contemplative documentary finale honoring preserved manuscripts.',
      expectedOutputSummary: 'Gentle vocal-only/acoustic bed swells post-narration, ducks -14 dB under voice, fades to silence.',
    },
    tags: ['music', 'score', 'mood', 'dynamics'],
    routingKeywords: ['music', 'score', 'bgm', 'tempo', 'nasheed', 'মিউজিক', 'সুর', 'ব্যাকগ্রাউন্ড'],
  },
  {
    id: 'professional-video-editing',
    name: 'Professional Video Editing',
    group: 'Audio and Post Production',
    version: '1.0.0',
    description:
      'Assembles shot durations, motivated cuts, match cuts, J/L audio bridges, color grade consistency, subtitle timing, and delivery specs for 16:9, 9:16, and 1:1.',
    instructions:
      'Construct an exact timecoded editing timeline (EDL-style plan). Never force uniform cut lengths: let establishing shots breathe (6–12s) while tension/montage beats tighten (1.5–4s). Pair cuts with motivated transitions (cut, match cut, L-cut, slow cross-dissolve across centuries) and platform-appropriate export parameters.',
    workflow: [
      'Sequence all shots with cumulative start/end timecodes.',
      'Assign motivated cut type and transition duration.',
      'Place audio J-cuts/L-cuts, music fades, and subtitle blocks.',
      'Define unified LUT/color-grade continuity notes.',
      'Output export preset specs for 16:9 (1920x1080), 9:16 (1080x1920), or 1:1 (1080x1080).',
    ],
    inputSchema: {
      scenes: 'structured scene/shot list',
      aspect_ratio: '16:9 | 9:16 | 1:1',
      frame_rate: '24 | 25 | 30',
    },
    outputSchema: {
      timelineTracks: 'object[]',
      totalRuntimeSec: 'number',
      transitionSummary: 'string[]',
      colorGradeSpec: 'string',
      exportSpec: 'object',
    },
    triggerConditions: [
      'Stage 11 or standalone editing timeline requests.',
    ],
    dependencies: ['storyboard-and-shot-planner', 'dialogue-and-voice-direction', 'immersive-soundscape-design', 'cinematic-music-direction'],
    qualityChecklist: [
      'Timecodes are contiguous with zero unintended black gaps.',
      'Cut pacing matches emotional rhythm instead of fixed uniform lengths.',
      'Subtitle track timing aligns accurately with narration cadence.',
    ],
    exampleUsage: {
      inputSummary: '18-shot 3-minute documentary sequence in 16:9 at 24fps.',
      expectedOutputSummary: 'Full timecoded video/narration/SFX/music/subtitle EDL with match-cut bridges and 1080p export spec.',
    },
    tags: ['editing', 'timeline', 'edl', 'transitions'],
    routingKeywords: ['edit', 'editing', 'timeline', 'cut', 'transition', 'capcut', 'এডিটিং', 'টাইমলাইন', 'কাট'],
  },

  /* ── 6. Production Management (2) ── */
  {
    id: 'storyboard-and-shot-planner',
    name: 'Storyboard and Shot Planner',
    group: 'Production Management',
    version: '1.0.0',
    description:
      'Breaks scenes into variable shot sequences and compiles complete copy-ready image generation prompts, video/I2V motion prompts, and strict negative prompts.',
    instructions:
      'Generate multiple shots per scene whenever narrative action, reveals, or reactions demand coverage—never lock every scene to the same shot count or duration. Attach image_generation_prompt, video_generation_prompt (Wardrobe-Rule compliant), negative_prompt, continuity anchors, and evidence refs to every scene and shot.',
    workflow: [
      'Read scene breakdown, Character Bible, and Environment Bible.',
      'Determine optimal shot count and duration per scene from script beats.',
      'Write concise, unambiguous image generation prompt per shot (aspect ratio aware).',
      'Write motion-only video/I2V prompt separating 2.5D parallax vs. 3D motion.',
      'Attach strict anachronism & Islamic visual safeguard negative prompts.',
    ],
    inputSchema: {
      scenes: 'structured scenes',
      aspect_ratio: '16:9 | 9:16 | 1:1',
      production_mode: '2.5d-parallax | realistic-3d | hybrid',
    },
    outputSchema: {
      shots: 'Array<{ shotId, sceneId, durationSec, shotType, camera, imagePrompt, videoPrompt, negativePrompt, continuityNotes }>',
    },
    triggerConditions: [
      'Stages 6 and 9 for complete shot lists and storyboard prompt exports.',
    ],
    dependencies: ['cinematic-scene-composition', 'advanced-camera-direction', 'cinematic-lighting-atmosphere', 'character-continuity-engine'],
    qualityChecklist: [
      'Shot counts and durations vary naturally according to script weight.',
      'Every prompt includes aspect ratio framing, negative prompt, and continuity lock.',
      'Video prompts clearly separate 2.5D motion from true 3D camera choreography.',
    ],
    exampleUsage: {
      inputSummary: 'Scene with establishing wide, character reveal, manuscript insert, and quiet reaction.',
      expectedOutputSummary: '4 distinct shots (7s, 5s, 3s, 6s) with paired image, I2V motion, and negative prompts.',
    },
    tags: ['storyboard', 'shots', 'prompts', 'planning'],
    routingKeywords: ['storyboard', 'shot', 'prompt', 'panel', 'স্টোরিবোর্ড', 'প্রম্পট'],
  },
  {
    id: 'documentary-quality-control',
    name: 'Documentary Quality Control',
    group: 'Production Management',
    version: '1.0.0',
    description:
      'Audits the full documentary package for Islamic depiction safety, historical integrity, period mixing, anachronisms, missing citations, continuity gaps, and schema completeness.',
    instructions:
      'Run deterministic checks across every scene, shot, claim, character, environment, audio cue, and prompt. Flag blockers immediately (e.g. visual depiction or invented quotes of Prophet Muhammad ﷺ), score readiness across 6 quality dimensions, and return actionable correction instructions.',
    workflow: [
      'Run Islamic sacred depiction and quotation safeguard audit.',
      'Scan all text and prompts for modern anachronisms and mixed historical eras.',
      'Check claim coverage against evidence classifications and citations.',
      'Verify Character Bible, Environment Bible, light direction, and weather continuity.',
      'Validate JSON export schema version, metadata, and aspect-ratio consistency.',
      'Produce scored QA report (PASS / NEEDS REVIEW / BLOCKED) with fixes.',
    ],
    inputSchema: {
      production_package: 'object (scenes, claims, bibles, audio, timeline)',
    },
    outputSchema: {
      overallStatus: 'PASS | PASS WITH WARNINGS | NEEDS REVIEW | BLOCKED',
      readinessScore: 'number (0–100)',
      blockers: 'string[]',
      warnings: 'object',
      recommendedFixes: 'string[]',
    },
    triggerConditions: [
      'Stage 10 before final export and whenever user calls run_documentary_quality_check.',
    ],
    dependencies: ['historical-research-verification', 'storyboard-and-shot-planner'],
    qualityChecklist: [
      'Zero unresolved Islamic safeguard blockers.',
      'Every scene checked for historical evidence refs and continuity notes.',
      'No fabricated media asset completion claims anywhere in export.',
    ],
    exampleUsage: {
      inputSummary: 'Complete 6-scene documentary package on Umayyad Damascus.',
      expectedOutputSummary: 'Score 92/100, PASS WITH WARNINGS: 1 speculative roof detail flagged for Artistic Reconstruction tag.',
    },
    tags: ['qa', 'quality', 'safeguard', 'audit'],
    routingKeywords: ['qa', 'quality', 'check', 'audit', 'review', 'অডিট', 'মান', 'যাচাই'],
  },
];

export const DOCUMENTARY_SKILL_GROUPS: DocumentarySkillGroup[] = [
  'Script Intelligence',
  'Historical Reconstruction',
  'Character Animation',
  'Cinematic Production',
  'Audio and Post Production',
  'Production Management',
];

export function findDocumentarySkill(id: string): DocumentarySkillDefinition | undefined {
  const norm = id.trim().toLowerCase();
  return DOCUMENTARY_SKILLS.find((s) => s.id.toLowerCase() === norm);
}

/**
 * Validates that the 18-skill dependency graph has zero missing references or cycles.
 */
export function validateDocumentarySkillGraph(): {
  valid: boolean;
  errors: string[];
  orderedIds: string[];
} {
  const errors: string[] = [];
  const ids = new Set(DOCUMENTARY_SKILLS.map((s) => s.id));
  const inDegree = new Map<string, number>();
  const adj = new Map<string, string[]>();

  for (const s of DOCUMENTARY_SKILLS) {
    inDegree.set(s.id, 0);
    adj.set(s.id, []);
  }

  for (const s of DOCUMENTARY_SKILLS) {
    for (const dep of s.dependencies) {
      if (dep === s.id) {
        errors.push(`Self-dependency on skill "${s.id}".`);
        continue;
      }
      if (!ids.has(dep)) {
        errors.push(`Skill "${s.id}" depends on unknown skill "${dep}".`);
        continue;
      }
      adj.get(dep)!.push(s.id);
      inDegree.set(s.id, (inDegree.get(s.id) ?? 0) + 1);
    }
  }

  const queue = Array.from(ids).filter((id) => (inDegree.get(id) ?? 0) === 0);
  const orderedIds: string[] = [];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    orderedIds.push(cur);
    for (const next of adj.get(cur) ?? []) {
      const deg = (inDegree.get(next) ?? 0) - 1;
      inDegree.set(next, deg);
      if (deg === 0) queue.push(next);
    }
  }

  if (orderedIds.length !== ids.size) {
    const cyclic = Array.from(ids).filter((id) => !orderedIds.includes(id));
    errors.push(`Circular dependency detected among skills: ${cyclic.join(', ')}.`);
  }

  return { valid: errors.length === 0, errors, orderedIds };
}

/**
 * Renders any DocumentarySkillDefinition into an exportable SKILL.md document
 * with valid YAML frontmatter.
 */
export function renderDocumentarySkillMarkdown(skill: DocumentarySkillDefinition): string {
  const lines: string[] = [
    '---',
    `name: ${skill.id}`,
    `title: "${skill.name}"`,
    `description: "${skill.description.replace(/"/g, '\\"')}"`,
    `version: ${skill.version}`,
    `category: "${skill.group}"`,
    `tags: [${skill.tags.map((t) => `"${t}"`).join(', ')}]`,
    `dependencies: [${skill.dependencies.map((d) => `"${d}"`).join(', ')}]`,
    '---',
    '',
    `# ${skill.name}`,
    '',
    '## Purpose & Instructions',
    skill.instructions,
    '',
    '## Workflow',
    ...skill.workflow.map((step, i) => `${i + 1}. ${step}`),
    '',
    '## Trigger Conditions',
    ...skill.triggerConditions.map((t) => `- ${t}`),
    '',
    '## Dependencies',
    ...(skill.dependencies.length > 0 ? skill.dependencies.map((d) => `- \`${d}\``) : ['- None (root skill)']),
    '',
    '## Input Schema',
    ...Object.entries(skill.inputSchema).map(([k, v]) => `- \`${k}\`: ${v}`),
    '',
    '## Output Schema',
    ...Object.entries(skill.outputSchema).map(([k, v]) => `- \`${k}\`: ${v}`),
    '',
    '## Quality Checklist',
    ...skill.qualityChecklist.map((c) => `- [ ] ${c}`),
    '',
    '## Example Usage',
    `- **Input:** ${skill.exampleUsage.inputSummary}`,
    `- **Expected Output:** ${skill.exampleUsage.expectedOutputSummary}`,
    '',
    '## Historical & Islamic Integrity Notice',
    '- Never visually depict Prophet Muhammad ﷺ and never invent hadith, quotations, or consensus claims.',
    '- Explicitly separate Verified Fact, Scholarly Interpretation, Disputed Report, and Artistic Reconstruction.',
    '- Pre-production planning specification only; does not render video, audio, or image assets.',
    '',
  ];
  return lines.join('\n');
}
