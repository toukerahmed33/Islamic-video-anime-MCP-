/**
 * Deep Instructional Playbooks for all 19 HIWS Documentary Animation Skills.
 *
 * Pure, runtime-agnostic module (zero `node:*` imports) compatible with
 * Cloudflare Workers, Express, and stdio MCP transports.
 */

export interface DocumentarySkillPlaybook {
  executionPromptTemplate: string;
  defaultParameters: Record<string, string | number>;
  antiPatterns: string[];
  failureRecovery: string;
  workedExampleBn: string;
}

export const DOCUMENTARY_SKILL_PLAYBOOKS: Record<string, DocumentarySkillPlaybook> = {
  'script-intelligence': {
    executionPromptTemplate:
      'Analyze the full script BEFORE writing any scene. Output: (1) Primary language & WPM runtime, (2) Single locked historical period + region, (3) Emotional arc keywords, (4) Audience & purpose, (5) Explicit mode: 2.5D parallax OR true 3D OR hybrid, (6) Islamic safeguard check, and (7) Ordered downstream skills.',
    defaultParameters: { documentaryWpm: 120, shortsWpm: 135, maxChars: 25000, modes: '2.5d-parallax | realistic-3d | hybrid' },
    antiPatterns: ['Generating scenes before parsing the full script.', 'Mixing centuries (e.g. Ottoman + early Hijaz) silently.', 'Calling 2.5D parallax "true 3D animation".'],
    failureRecovery: 'If period or region is missing, mark "Period Unconfirmed — pause visual lock" and list 2 clarifying options.',
    workedExampleBn: 'স্ক্রিপ্ট: "আব্বাসীয় যুগে বাগদাদের খালপাড়ে পণ্ডিতরা পাণ্ডুলিপি সংরক্ষণ করছেন।" → আউটপুট: ভাষা বাংলা, যুগ আব্বাসীয় ৯ম শতক, মোড 2.5D প্যারালাক্স, টোন গম্ভীর ও শিক্ষামূলক।',
  },
  'documentary-story-architect': {
    executionPromptTemplate:
      'Build an organic multi-act documentary outline (Hook -> Context -> Inquiry -> Turning Point -> Evidence Reveal -> Reflection). Assign duration percentages weighted by script density—never divide acts into identical equal blocks.',
    defaultParameters: { hookPct: '8–12%', climaxPct: '15–20%', minActs: 3, maxActs: 6 },
    antiPatterns: ['Forcing every act or scene to identical 15s length.', 'Putting thesis reveal before establishing stakes.', 'Omitting breathing room after dense facts.'],
    failureRecovery: 'For scripts under 45 seconds, compress into 3 tight beats (Hook 15%, Conflict/Reveal 65%, Takeaway 20%).',
    workedExampleBn: '৮ মিনিটের বাইতুল হিকমা ডকুমেন্টারি: হুক ০:৪৫, প্রেক্ষাপট ২:০০, অনুবাদ আন্দোলন ২:১৫, বিতর্কিত তথ্য ও টার্নিং পয়েন্ট ১:৪৫, উপসংহার ১:১৫।',
  },
  'emotional-journey-design': {
    executionPromptTemplate:
      'Score each beat on emotional intensity (1–10), dominant dignified mood (wonder, inquiry, solemnity, resolve), paired lighting/lens cue, and mandatory quiet breathing/silence intervals.',
    defaultParameters: { intensityScale: '1-10', maxMelodrama: 'low (dignified documentary)', silenceDropSec: '0.5–1.5s' },
    antiPatterns: ['Loud manipulative suspense hits over sacred passages.', 'Continuous high intensity (8–10) causing viewer fatigue.'],
    failureRecovery: 'If the script feels flat, alternate intimate close-up reflection beats (intensity 4) with expansive historical reveals (intensity 7).',
    workedExampleBn: 'বাগদাদ ১২৫৮ পতন: জ্ঞানচর্চার উজ্জ্বলতা (৫/১০) → আসন্ন শঙ্কা (৮/১০) → নীরব লাইব্রেরি শূন্যতা ও ০.৮ সে. পজ (৩/১০)।',
  },
  'historical-research-verification': {
    executionPromptTemplate:
      'Extract every atomic date, ruler, event, architecture note, and religious quotation. Classify each strictly as: Verified Fact | Scholarly Interpretation | Disputed Report | Artistic Reconstruction. Flag missing sources and block invented hadith gradings or quotes.',
    defaultParameters: { tiers: 4, blockFabricatedQuotes: 'always', citeRequiredForHighConf: 'yes' },
    antiPatterns: ['Guessing hadith numbers or sahih/da\'if grades.', 'Claiming ijma without classical scholarly evidence.', 'Presenting adab anecdotes as verbatim prophetic hadith.'],
    failureRecovery: 'When no source is supplied, downgrade claim to "Unverified — human review required" and provide neutral hedged narration wording.',
    workedExampleBn: 'দাবি: "একজন আব্বাসীয় কাজী একটি বিখ্যাত গল্পে সত্য প্রমাণ করেন।" → শ্রেণি: আদব/ঐতিহাসিক বিবরণ (প্রাথমিক গ্রন্থ যাচাই ছাড়া সহীহ হাদীস হিসেবে বলা যাবে না)।',
  },
  'historical-world-builder': {
    executionPromptTemplate:
      'Emit a period-locked Environment Bible entry per location_id: region, century, terrain, masonry/materials, roof/arch profile, water/street layout, day/night light states, weather rules, evidence status, and anachronism negative constraints.',
    defaultParameters: { oneCenturyPerLocation: 'mandatory', materialsLocked: 'mud-brick/kiln-brick/limestone/juss/timber' },
    antiPatterns: ['Putting Mamluk ablaq masonry or Ottoman domes in 7th–9th c. scenes.', 'Leaving weather state untracked between adjacent cuts.'],
    failureRecovery: 'Where archaeological plans vanish (e.g. early Round City elevations), label height/facade details "Artistic Reconstruction" and keep silhouettes modest.',
    workedExampleBn: 'লোকেশন LOC-01: কারখ বাজার, ৯ম শতকের বাগদাদ। উপাদান: পোড়া ইট, জিস প্লাস্টার, কাঠের ছাউনি। নিষিদ্ধ: অটোমান গম্বুজ, কাঁচের জানালা, বৈদ্যুতিক আলো।',
  },
  'cultural-authenticity-design': {
    executionPromptTemplate:
      'Specify garments (fiber, dye, weave, headwear, footwear), everyday props (reed pen, rag paper/parchment, brass oil lamp, clay vessel), and spatial etiquette matched strictly to century, climate, and class.',
    defaultParameters: { naturalDyes: 'indigo, ochre, madder, saffron, undyed wool/linen', bannedFabrics: 'polyester, neon dyes, plastic' },
    antiPatterns: ['Generic Hollywood orientalist costumes.', 'Putting elite silk robes on everyday laborers or desert travelers.'],
    failureRecovery: 'If a regional garment is uncertain, default to simple matte undyed linen/wool silhouettes and flag uncertainty.',
    workedExampleBn: '১০ম শতকের আন্দালুসি ক্যালিগ্রাফার: সাদা-ধূসর লিনেন কুর্তা, খাঁটি চামড়ার জুতা, নলখাগড়ার কলম ও পিতলের তেলের প্রদীপ।',
  },
  'character-continuity-engine': {
    executionPromptTemplate:
      'Assign a unique character_id. Lock silhouette, age band, facial archetype, height ratio, wardrobe palette (hex codes), signature prop, turnaround sheet spec (front, 3/4, side, 4 expressions), and Forbidden Changes list. Block Prophet Muhammad ﷺ depictions immediately.',
    defaultParameters: { viewsPerSheet: 4, expressions: 'calm, focused, concerned, quiet smile', backdrop: 'solid neutral' },
    antiPatterns: ['Changing turban color, beard length, or prop hand across shots.', 'Creating any visual likeness of Prophet Muhammad ﷺ.'],
    failureRecovery: 'For revered figures not appropriate to show directly, use anonymous distant shadowless landscape, calligraphy, or empty courtyard symbolism.',
    workedExampleBn: 'CHAR-01 (বয়স্ক জ্যোতির্বিদ): পাতলা দীর্ঘ গড়ন, সাদা দাড়ি, গাঢ় নীল ও গেরুয়া উলের জুব্বা, হাতে পিতলের অ্যাস্ট্রোল্যাব। নিষিদ্ধ: চশমা বা পোশাকের রঙ পরিবর্তন।',
  },
  'advanced-character-animation': {
    executionPromptTemplate:
      'Break performance into Anticipation -> Primary Action -> Settle. Specify micro-expressions, eye-line, breath cadence, secondary cloth lag, and a Wardrobe-Rule I2V motion prompt (action + emotion + camera ONLY, zero clothing re-description).',
    defaultParameters: { clipLengthSec: '3–5s', breathCycleSec: 3.8, wardrobeRule: 'strictly enforced' },
    antiPatterns: ['Repeating "wearing blue robe and gold turban" inside I2V motion prompt (causes morphing).', 'Exaggerated cartoon acting in solemn documentaries.'],
    failureRecovery: 'If a multi-character gesture warps in AI video, split into two 3s shot/reverse-shot cuts bridged by SFX.',
    workedExampleBn: 'I2V মোশন প্রম্পট: "Slowly pauses writing, exhales softly, lifts gaze toward warm courtyard light, subtle sleeve lag; slow 3s dolly-in." (পোশাকের বিবরণ বাদ)।',
  },
  'crowd-and-background-animation': {
    executionPromptTemplate:
      'Design 3 depth tiers (Near passersby / Mid market or caravan flow / Far silhouettes), natural motion vectors (wind awnings, water ripples, birds, hearth smoke), and explicitly state 2.5D looping sprites vs. 3D crowd sim.',
    defaultParameters: { densityTiers: 'none | sparse | moderate | bustling', maxCompetingContrast: 'low' },
    antiPatterns: ['Uniform cloned background loops moving identically.', 'Crowd crossing directly across speaker eye-line.'],
    failureRecovery: 'Use sparse silhouetted distant travelers + wind/dust motion to keep low-budget renders calm and credible.',
    workedExampleBn: 'বাগদাদ খাল বাজার: সামনে ১–২ জন ক্রেতা (নরম ফোকাস), মাঝে ধীরগতির নৌকা, দূরে মৃদু ধোঁয়া ও বাতাসে দোলা কাপড়ের ছাউনি।',
  },
  'cinematic-scene-composition': {
    executionPromptTemplate:
      'Define single focal anchor, foreground/midground/background depth layers, leading lines, negative space, safe zones (9:16 top 12% & bottom 20% clear; 16:9 rule-of-thirds), and symbolic alternative when sacred rules apply.',
    defaultParameters: { '9:16_safeTop': '12%', '9:16_safeBottom': '20%', '16:9_thirds': '0.33 / 0.67' },
    antiPatterns: ['Placing critical faces or calligraphy behind Shorts UI buttons.', 'Two competing focal anchors fighting for attention.'],
    failureRecovery: 'If a crowded interior fails legibility, push foreground column aside and reduce background contrast with soft atmospheric haze.',
    workedExampleBn: '৯:১৬ লাইব্রেরি ফ্রেম: খিলানযুক্ত দরজা দিয়ে ফ্রেমিং, মাঝ-ওপরের অংশে পণ্ডিতের ডেস্ক, নিচের ২০% খালি রাখা বাংলা সাবটাইটেলের জন্য।',
  },
  'advanced-camera-direction': {
    executionPromptTemplate:
      'Lock shot size, angle, focal length (14–135mm), aperture/DOF, motivated move with start/end frame, 180-degree continuity axis, and explicit 2.5D parallax pan/zoom vs. true 3D dolly/crane/orbit parameters.',
    defaultParameters: { wideMm: '18–24mm', portraitMm: '50–85mm', macroMm: '100–135mm', maxScale25d: '3–6%' },
    antiPatterns: ['Spinning hyperactive drone orbits on sacred or quiet shots.', 'Confusing 2D Ken Burns zoom with true 3D parallax dolly.'],
    failureRecovery: 'When AI video drifts on complex crane orbits, substitute slow locked tripod push-in + subtle dust drift.',
    workedExampleBn: 'শট ১: ২৪মিমি ধীর হাই-অ্যাঙ্গেল এস্টাব্লিশিং (৭ সে.) → ম্যাচ-কাট → শট ২: ৮৫মিমি ক্লোজ-আপ পাণ্ডুলিপির পাতা (৪ সে.)।',
  },
  'cinematic-lighting-atmosphere': {
    executionPromptTemplate:
      'Specify physically motivated light ONLY: solar/lunar azimuth, key/fill/rim ratio, Kelvin temperature, practical sources (oil lamps, braziers, daylight bounce), volumetric haze/dust shafts, hex palette, and continuity lock across cuts.',
    defaultParameters: { oilLampK: 2400, goldenHourK: 3400, noonK: 5600, duskSkyK: 7000 },
    antiPatterns: ['Electric blue LEDs, purple neon rim lights, or glowing sci-fi orbs in pre-modern settings.', 'Flipping sun direction from left to right inside the same scene.'],
    failureRecovery: 'In night interiors with unclear layout, anchor one brass oil lamp near the manuscript at 2400K against cool 7000K courtyard skylight fill.',
    workedExampleBn: 'সন্ধ্যার পাঠাগার: জানালা দিয়ে শীতল নীলচে আলো (৭০০০K) আর টেবিলে পিতলের তেলের প্রদীপ (২৪০০K), আলোর কোণে হালকা ধূলিকণা।',
  },
  'dialogue-and-voice-direction': {
    executionPromptTemplate:
      'Separate narrator track from dramatized dialogue. Set WPM, breath pauses, emphasis words, Arabic/historical pronunciation cues, explicit "reconstruction" tag for dramatized lines, and multilingual SRT specs (EN/BN/AR).',
    defaultParameters: { docWpm: 120, shortsWpm: 135, maxSubtitleCps: 19, maxLines: 2 },
    antiPatterns: ['Mixing narrator and character lines into one indistinguishable TTS block.', 'Inventing verbatim quotes for historical figures without disclosure.'],
    failureRecovery: 'When sentences exceed comfortable reading speed, split into two concise beats with a 0.4s breath pause.',
    workedExampleBn: 'ন্যারেটর (১২০ WPM, গম্ভীর): "ইতিহাসের এই পাতায়..." [পজ ০.৫ সে.] | চরিত্র (নাট্যরূপ): "প্রতিটি লাইন মূল পাণ্ডুলিপি দেখে যাচাই করো।"',
  },
  'bengali-voice-and-pronunciation-direction': {
    executionPromptTemplate:
      'Convert raw Bengali script into natural spoken Bengali TTS/voiceover text: remove stiff bookish phrasing, insert explicit markers ([পজ ০.৫ সে.], [ধীর ও গম্ভীর], [উদ্দীপনাময়]), add Bengali phonetic pronunciation notes for Arabic/Islamic names & honorifics (সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম), and format copy-ready blocks for ElevenLabs Multilingual / Gemini TTS / CapCut TTS.',
    defaultParameters: { documentaryWpm: '110–120', shortsWpm: '125–135', pauseDandiSec: 0.5, pauseRevealSec: 0.6 },
    antiPatterns: ['Leaving raw punctuation with zero breath cues (sounds robotic in TTS).', 'Claiming an MP3 file has been generated directly by MCP.', 'Writing disrespectful or shortened sacred honorifics carelessly.'],
    failureRecovery: 'If a name lacks standard transliteration, provide syllable-by-syllable Bengali guide (e.g. আল্-খা-ওয়া-রিজ-মী) and verify before recording.',
    workedExampleBn: '"আব্বাসীয় যুগে [পজ ০.৩ সে.] আল-খাওয়ারিজমি [উচ্চারণ: আল্-খা-ওয়া-রিজ-মী] এমন এক পদ্ধতি দেখালেন [পজ ০.৬ সে.] যা আজও বিশ্ব ব্যবহার করে।" (১২৫ WPM, CapCut/ElevenLabs রেডি)।',
  },
  'immersive-soundscape-design': {
    executionPromptTemplate:
      'Build 4 audio layers per location: (1) Continuous ambient bed, (2) Synchronized tactile foley, (3) J-cut/L-cut bridges across scenes, (4) Deliberate silence drops before reveals. Protect voice headroom.',
    defaultParameters: { narrationLufs: -16, ambientDuckDb: '-28 to -22 dB', foleyDb: '-18 to -12 dB', silencePreRevealSec: '0.4–0.8s' },
    antiPatterns: ['Modern traffic rumble, airplane drone, or synth whoosh in medieval sets.', 'Hard-cutting room tone on every shot change.'],
    failureRecovery: 'When regional foley is unavailable, layer soft wind through stone arches + faint paper rustle + quiet silence.',
    workedExampleBn: 'রাতের স্ক্রিপ্টোরিয়াম: বাইরের মৃদু বাতাস (-২৮ dB), নলখাগড়ার কলমের খসখস (-১৬ dB), পাতা উল্টানো ও প্রদীপের মৃদু শব্দ।',
  },
  'cinematic-music-direction': {
    executionPromptTemplate:
      'Honor user audio_policy strictly (minimal-acoustic | vocal-only | ambient-drone | no-music). Map cue entry/exit timings, BPM, dynamic level (1–5), narration ducking, and complete drop-outs for solemn/scripture moments.',
    defaultParameters: { defaultPolicy: 'minimal-acoustic', duckUnderVoiceDb: -14, solemnDrop: '0% (silence)' },
    antiPatterns: ['Ignoring user no-music or vocal-only choice.', 'Swelling loud percussion over reflective narration.'],
    failureRecovery: 'If unsure of audience music preference, default to "ambient-drone" or "no-music" option clearly labeled for user swap.',
    workedExampleBn: 'পলিসি vocal-only/no-music: হাদিস বা কুরআনের উদ্ধৃতির সময় সম্পূর্ণ নীরবতা + শুধু মৃদু বাতাসের অ্যাম্বিয়েন্ট বেড।',
  },
  'professional-video-editing': {
    executionPromptTemplate:
      'Output a contiguous timecoded EDL (no black gaps): Video Track (variable cut durations), Narration Track, SFX/Foley Track, Music/Ambience Track, Subtitle Track, motivated transitions (cut/match-cut/J-L cut), LUT notes, and exact export preset.',
    defaultParameters: { '16:9': '1920x1080 @24fps', '9:16': '1080x1920 @30fps', '1:1': '1080x1080 @30fps', targetLufs: -14 },
    antiPatterns: ['Uniform robotic 5s cuts throughout the entire timeline.', 'Leaving unintended silent black gaps between clips.'],
    failureRecovery: 'When a generated clip has AI drift frames at the end, trim 0.5–1.0s and bridge with an L-cut + macro insert.',
    workedExampleBn: '০:০০–০:০৭ এস্টাব্লিশিং শট → ০:০৭–০:১১ ক্লোজ-আপ কলম (J-cut অডিও) → ০:১১–০:১৫ পাণ্ডুলিপি। এক্সপোর্ট: ১০৮০x১৯২০, ৩০ fps, -১৪ LUFS।',
  },
  'storyboard-and-shot-planner': {
    executionPromptTemplate:
      'Break every scene into variable shots based on narrative weight. For each shot deliver: shot_id, duration, framing/lens, camera move, image_generation_prompt (aspect-locked), video_generation_prompt (Wardrobe-Rule compliant), negative_prompt, and continuity/evidence tags.',
    defaultParameters: { shotsPerScene: '1–6 (variable)', i2vClipSec: '3–5s', negativeBlocklist: 'modern tech, neon, sacred depictions, garbled text' },
    antiPatterns: ['Giving every scene exactly 3 identical shots.', 'Omitting negative prompt or aspect ratio from image prompts.'],
    failureRecovery: 'If a script paragraph holds multiple actions, split into establishing + action + reaction insert shots automatically.',
    workedExampleBn: 'দৃশ্য ০২ (১৪ সে., ৩ শট): শট ০২A ওয়াইড (৬ সে.) + শট ০২B ম্যাক্রো সিলমোহর (৩ সে.) + শট ০২C রিঅ্যাকশন (৫ সে.)—প্রতিটিতে আলাদা ইমেজ ও I2V প্রম্পট।',
  },
  'documentary-quality-control': {
    executionPromptTemplate:
      'Audit all 6 dimensions: (1) Islamic sacred depiction & quote safety, (2) Anachronism scan, (3) Mixed-era detection, (4) Claim citation coverage, (5) Character/Environment/Lighting continuity, and (6) Schema/export honesty. Return PASS / PASS WITH WARNINGS / NEEDS REVIEW / BLOCKED with score 0–100 and exact fixes.',
    defaultParameters: { passingScore: 80, blockerOverride: 'any sacred depiction violation forces BLOCKED' },
    antiPatterns: ['Passing a package with unresolved Prophet Muhammad ﷺ depiction prompts.', 'Claiming MP4/MP3 assets are finished when only plans exist.'],
    failureRecovery: 'List every failing scene_id with a concrete one-line replacement fix so the user can patch and re-run.',
    workedExampleBn: 'অডিট ফলাফল: স্কোর ৯২/১০০ (PASS WITH WARNINGS) — SC-04 এ ছাদের একটি বিবরণে "Artistic Reconstruction" ট্যাগ যোগ করার পরামর্শ।',
  },
};
