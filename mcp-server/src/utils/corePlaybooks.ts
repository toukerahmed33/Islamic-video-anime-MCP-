/**
 * Deep Instructional Playbooks for all 10 Core HIWS Studio Skills.
 *
 * Pure, runtime-agnostic module (zero `node:*` imports) compatible with
 * Cloudflare Workers, Express, and stdio MCP transports.
 */

export interface CoreSkillPlaybook {
  executionPromptTemplate: string;
  defaultParameters: Record<string, string | number>;
  antiPatterns: string[];
  workedExampleBn: string;
}

export const CORE_SKILL_PLAYBOOKS: Record<string, CoreSkillPlaybook> = {
  'historical-period-guardrails': {
    executionPromptTemplate:
      'Audit every proposed element (masonry, arches, garments, lighting, props) strictly against ONE stated century and region. Output a markdown table: Element | Status (Attested / Interpretation / Reconstruction / Flag) | Evidence Note | Correction.',
    defaultParameters: { singleCenturyLock: 'mandatory', sacredDepiction: 'strictly blocked' },
    antiPatterns: ['Blending 7th-century Hijaz with Ottoman/Mamluk ornament.', 'Presenting speculative interiors as proven fact.'],
    workedExampleBn: 'উদাহরণ: ৭ম শতকের মদিনার দৃশ্যে মার্বেল মিনার বা অটোমান গম্বুজ থাকলে সেটি "Flag" করে সাধারণ মাটি-ইট ও খেজুর কাঠের স্থাপত্যে সংশোধন করো।',
  },
  'scene-25d-parallax-spec': {
    executionPromptTemplate:
      'Decompose the scene into 6 depth layers (Layer 0 Sky -> Layer 1 Massing -> Layer 2 Hero Architecture -> Layer 3 Midground Activity -> Layer 4 Foreground Frame -> Layer 5 Atmospheric Drift), plus exact slow drift camera speed and lighting cues.',
    defaultParameters: { layerCount: 6, driftScalePct: '3–6%', shotDurationSec: '6–12s' },
    antiPatterns: ['Presenting 2.5D flat parallax as true 3D camera rotation.', 'Fast erratic pan speeds destroying documentary calm.'],
    workedExampleBn: 'লেয়ার ৪-এ খিলানের ছায়া, লেয়ার ২-এ বাগদাদের ইটের মাদ্রাসা, লেয়ার ০-এ গোধূলির আকাশ—৬ সেকেন্ডে মাত্র ৪% ধীর পুশ-ইন।',
  },
  'abbasid-urban-research': {
    executionPromptTemplate:
      'Deliver an Abbasid (8th–10th c.) urban brief separating written chronicles (al-Tabari, al-Yaqubi, al-Khatib al-Baghdadi) from surviving archaeology: plan context, brick/juss materials, canal/barge network, and explicit evidence gaps.',
    defaultParameters: { eraRange: '8th–10th c. CE', primaryMaterials: 'sun-dried brick, kiln brick, juss plaster' },
    antiPatterns: ['Confusing 8th-c. Round City accounts with 13th-c. Mustansiriya ruins.', 'Fabricating exact street width measurements.'],
    workedExampleBn: 'কারখ বাজারের দৃশ্যে খালের নৌকা ও জিস প্লাস্টার দেখানো যাবে, তবে মূল রাউন্ড সিটির উচ্চতা "Scholarly Interpretation" হিসেবে লিখতে হবে।',
  },
  'documentary-audio-layering': {
    executionPromptTemplate:
      'Specify a 4-bed historical audio stack with target levels: (1) Dry narration (-16 LUFS), (2) Natural wind/water bed (-26 dB), (3) Social murmur & tactile foley (-20 to -14 dB), (4) Restrained acoustic/silence bed ducked 4–6 dB under speech.',
    defaultParameters: { narrationLufs: -16, duckingDb: '4–6 dB', ambientBedDb: -26 },
    antiPatterns: ['Modern engine hum or metallic synth risers under medieval footage.', 'Drowning spoken narration beneath loud music.'],
    workedExampleBn: 'মরুভূমির কাফেলা: বাতাস (-২৬ dB), উটের পদধ্বনি (-১৮ dB), ভয়েসওভার (-১৬ LUFS); সংলাপের সময় বাতাস আরও ৪ dB নিচে নামবে।',
  },
  'islamic-story-verification-gate': {
    executionPromptTemplate:
      'Run BEFORE any script or visual prompt: (1) Classify story (Hadith / Athar / Adab / Literary Adaptation), (2) Audit supplied Surah:Ayah or Hadith collection/number without guessing, (3) Separate core from Artistic Dramatization, (4) Enforce Prophet Muhammad ﷺ depiction block, (5) Lock Strict Period vs. Stylized Folklore mode.',
    defaultParameters: { humanApprovalRequired: 'on missing/disputed citation', fabricatedQuotes: 'zero tolerance' },
    antiPatterns: ['Calling a folk moral story "সহীহ হাদীস" without source.', 'Inventing missing hadith numbers or sahih grades.'],
    workedExampleBn: 'গল্পের উৎস যাচাই না থাকলে "Unverified — রিভিউ প্রয়োজন" লিখে নৈতিক শিক্ষাটি সাধারণ মানবিক উপদেশ হিসেবে উপস্থাপন করো।',
  },
  'vertical-islamic-story-script': {
    executionPromptTemplate:
      'Write a timestamped 9:16 Beat Sheet (0–10s Hook | 10–30s Flashback Setup | 30–70s Contrast/Escalation | 70–105s Visual Twist | 105–120s Callback | Final Verified Moral & CTA). Columns: Time | Beat | Narrator | Dramatized Dialogue | Visual Cue | Silence Cue.',
    defaultParameters: { durationSec: '60–150s', wpm: '130–160 (EN) / 125–135 (BN)', lineWords: '5–12 words' },
    antiPatterns: ['Slow 20-second intro before the hook question.', 'Packing long multi-sentence dialogue into one vertical caption card.'],
    workedExampleBn: '০–৩ সে. হুক: "একজন বিচারকের একটা প্রশ্নই পুরো মামলা পাল্টে দিল!" → [পজ ০.৪ সে.] → সংক্ষিপ্ত ফ্ল্যাশব্যাক ও দৃশ্যমান টুইস্ট।',
  },
  'stylized-3d-character-evolution': {
    executionPromptTemplate:
      'Produce a Character Bible card: distinct silhouette test, State A (baseline) & State B (evolved) wardrobe hex palette, over-the-shoulder framing option to prevent lip-sync drift, 1 solid-neutral-backdrop Master Anchor prompt (9:16), and Forbidden Changes list.',
    defaultParameters: { aspectRatio: '9:16', backdrop: 'solid neutral matte', wardrobeContrast: 'high' },
    antiPatterns: ['Busy patterned robes that flicker in mobile I2V.', 'Creating visual profiles of Prophet Muhammad ﷺ.'],
    workedExampleBn: 'দুই বন্ধু চরিত্র: একজন লম্বা ও নীল চাদর (State A), অন্যজন খাটো ও খয়েরি জুব্বা—ছায়াতেও দুজনকে আলাদা চেনা যায়।',
  },
  'visual-metaphor-and-transitions': {
    executionPromptTemplate:
      'Create a 3-part visual storytelling pack: (1) Time-of-Day Color Script (daylight present / soft pastel flashback / golden hour waiting / cool night + oil lamp), (2) 1–2 Diegetic Story Props (seal, ledger, pouch, map), (3) Transition Map (From -> Wipe/Match-Cut -> To -> SFX) feasible inside CapCut Android.',
    defaultParameters: { colorStates: 4, capcutFriendly: 'mask/wipe/match-cut' },
    antiPatterns: ['Flashing strobe transitions.', 'Using identical color palette for present day and flashback.'],
    workedExampleBn: 'দরজা বন্ধ করার শটে ম্যাচ-কাট করে পরবর্তী কক্ষে প্রবেশ + থলিতে সিলমোহরের শব্দে ফ্ল্যাশব্যাকে সোনালি থেকে নরম পেস্টাল রঙ।',
  },
  'shorts-camera-and-kinetic-captions': {
    executionPromptTemplate:
      'Return a Shot-by-Shot Pacing & Caption Table enforcing 9:16 safe zones (top 12%, bottom 20% clear), 1.5–3.0s cut rhythm, macro prop inserts every 3–5 shots, 0.3–0.5s silence before punchlines, bold word-by-word speaker color accents, and -16 LUFS narration.',
    defaultParameters: { avgShotSec: '1.5–3.0s', safeTopPct: 12, safeBottomPct: 20, silenceBeatSec: '0.3–0.5s' },
    antiPatterns: ['Static shots dragging past 4s with no reason.', 'Captions overlapping eyes, hands, or Arabic calligraphy.'],
    workedExampleBn: 'সাদা-হলুদ হাইলাইট শব্দ-বাই-শব্দ ক্যাপশন, মুখ থাকবে ফ্রেমের ওপরের মধ্যভাগে, নিচের ২০% পুরো ফাঁকা।',
  },
  'storyboard-to-production-prompts': {
    executionPromptTemplate:
      'Emit copy-ready Per-Shot Production Cards: Shot # | Duration | Master Anchor/Frame Image Prompt (9:16) | 3–5s I2V Motion Prompt (ACTION + CAMERA ONLY — Wardrobe Rule) | Negative Guardrails | Voice/SFX Cue | CapCut Android Assembly Note (1080x1920, 30fps).',
    defaultParameters: { i2vClipSec: '3–5s', exportRes: '1080x1920', fps: 30, renderStatus: 'planning-only' },
    antiPatterns: ['Re-describing shirt colors inside I2V prompts (causes outfit morphing).', 'Forgetting negative prompts against modern objects & sacred depictions.'],
    workedExampleBn: 'ইমেজ প্রম্পটে সম্পূর্ণ পোশাক ও আলো লক থাকবে; কিন্তু Kling/Dreamina I2V প্রম্পটে শুধু লিখবে: "Turns head slowly, soft smile, gentle push-in."',
  },
};
