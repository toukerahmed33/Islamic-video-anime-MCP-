/**
 * Script-to-Scene Intelligence & Historical Claim Extraction Engine.
 *
 * Pure deterministic, zero `node:*` imports (Cloudflare Workers compatible).
 * Understands English and Bengali documentary scripts before any scene generation.
 */
import {
  resolveLanguagePolicy,
  type LanguagePolicyResult,
} from './languagePolicy';
import { checkIslamicAndHistoricalSafeguards, sanitizeText } from './safeguards';

export type ProductionMode = '2.5d-parallax' | 'realistic-3d' | 'hybrid';
export type AspectRatio = '16:9' | '9:16' | '1:1';
export type ClaimClassification =
  | 'Verified Fact'
  | 'Scholarly Interpretation'
  | 'Disputed Report'
  | 'Artistic Reconstruction';

export interface ScriptAnalysisResult {
  language: 'en' | 'bn' | 'mixed';
  primaryLanguageCode: string;
  primaryLanguageName: string;
  detectedLanguages: string[];
  outputLanguages: string[];
  outputLanguagePolicy: LanguagePolicyResult;
  wordCount: number;
  estimatedReadingDurationSec: number;
  subjectSummary: string;
  detectedPeriod: string;
  detectedRegion: string;
  emotionalContext: string[];
  audienceProfile: string;
  narrativePurpose: string;
  recommendedProductionMode: ProductionMode;
  productionModeRationale: string;
  aspectRatioRecommendation: AspectRatio;
  detectedCharacters: string[];
  detectedLocations: string[];
  safeguardCheck: ReturnType<typeof checkIslamicAndHistoricalSafeguards>;
  verificationWarnings: string[];
  recommendedSkills: string[];
}

export interface StoryAct {
  actNumber: number;
  actId: string;
  title: string;
  narrativePurpose: string;
  durationSec: number;
  keyEvents: string[];
  emotionalTarget: string;
  intensityScore: number;
  transitionOut: string;
  scriptExcerpt: string;
}

export interface StoryStructureResult {
  framework: 'classic-3-act' | 'investigative' | 'chronological' | 'thematic';
  totalEstimatedDurationSec: number;
  actCount: number;
  acts: StoryAct[];
  keyTurningPoints: string[];
  pacingCurve: Array<{ actNumber: number; label: string; intensity: number; durationSharePct: number }>;
  emotionalJourneySummary: string;
  silenceIntervals: string[];
}

export interface ExtractedHistoricalClaim {
  claimId: string;
  statement: string;
  category: 'date-event' | 'religious-source' | 'architecture-material' | 'biography-quote' | 'cultural-claim';
  classification: ClaimClassification;
  confidence: 'High (requires source check)' | 'Medium' | 'Low / Unverified';
  evidenceRequirement: string;
  sourceMarkerPresent: boolean;
  needsScholarlyReview: boolean;
  warnings: string[];
}

export interface HistoricalClaimsResult {
  totalClaims: number;
  summaryCounts: Record<ClaimClassification, number>;
  claims: ExtractedHistoricalClaim[];
  scholarlyReviewRequired: boolean;
  safeguardCheck: ReturnType<typeof checkIslamicAndHistoricalSafeguards>;
  globalIntegrityReminders: string[];
}

export const ELEVEN_STAGE_PIPELINE = [
  { stage: 1, key: 'parse_script', title: 'Parse the script', primarySkill: 'script-intelligence', approvalGate: 'none' },
  { stage: 2, key: 'narrative_structure', title: 'Identify narrative structure and key events', primarySkill: 'documentary-story-architect', approvalGate: 'none' },
  { stage: 3, key: 'historical_claims', title: 'Identify historical claims and evidence requirements', primarySkill: 'historical-research-verification', approvalGate: 'disputed_claims' },
  { stage: 4, key: 'characters_environments', title: 'Identify characters, locations and environments', primarySkill: 'historical-world-builder', approvalGate: 'uncertain_visual' },
  { stage: 5, key: 'visual_strategy', title: 'Build a visual storytelling strategy', primarySkill: 'cinematic-scene-composition', approvalGate: 'none' },
  { stage: 6, key: 'scenes_and_shots', title: 'Divide the script into scenes and shots', primarySkill: 'storyboard-and-shot-planner', approvalGate: 'fictionalized_dialogue' },
  { stage: 7, key: 'camera_lighting_animation', title: 'Generate camera, lighting and animation instructions', primarySkill: 'advanced-camera-direction', approvalGate: 'none' },
  { stage: 8, key: 'narration_dialogue_sound', title: 'Generate narration, dialogue and sound plans', primarySkill: 'dialogue-and-voice-direction', approvalGate: 'none' },
  { stage: 9, key: 'image_video_prompts', title: 'Generate image and video generation prompts', primarySkill: 'storyboard-and-shot-planner', approvalGate: 'uncertain_visual' },
  { stage: 10, key: 'quality_checks', title: 'Run continuity and historical quality checks', primarySkill: 'documentary-quality-control', approvalGate: 'disputed_claims' },
  { stage: 11, key: 'final_export', title: 'Generate the final production package', primarySkill: 'professional-video-editing', approvalGate: 'final_export' },
] as const;

export function detectLanguage(text: string): 'en' | 'bn' | 'mixed' {
  return resolveLanguagePolicy(text).scriptLanguageCompat;
}

export function splitParagraphs(text: string): string[] {
  const raw = text
    .split(/\n{2,}|(?=^#{1,3}\s+)/m)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
  if (raw.length > 0) return raw;
  return text
    .split(/(?<=[.!?।])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

export function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

export function inferPeriodAndRegion(text: string): { period: string; region: string; warnings: string[] } {
  const lower = text.toLowerCase();
  const matches: Array<{ re: RegExp; period: string; region: string }> = [
    { re: /\b(hijaz|makkah|mecca|madinah|medina|early islam|7th century)\b|মক্কা|মদিনা|হিজাজ/i, period: 'Early Islamic Hijaz (7th century CE)', region: 'Western Arabia (Hijaz)' },
    { re: /\b(umayyad|damascus|levant)\b|উমাইয়া|দামেস্ক/i, period: 'Umayyad Period (661–750 CE)', region: 'Levant / Syria (Damascus)' },
    { re: /\b(abbasid|baghdad|bayt al-hikma|house of wisdom|karkh)\b|আব্বাসীয়|বাগদাদ|বাইতুল হিকমা/i, period: 'Abbasid Caliphate (8th–10th century CE)', region: 'Mesopotamia / Iraq (Baghdad)' },
    { re: /\b(andalus|cordoba|granada|alhambra)\b|স্পেন|আন্দালুস|কর্ডোবা|গ্রানাডা/i, period: 'Al-Andalus (8th–15th century CE — verify exact century)', region: 'Iberian Peninsula' },
    { re: /\b(fatimid|cairo|al-azhar)\b|ফাতেমীয়|কায়রো/i, period: 'Fatimid / Medieval Cairo (10th–12th century CE)', region: 'Egypt (Cairo)' },
    { re: /\b(mamluk)\b|মামলুক/i, period: 'Mamluk Sultanate (1250–1517 CE)', region: 'Egypt & Levant' },
    { re: /\b(ottoman|istanbul|constantinople|sinan)\b|উসমানীয়|অটোমান|ইস্তাম্বুল/i, period: 'Ottoman Era (14th–19th century CE — verify exact century)', region: 'Anatolia / Eastern Mediterranean' },
    { re: /\b(seljuk|persia|isfahan|samarkand|bukhara|timurid)\b|খোরাসান|ইস্পাহান|সমরকন্দ/i, period: 'Eastern Islamicate / Persianate Era (10th–15th century CE)', region: 'Persia & Central Asia' },
    { re: /\b(mughal|delhi|agra|lahore|bengal)\b|মুঘল|দিল্লি|বাংলা/i, period: 'Mughal South Asia (16th–19th century CE)', region: 'South Asia' },
  ];

  const found = matches.filter((m) => m.re.test(lower));
  const warnings: string[] = [];

  if (found.length === 0) {
    return {
      period: 'Unspecified historical period (confirm single century before locking visuals)',
      region: 'Unspecified region',
      warnings: ['No explicit historical era detected. Lock a single century and region before generating architectural or costume prompts.'],
    };
  }
  if (found.length > 1) {
    warnings.push(
      `Multiple historical eras/regions detected (${found.map((f) => f.period).join('; ')}). Separate scenes strictly by period to prevent architectural anachronisms.`
    );
  }
  return { period: found[0].period, region: found[0].region, warnings };
}

export function extractNamedEntities(text: string): { characters: string[]; locations: string[] } {
  const speakerMatches = Array.from(text.matchAll(/^([A-Z][A-Za-z' ]{2,28}):/gm)).map((m) => m[1].trim());
  const rolePatterns = /\b(scholar|qadi|judge|caliph|merchant|traveler|apprentice|librarian|astronomer|artisan|architect|imam|student|historian|narrator)\b|বিচারক|পণ্ডিত|বণিক|ছাত্র|কারিগর|স্থপতি|মুসাফির/gi;
  const roleHits = Array.from(text.matchAll(rolePatterns)).map((m) => m[0].trim());

  const locationPatterns = /\b(Baghdad|Cordoba|Damascus|Cairo|Granada|Jerusalem|Al-Quds|Mecca|Makkah|Medina|Madinah|Istanbul|Samarkand|Bukhara|Isfahan|Basra|Kufa|marketplace|bazaar|library|courtyard|mosque|madrasa|observatory|caravan|desert|river|canal|palace)\b|বাগদাদ|কর্ডোবা|দামেস্ক|কায়রো|বসরা|মসজিদ|মাদ্রাসা|বাজার|গ্রন্থাগার|মরুভূমি|নদী/gi;
  const locHits = Array.from(text.matchAll(locationPatterns)).map((m) => m[0].trim());

  const dedupe = (items: string[]) => Array.from(new Set(items.map((x) => x.replace(/\s+/g, ' ')))).slice(0, 12);

  return {
    characters: dedupe([...speakerMatches, ...roleHits]),
    locations: dedupe(locHits),
  };
}

export function detectEmotionalContext(text: string): string[] {
  const lower = text.toLowerCase();
  const emotions: string[] = [];
  if (/\b(wonder|awe|discover|light|golden|library|wisdom|star)\b|বিস্ময়|আলো|জ্ঞান/i.test(lower)) emotions.push('Wonder & Curiosity');
  if (/\b(loss|fall|destroy|grief|silence|shadow|ashes)\b|মৃত্যু|পতন|দুঃখ|নীরবতা/i.test(lower)) emotions.push('Solemnity & Elegy');
  if (/\b(truth|justice|honest|judge|courage|trust)\b|সত্য|ন্যায়|সততা|বিচার/i.test(lower)) emotions.push('Moral Conviction');
  if (/\b(conflict|siege|danger|mystery|secret|thief|betray)\b|সংঘাত|রহস্য|বিপদ|চোর/i.test(lower)) emotions.push('Suspense & Tension');
  if (/\b(legacy|hope|remember|peace|endure)\b|উত্তরাধিকার|আশা|শান্তি/i.test(lower)) emotions.push('Reflective Resolution');
  if (emotions.length === 0) emotions.push('Dignified Historical Inquiry');
  return emotions;
}

export function analyzeDocumentaryScript(input: {
  script: string;
  targetAudience?: string;
  preferredStyle?: 'auto' | ProductionMode;
  aspectRatio?: AspectRatio;
}): ScriptAnalysisResult {
  const clean = sanitizeText(input.script, 25_000);
  const outputLanguagePolicy = resolveLanguagePolicy(clean);
  const language = outputLanguagePolicy.scriptLanguageCompat;
  const wordCount = countWords(clean);
  // Documentary narration averages vary by language (e.g. EN ~130 WPM, BN ~115 WPM, AR ~110 WPM)
  const wpm = outputLanguagePolicy.targetWpm;
  const estimatedReadingDurationSec = Math.max(15, Math.round((wordCount / wpm) * 60));

  const { period, region, warnings: periodWarnings } = inferPeriodAndRegion(clean);
  const { characters, locations } = extractNamedEntities(clean);
  const emotionalContext = detectEmotionalContext(clean);
  const safeguardCheck = checkIslamicAndHistoricalSafeguards(clean);

  const lower = clean.toLowerCase();
  const wants3D = /\b(3d|orbit|crane|blender|unreal|volumetric|crowd simulation|realistic 3d)\b|থ্রিডি|৩ডি/i.test(lower);
  const wants25D = /\b(2\.5d|parallax|archival|manuscript|map|illustrated)\b|প্যারালাক্স/i.test(lower);

  let recommendedProductionMode: ProductionMode = 'hybrid';
  let productionModeRationale =
    'Hybrid balances 2.5D parallax (maps, manuscripts, contemplative establishing plates) with realistic 3D sequences (architectural flythroughs and dynamic lighting).';

  if (input.preferredStyle && input.preferredStyle !== 'auto') {
    recommendedProductionMode = input.preferredStyle;
    productionModeRationale = `User explicitly requested "${input.preferredStyle}" mode.`;
  } else if (wants3D && !wants25D) {
    recommendedProductionMode = 'realistic-3d';
    productionModeRationale =
      'Script signals spatial 3D camera moves, volumetric lighting, or crowd simulation — requires true 3D production rather than simulated 2.5D layers.';
  } else if (wants25D && !wants3D) {
    recommendedProductionMode = '2.5d-parallax';
    productionModeRationale =
      'Script emphasizes archival/editorial documentary storytelling suited for layered 2.5D parallax (explicitly distinct from true 3D geometry).';
  }

  const aspectRatioRecommendation: AspectRatio =
    input.aspectRatio ??
    (estimatedReadingDurationSec <= 150 || /\b(short|reel|vertical|9:16|শর্টস|রিল)\b/i.test(lower) ? '9:16' : '16:9');

  const narrativePurpose = /\b(why|how|mystery|investigate|evidence|কেন|কীভাবে|রহস্য)\b/i.test(lower)
    ? 'Investigative historical storytelling (evidence-driven reveal)'
    : /\b(lesson|moral|wisdom|ethics|শিক্ষা|নৈতিকতা|হিকমত)\b/i.test(lower)
      ? 'Reflective ethical-historical storytelling'
      : 'Educational documentary exposition';

  const firstSentence = splitParagraphs(clean)[0]?.slice(0, 220) ?? clean.slice(0, 220);

  return {
    language,
    primaryLanguageCode: outputLanguagePolicy.primaryLanguage,
    primaryLanguageName: outputLanguagePolicy.primaryLanguageName,
    detectedLanguages: outputLanguagePolicy.detectedLanguages,
    outputLanguages: outputLanguagePolicy.outputLanguages,
    outputLanguagePolicy,
    wordCount,
    estimatedReadingDurationSec,
    subjectSummary: firstSentence,
    detectedPeriod: period,
    detectedRegion: region,
    emotionalContext,
    audienceProfile:
      sanitizeText(input.targetAudience ?? '', 200) ||
      (aspectRatioRecommendation === '9:16'
        ? 'Mobile-first Islamic history & storytelling viewers'
        : 'Long-form documentary viewers seeking source-honest history'),
    narrativePurpose,
    recommendedProductionMode,
    productionModeRationale,
    aspectRatioRecommendation,
    detectedCharacters: characters.length > 0 ? characters : ['Anonymous narrator / period archetype'],
    detectedLocations: locations.length > 0 ? locations : ['Primary period setting (confirm location)'],
    safeguardCheck,
    verificationWarnings: [...periodWarnings, ...safeguardCheck.warnings],
    recommendedSkills: [
      'script-intelligence',
      'documentary-story-architect',
      'emotional-journey-design',
      'historical-research-verification',
      'historical-world-builder',
      'cultural-authenticity-design',
      'character-continuity-engine',
      'cinematic-scene-composition',
      'advanced-camera-direction',
      'cinematic-lighting-atmosphere',
      'storyboard-and-shot-planner',
      'dialogue-and-voice-direction',
      'immersive-soundscape-design',
      'cinematic-music-direction',
      'professional-video-editing',
      'documentary-quality-control',
    ],
  };
}

export function buildStoryStructure(input: {
  script: string;
  targetDurationSec?: number;
  narrativeFramework?: 'classic-3-act' | 'investigative' | 'chronological' | 'thematic';
}): StoryStructureResult {
  const clean = sanitizeText(input.script, 25_000);
  const analysis = analyzeDocumentaryScript({ script: clean });
  const totalSec = input.targetDurationSec ?? analysis.estimatedReadingDurationSec;
  const framework = input.narrativeFramework ?? (analysis.narrativePurpose.startsWith('Investigative') ? 'investigative' : 'classic-3-act');

  const paragraphs = splitParagraphs(clean);
  const actTemplates: Record<typeof framework, Array<{ title: string; purpose: string; weight: number; mood: string; intensity: number; transition: string }>> = {
    'classic-3-act': [
      { title: 'Act I — Opening Hook & Context', purpose: 'Establish historical setting, stakes, and central question.', weight: 0.25, mood: 'Intrigue & Grounding', intensity: 5, transition: 'Motivated L-cut into archival reveal' },
      { title: 'Act II — Investigation & Turning Point', purpose: 'Develop key events, human tension, and historical evidence.', weight: 0.5, mood: 'Escalating Tension & Discovery', intensity: 8, transition: 'Match-cut to quiet symbolic frame' },
      { title: 'Act III — Resolution & Legacy', purpose: 'Synthesize verified takeaways and contemplative reflection.', weight: 0.25, mood: 'Reflective Solemnity', intensity: 4, transition: 'Slow fade to silence & end card' },
    ],
    investigative: [
      { title: 'Movement 1 — The Central Question', purpose: 'Open with the puzzle or intriguing historical artifact.', weight: 0.16, mood: 'Mystery & Focus', intensity: 6, transition: 'Hard cut on narration thesis' },
      { title: 'Movement 2 — Era & Primary Context', purpose: 'Anchor century, geography, and social environment.', weight: 0.26, mood: 'Expansive Wonder', intensity: 5, transition: 'Slow parallax drift across map/city' },
      { title: 'Movement 3 — Evidence & Turning Point', purpose: 'Weigh chronicles, disputed details, and core revelation.', weight: 0.36, mood: 'Analytical Tension → Climax', intensity: 9, transition: '0.5s silence drop before key quote' },
      { title: 'Movement 4 — Legacy & Takeaway', purpose: 'Frame what endures without overstating speculative claims.', weight: 0.22, mood: 'Quiet Reverence', intensity: 4, transition: 'Gentle dissolve to ambient air' },
    ],
    chronological: [
      { title: 'Phase 1 — Origins & Setting', purpose: 'Establish starting date and preconditions.', weight: 0.28, mood: 'Grounded Anticipation', intensity: 4, transition: 'Time-card dissolve' },
      { title: 'Phase 2 — Peak & Defining Event', purpose: 'Follow sequence of major historical milestones.', weight: 0.44, mood: 'Momentum & Scale', intensity: 8, transition: 'Atmospheric dusk-to-dawn wipe' },
      { title: 'Phase 3 — Aftermath & Memory', purpose: 'Trace lasting impact and surviving physical evidence.', weight: 0.28, mood: 'Elegiac Perspective', intensity: 4, transition: 'Fade out on modern/archival echo' },
    ],
    thematic: [
      { title: 'Theme 1 — The Premise & Human Lens', purpose: 'Introduce the core idea through one vivid concrete image.', weight: 0.22, mood: 'Intimate Curiosity', intensity: 5, transition: 'Visual match cut' },
      { title: 'Theme 2 — Institutions & Craft', purpose: 'Show how architecture, culture, and daily practice embody the theme.', weight: 0.3, mood: 'Tactile Appreciation', intensity: 6, transition: 'J-cut ambient market/scriptorium bed' },
      { title: 'Theme 3 — Challenge & Verification', purpose: 'Address historical tensions, debates, or misconceptions.', weight: 0.28, mood: 'Intellectual Tension', intensity: 8, transition: 'Hold frame + brief silence' },
      { title: 'Theme 4 — Enduring Meaning', purpose: 'Connect verified history back to universal human insight.', weight: 0.2, mood: 'Peaceful Resolution', intensity: 4, transition: 'Hold establishing plate & fade' },
    ],
  };

  const tpl = actTemplates[framework];
  const n = tpl.length;

  // Partition paragraphs organically across acts
  const acts: StoryAct[] = tpl.map((t, i) => {
    const startIdx = Math.floor((i * paragraphs.length) / n);
    const endIdx = i === n - 1 ? paragraphs.length : Math.floor(((i + 1) * paragraphs.length) / n);
    const slice = paragraphs.slice(startIdx, Math.max(startIdx + 1, endIdx));
    const chunkText = slice.join('\n\n') || clean.slice(0, 240);
    const keyEvents = chunkText
      .split(/(?<=[.!?।])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 12)
      .slice(0, 3)
      .map((s) => s.slice(0, 140));

    // Organic duration driven by both template weight and actual text density
    const weightShare = paragraphs.length >= n ? (slice.join(' ').length / Math.max(1, clean.length)) * 0.4 + t.weight * 0.6 : t.weight;
    const durationSec = Math.max(6, Math.round(totalSec * weightShare));

    return {
      actNumber: i + 1,
      actId: `ACT-${String(i + 1).padStart(2, '0')}`,
      title: t.title,
      narrativePurpose: t.purpose,
      durationSec,
      keyEvents: keyEvents.length > 0 ? keyEvents : [chunkText.slice(0, 140)],
      emotionalTarget: t.mood,
      intensityScore: t.intensity,
      transitionOut: t.transition,
      scriptExcerpt: chunkText.slice(0, 360),
    };
  });

  const sumDur = acts.reduce((acc, a) => acc + a.durationSec, 0);
  const diff = totalSec - sumDur;
  if (diff !== 0 && acts.length > 0) {
    acts[acts.length - 1].durationSec = Math.max(5, acts[acts.length - 1].durationSec + diff);
  }

  return {
    framework,
    totalEstimatedDurationSec: acts.reduce((acc, a) => acc + a.durationSec, 0),
    actCount: acts.length,
    acts,
    keyTurningPoints: acts.slice(1).map((a) => `${a.actId}: ${a.keyEvents[0] ?? a.title}`),
    pacingCurve: acts.map((a) => ({
      actNumber: a.actNumber,
      label: a.title,
      intensity: a.intensityScore,
      durationSharePct: Math.round((a.durationSec / Math.max(1, totalSec)) * 100),
    })),
    emotionalJourneySummary: `Progresses from "${acts[0]?.emotionalTarget}" through peak "${acts.reduce((p, c) => (c.intensityScore > p.intensityScore ? c : p)).emotionalTarget}" into "${acts[acts.length - 1]?.emotionalTarget}".`,
    silenceIntervals: [
      '0.4s breath pause immediately after opening hook question.',
      '0.5s silence drop before the documentary turning point or primary quote.',
      '1.2s ambient hold before final title/credits card.',
    ],
  };
}

export function extractHistoricalClaims(input: {
  script: string;
  suppliedSources?: string[];
}): HistoricalClaimsResult {
  const clean = sanitizeText(input.script, 25_000);
  const safeguardCheck = checkIslamicAndHistoricalSafeguards(clean);
  const sentences = clean
    .split(/(?<=[.!?।])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 16);

  const claims: ExtractedHistoricalClaim[] = [];
  const sourcePool = (input.suppliedSources ?? []).join(' ').toLowerCase();

  for (const s of sentences) {
    const lower = s.toLowerCase();
    const hasYear = /\b(\d{3,4}\s*(?:ce|bce|ah|hijri)?|century|শতাব্দী|হিজরি|খ্রিস্টাব্দ)\b/i.test(s);
    const hasReligious = /\b(hadith|quran|qur'an|surah|ayah|sahih|sunnah|ijma|prophet|rasul|companion|sahaba|হাদীস|কুরআন|সূরা|আয়াত|সাহাবী|নবী)\b/i.test(lower);
    const hasArch = /\b(built|founded|mosque|palace|library|brick|dome|arch|city|canal|মসজিদ|প্রাসাদ|গ্রন্থাগার|স্থাপত্য|নির্মিত)\b/i.test(lower);
    const hasQuote = /["“”‘’'][^"“”‘’']{6,}["“”‘’']|\b(said|replied|declared|wrote|বলেছিলেন|লিখেছেন)\b/i.test(lower);
    const hasDisputeCue = /\b(legend|allegedly|tradition says|some scholars|disputed|maybe|perhaps|কিংবদন্তি|কেউ কেউ বলেন|মতবিরোধ)\b/i.test(lower);
    const hasInterpCue = /\b(likely|suggests|symbolizes|shaped|transformed|influenced|সম্ভবত|ধারণা করা হয়)\b/i.test(lower);

    if (!hasYear && !hasReligious && !hasArch && !hasQuote && !hasDisputeCue) continue;
    if (claims.length >= 25) break;

    const category: ExtractedHistoricalClaim['category'] = hasReligious
      ? 'religious-source'
      : hasQuote
        ? 'biography-quote'
        : hasArch
          ? 'architecture-material'
          : hasYear
            ? 'date-event'
            : 'cultural-claim';

    const sourceMarkerPresent =
      /\([^)]+\)|\b(al-tabari|al-yaqubi|al-bayhaqi|ibn kathir|bukhari|muslim|chronicle|inscription|excavation|cited|source)\b/i.test(s) ||
      (sourcePool.length > 0 && lower.split(/\s+/).some((w) => w.length > 5 && sourcePool.includes(w)));

    let classification: ClaimClassification;
    let confidence: ExtractedHistoricalClaim['confidence'];
    let evidenceRequirement: string;
    const warnings: string[] = [];

    if (hasDisputeCue) {
      classification = 'Disputed Report';
      confidence = 'Low / Unverified';
      evidenceRequirement = 'Compare at least two primary chronicles or scholarly monographs; label uncertainty explicitly in narration.';
      warnings.push('Contains traditional/disputed phrasing — do not present as settled consensus.');
    } else if (hasReligious) {
      classification = sourceMarkerPresent ? 'Verified Fact' : 'Disputed Report';
      confidence = sourceMarkerPresent ? 'High (requires source check)' : 'Low / Unverified';
      evidenceRequirement = 'Verify exact Surah:Ayah or Hadith collection/number and recognized grading externally; HIWS never fabricates grading.';
      if (!sourceMarkerPresent) {
        warnings.push('Religious source reference lacks citation/collection — scholarly verification required before recording VO.');
      }
    } else if (hasInterpCue) {
      classification = 'Scholarly Interpretation';
      confidence = 'Medium';
      evidenceRequirement = 'Cite secondary academic historian or qualify language ("historians suggest...").';
    } else if (hasQuote) {
      classification = sourceMarkerPresent ? 'Verified Fact' : 'Artistic Reconstruction';
      confidence = sourceMarkerPresent ? 'Medium' : 'Low / Unverified';
      evidenceRequirement = 'Confirm verbatim quotation in primary text or explicitly mark as dramatized reconstruction.';
      if (!sourceMarkerPresent) {
        warnings.push('Quoted speech lacks visible primary source — label as Artistic Reconstruction if dramatized.');
      }
    } else {
      classification = sourceMarkerPresent ? 'Verified Fact' : 'Scholarly Interpretation';
      confidence = sourceMarkerPresent ? 'High (requires source check)' : 'Medium';
      evidenceRequirement = 'Attach exact chronicle/archaeological reference and verify CE/AH date conversion.';
    }

    const sg = checkIslamicAndHistoricalSafeguards(s);
    warnings.push(...sg.warnings);

    claims.push({
      claimId: `CLM-${String(claims.length + 1).padStart(2, '0')}`,
      statement: s.slice(0, 320),
      category,
      classification,
      confidence,
      evidenceRequirement,
      sourceMarkerPresent,
      needsScholarlyReview: classification !== 'Verified Fact' || warnings.length > 0,
      warnings,
    });
  }

  const summaryCounts: Record<ClaimClassification, number> = {
    'Verified Fact': 0,
    'Scholarly Interpretation': 0,
    'Disputed Report': 0,
    'Artistic Reconstruction': 0,
  };
  for (const c of claims) summaryCounts[c.classification] += 1;

  return {
    totalClaims: claims.length,
    summaryCounts,
    claims,
    scholarlyReviewRequired: claims.some((c) => c.needsScholarlyReview) || safeguardCheck.blocked,
    safeguardCheck,
    globalIntegrityReminders: [
      'Never fabricate references, page numbers, hadith grading, or claims of scholarly consensus (ijma).',
      'Always keep Verified Fact, Scholarly Interpretation, Disputed Report, and Artistic Reconstruction visually and verbally distinct.',
      'Never visually depict Prophet Muhammad ﷺ or invent quotations attributed to him.',
    ],
  };
}
