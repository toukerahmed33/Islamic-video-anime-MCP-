/**
 * Automatic Language Detection & Output Language Matching Policy.
 *
 * Pure deterministic TypeScript with zero `node:*` imports (Cloudflare Workers compatible).
 *
 * Core Rule:
 * - Single-language input (e.g. English only, Bengali only, Arabic only, Hindi only, Spanish only)
 *   -> output ONLY that single language.
 * - Multi-language / mixed-script input OR explicit dual/multi-language instruction
 *   (e.g. Bengali + English together, or "in Arabic and English")
 *   -> output ALL requested/detected languages together cleanly separated.
 * - Technical identifiers, JSON keys, code snippets, Three.js syntax, and tokens like `3D`, `9:16`,
 *   `Three.js`, `MP4`, `API` are ignored during script detection so non-Latin prompts mentioning
 *   technical terms stay strictly single-language.
 */

export type LanguagePolicyMode = 'single' | 'bilingual' | 'multilingual';

export interface LanguageMetadata {
  code: string;
  englishName: string;
  nativeName: string;
  targetWpm: number;
  rtl: boolean;
}

export interface LanguagePolicyResult {
  mode: LanguagePolicyMode;
  primaryLanguage: string;
  primaryLanguageName: string;
  detectedLanguages: string[];
  outputLanguages: string[];
  outputLanguageNames: string[];
  explicitlyRequestedLanguages: string[];
  onlyRestrictionApplied: boolean;
  scriptLanguageCompat: 'en' | 'bn' | 'mixed';
  targetWpm: number;
  sourceCue: string;
  assistantDirective: string;
}

export const LANGUAGE_CATALOG: Record<string, LanguageMetadata> = {
  en: { code: 'en', englishName: 'English', nativeName: 'English', targetWpm: 130, rtl: false },
  bn: { code: 'bn', englishName: 'Bengali', nativeName: 'বাংলা', targetWpm: 115, rtl: false },
  ar: { code: 'ar', englishName: 'Arabic', nativeName: 'العربية', targetWpm: 110, rtl: true },
  ur: { code: 'ur', englishName: 'Urdu', nativeName: 'اردو', targetWpm: 115, rtl: true },
  fa: { code: 'fa', englishName: 'Persian', nativeName: 'فارسی', targetWpm: 115, rtl: true },
  hi: { code: 'hi', englishName: 'Hindi', nativeName: 'हिन्दी', targetWpm: 120, rtl: false },
  es: { code: 'es', englishName: 'Spanish', nativeName: 'Español', targetWpm: 135, rtl: false },
  fr: { code: 'fr', englishName: 'French', nativeName: 'Français', targetWpm: 130, rtl: false },
  de: { code: 'de', englishName: 'German', nativeName: 'Deutsch', targetWpm: 120, rtl: false },
  pt: { code: 'pt', englishName: 'Portuguese', nativeName: 'Português', targetWpm: 130, rtl: false },
  tr: { code: 'tr', englishName: 'Turkish', nativeName: 'Türkçe', targetWpm: 125, rtl: false },
  id: { code: 'id', englishName: 'Indonesian', nativeName: 'Bahasa Indonesia', targetWpm: 125, rtl: false },
  ru: { code: 'ru', englishName: 'Russian', nativeName: 'Русский', targetWpm: 120, rtl: false },
  zh: { code: 'zh', englishName: 'Chinese', nativeName: '中文', targetWpm: 140, rtl: false },
  ja: { code: 'ja', englishName: 'Japanese', nativeName: '日本語', targetWpm: 130, rtl: false },
  ko: { code: 'ko', englishName: 'Korean', nativeName: '한국어', targetWpm: 125, rtl: false },
  ta: { code: 'ta', englishName: 'Tamil', nativeName: 'தமிழ்', targetWpm: 115, rtl: false },
  te: { code: 'te', englishName: 'Telugu', nativeName: 'తెలుగు', targetWpm: 115, rtl: false },
  th: { code: 'th', englishName: 'Thai', nativeName: 'ไทย', targetWpm: 120, rtl: false },
  el: { code: 'el', englishName: 'Greek', nativeName: 'Ελληνικά', targetWpm: 125, rtl: false },
  he: { code: 'he', englishName: 'Hebrew', nativeName: 'עברית', targetWpm: 120, rtl: true },
};

const LANGUAGE_ALIASES: Record<string, string> = {
  en: 'en',
  eng: 'en',
  english: 'en',
  ingreji: 'en',
  bn: 'bn',
  ben: 'bn',
  bengali: 'bn',
  bangla: 'bn',
  ar: 'ar',
  ara: 'ar',
  arabic: 'ar',
  arbi: 'ar',
  ur: 'ur',
  urd: 'ur',
  urdu: 'ur',
  fa: 'fa',
  fas: 'fa',
  per: 'fa',
  persian: 'fa',
  farsi: 'fa',
  hi: 'hi',
  hin: 'hi',
  hindi: 'hi',
  es: 'es',
  spa: 'es',
  spanish: 'es',
  espanol: 'es',
  'español': 'es',
  fr: 'fr',
  fra: 'fr',
  french: 'fr',
  francais: 'fr',
  'français': 'fr',
  de: 'de',
  deu: 'de',
  ger: 'de',
  german: 'de',
  deutsch: 'de',
  pt: 'pt',
  por: 'pt',
  portuguese: 'pt',
  portugues: 'pt',
  'português': 'pt',
  tr: 'tr',
  tur: 'tr',
  turkish: 'tr',
  turkce: 'tr',
  'türkçe': 'tr',
  id: 'id',
  ind: 'id',
  indonesian: 'id',
  bahasa: 'id',
  malay: 'id',
  ms: 'id',
  ru: 'ru',
  rus: 'ru',
  russian: 'ru',
  zh: 'zh',
  zho: 'zh',
  chinese: 'zh',
  mandarin: 'zh',
  ja: 'ja',
  jpn: 'ja',
  japanese: 'ja',
  ko: 'ko',
  kor: 'ko',
  korean: 'ko',
  ta: 'ta',
  tam: 'ta',
  tamil: 'ta',
  te: 'te',
  tel: 'te',
  telugu: 'te',
  th: 'th',
  tha: 'th',
  thai: 'th',
  el: 'el',
  ell: 'el',
  greek: 'el',
  he: 'he',
  heb: 'he',
  hebrew: 'he',
};

const KNOWN_TECHNICAL_TOKENS = new RegExp(
  [
    // URLs, emails, URIs, and hyphenated skill IDs
    'https?:\\/\\/\\S+',
    '\\b[a-z]+://\\S+',
    '\\b[\\w.+-]+@[\\w-]+\\.[\\w.-]+',
    '\\bmovielook-[a-z0-9-]+',
    '\\bwf-[a-z0-9-]+',
    '\\bSC-\\d+',
    // Common aspect ratios, resolutions, frame rates, units, eras
    '\\b\\d+:\\d+\\b',
    '\\b\\d+x\\d+\\b',
    '\\b\\d+(?:\\.\\d+)?(?:fps|wpm|sec|ms|db|lufs|kb|mb|gb|px|mm|hz|khz|k|p)\\b',
    '\\b[23](?:\\.5)?d\\b',
    '\\b(?:4k|8k|2k|1080p|720p|24fps|25fps|30fps|60fps)\\b',
    '\\b(?:ce|bce|ah|ad|bc)\\b',
    // Tech/tooling tokens frequently mixed into non-Latin video prompts
    '\\b(?:three\\.?js|webgl|webaudio|glsl|hlsl|pbr|hdr|aces|hdr10|srgb|lut|edl|dof|fov|uv|vfx|sfx|bgm|tts|cta|i2v|t2v|t2i|api|mcp|hiws|json|html|css|svg|png|jpg|jpeg|webp|mp4|mp3|wav|srt|vtt|pdf|csv|md|xml|url|uri|ui|ux|hud|rgb|rgba|hex|ok|ai|fps|wpm|db|lufs|seo|capcut|blender|unreal|elevenlabs|gemini|claude|veo|kling|runway|dreamina|vidu|pixverse|youtube|tiktok|instagram|reels?|shorts?|movielook|gerstner|caustics?|bloom|fxaa|ssao|fbm|perlin|simplex|shader|shaders|prompt|prompts|script)\\b',
  ].join('|'),
  'gi'
);

/** Remove URLs, skill IDs, ratios, numbers, and technical Latin tokens before script counting. */
export function stripTechnicalTokens(text: string): string {
  return text
    .replace(KNOWN_TECHNICAL_TOKENS, ' ')
    .replace(/`[^`]+`/g, ' ')
    .replace(/\b[A-Z0-9_]{2,}\b/g, (tok) => {
      // Preserve common uppercase language codes if someone wrote "EN" or "BN" inside an English sentence
      if (tok === 'EN' || tok === 'BN' || tok === 'AR' || tok === 'HI' || tok === 'UR' || tok === 'FA') return ' ';
      // Strip acronyms/constants
      return ' ';
    })
    .replace(/[0-9_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeLanguageCode(raw: string): string | null {
  const cleaned = raw.trim().toLowerCase().replace(/^["'`]|["'`]$/g, '');
  if (!cleaned) return null;
  if (LANGUAGE_ALIASES[cleaned]) return LANGUAGE_ALIASES[cleaned];
  const base = cleaned.split(/[-_]/)[0];
  if (base && LANGUAGE_ALIASES[base]) return LANGUAGE_ALIASES[base];
  return null;
}

export function getLanguageName(code: string): string {
  return LANGUAGE_CATALOG[code]?.englishName ?? code.toUpperCase();
}

export function getLanguageDisplayName(code: string): string {
  const meta = LANGUAGE_CATALOG[code];
  if (!meta) return code.toUpperCase();
  return meta.englishName === meta.nativeName ? meta.englishName : `${meta.englishName} (${meta.nativeName})`;
}

/** Parse an explicit `output_language` override like `"auto"`, `"en"`, `"bn"`, `"en+bn"`, `"ar,en"`. */
export function parseOutputLanguageOverride(override?: string): string[] | null {
  if (!override) return null;
  const trimmed = override.trim().toLowerCase();
  if (!trimmed || trimmed === 'auto') return null;
  const parts = trimmed.split(/[,+/&|;\s]+/).filter(Boolean);
  const codes: string[] = [];
  for (const part of parts) {
    const code = normalizeLanguageCode(part);
    if (code && !codes.includes(code)) codes.push(code);
  }
  return codes.length > 0 ? codes : null;
}

const LANG_NAME_PATTERNS: Array<{ code: string; re: RegExp }> = [
  { code: 'bn', re: /\b(?:bengali|bangla|bn)\b|বাংলা(?:য়|য়|তে|র|ভাষা)?/i },
  { code: 'en', re: /\b(?:english|ingreji|eng)\b|ইংরেজি(?:তে|র)?|ইংলিশ(?:ে|এ)?|إنجليزي|अंग्रेज़ी|अंग्रेजी|inglés|ingles|anglais/i },
  { code: 'ar', re: /\b(?:arabic|arbi)\b|আরবি(?:তে|র)?|العربية|عربي|अरबी/i },
  { code: 'ur', re: /\b(?:urdu)\b|উর্দু(?:তে|র)?|اردو|उर्दू/i },
  { code: 'fa', re: /\b(?:persian|farsi)\b|ফারসি(?:তে|র)?|فارسی/i },
  { code: 'hi', re: /\b(?:hindi)\b|হিন্দি(?:তে|র)?|हिन्दी|हिंदी/i },
  { code: 'es', re: /\b(?:spanish|español|espanol)\b|স্প্যানিশ|स्पेनिश/i },
  { code: 'fr', re: /\b(?:french|français|francais)\b|ফরাসি/i },
  { code: 'de', re: /\b(?:german|deutsch)\b|জার্মান/i },
  { code: 'pt', re: /\b(?:portuguese|português|portugues)\b|পর্তুগিজ/i },
  { code: 'tr', re: /\b(?:turkish|türkçe|turkce)\b|তুর্কি/i },
  { code: 'id', re: /\b(?:indonesian|bahasa|malay)\b|ইন্দোনেশিয়ান|মালয়/i },
  { code: 'ru', re: /\b(?:russian|русский)\b|রুশ/i },
  { code: 'zh', re: /\b(?:chinese|mandarin|中文)\b|চীনা/i },
  { code: 'ja', re: /\b(?:japanese|日本語)\b|জাপানি/i },
  { code: 'ko', re: /\b(?:korean|한국어)\b|কোরিয়ান/i },
  { code: 'ta', re: /\b(?:tamil|தமிழ்)\b|তামিল/i },
  { code: 'te', re: /\b(?:telugu|తెలుగు)\b|তেলুগু/i },
  { code: 'th', re: /\b(?:thai|ไทย)\b|থাই/i },
  { code: 'el', re: /\b(?:greek|ελληνικά)\b|গ্রিক/i },
  { code: 'he', re: /\b(?:hebrew|עברית)\b|হিব্রু/i },
];

const BILINGUAL_PAIR_CUES = [
  /\bbilingual\s*(?:[:\-]|\s)\s*(en|bn|ar|hi|ur|fa|es|fr|de|pt|tr|id)\s*(?:[+/&,]|and)\s*(en|bn|ar|hi|ur|fa|es|fr|de|pt|tr|id)\b/gi,
  /\b(english|bengali|bangla|arabic|urdu|persian|farsi|hindi|spanish|french|german|portuguese|turkish|indonesian|russian|chinese|japanese|korean)\s*(?:\+|&|\/|,|\band\b|\baur\b|\by\b|\bet\b)\s*(english|bengali|bangla|arabic|urdu|persian|farsi|hindi|spanish|french|german|portuguese|turkish|indonesian|russian|chinese|japanese|korean)\b/gi,
];

const ONLY_CUE_PATTERN =
  /\b(?:only in|in\s+[a-z]+\s+only|strictly\s+[a-z]+)\b|শুধু\s*(?:বাংলা|ইংরেজি|ইংলিশ|আরবি|হিন্দি|উর্দু)|কেবল\s*(?:বাংলা|ইংরেজি|ইংলিশ|আরবি|হিন্দি|উর্দু)|सिर्फ\s*(?:हिंदी|हिन्दी|अंग्रेज़ी|अंग्रेजी|उर्दू|अरबी)|فقط\s*(?:بالعربية|بالإنجليزية|عربي|إنجليزي)|sólo\s+en|solo\s+en|uniquement\s+en/i;

const MULTI_REQUEST_CUE_PATTERN =
  /\b(?:both|together|side[- ]by[- ]side|bilingual|multilingual|dual[- ]language|in both|and also|plus|versions?|languages?)\b|দুটোই|দুটোতেই|দুটিতেই|উভয়|উভয়|একসাথে|একসঙ্গে|দ্বিভাষিক|ও\s+ইংরেজি|এবং\s+ইংরেজি|ও\s+বাংলা|এবং\s+বাংলা|दोनों\s+में|दोनों|साथ\s+में|معًا|كلتاهما|بكلتا|ambos|deux\s+langues/i;

/** Detect explicit user instructions like "in both English and Bengali" or "only in English". */
export function detectExplicitLanguageRequests(text: string): {
  languages: string[];
  onlyRestriction: boolean;
} {
  const ordered: string[] = [];
  const push = (code: string | null) => {
    if (code && !ordered.includes(code)) ordered.push(code);
  };

  // 1. Check strict "only in X" / "X only" / "শুধু বাংলায়"
  if (ONLY_CUE_PATTERN.test(text)) {
    const onlyMatches = [
      { re: /\bonly\s+(?:in\s+)?english\b|\benglish\s+only\b|\bstrictly\s+english\b|শুধু\s*(?:ইংরেজি(?:তে)?|ইংলিশ(?:ে|এ)?)|কেবল\s*ইংরেজি(?:তে)?|सिर्फ\s*(?:अंग्रेज़ी|अंग्रेजी)|فقط\s*(?:بالإنجليزية|إنجليزي)/i, code: 'en' },
      { re: /\bonly\s+(?:in\s+)?(?:bengali|bangla)\b|\b(?:bengali|bangla)\s+only\b|\bstrictly\s+(?:bengali|bangla)\b|শুধু\s*বাংলা(?:য়|য়|তে)?|কেবল\s*বাংলা(?:য়|য়|তে)?/i, code: 'bn' },
      { re: /\bonly\s+(?:in\s+)?arabic\b|\barabic\s+only\b|শুধু\s*আরবি(?:তে)?|فقط\s*(?:بالعربية|عربي)/i, code: 'ar' },
      { re: /\bonly\s+(?:in\s+)?hindi\b|\bhindi\s+only\b|শুধু\s*হিন্দি(?:তে)?|सिर्फ\s*(?:हिंदी|हिन्दी)/i, code: 'hi' },
      { re: /\bonly\s+(?:in\s+)?urdu\b|\burdu\s+only\b|শুধু\s*উর্দু(?:তে)?/i, code: 'ur' },
      { re: /\bonly\s+(?:in\s+)?spanish\b|\bspanish\s+only\b|s[oó]lo\s+en\s+espa[ñn]ol/i, code: 'es' },
      { re: /\bonly\s+(?:in\s+)?french\b|\bfrench\s+only\b|uniquement\s+en\s+fran[cç]ais/i, code: 'fr' },
    ];
    for (const m of onlyMatches) {
      if (m.re.test(text)) push(m.code);
    }
    if (ordered.length === 1) {
      return { languages: ordered, onlyRestriction: true };
    }
  }

  // 2. Check explicit bilingual pair patterns like "English and Bengali" / "EN/BN"
  for (const pairRe of BILINGUAL_PAIR_CUES) {
    pairRe.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = pairRe.exec(text)) !== null) {
      push(normalizeLanguageCode(m[1]));
      push(normalizeLanguageCode(m[2]));
    }
  }

  // 3. Check general multi-language instruction cues across all supported languages
  if (MULTI_REQUEST_CUE_PATTERN.test(text) || /\b(?:write|output|respond|translate|explain|script|narration|reel|pack|generate)\s+in\b/i.test(text)) {
    const foundWithPos: Array<{ code: string; pos: number }> = [];
    for (const entry of LANG_NAME_PATTERNS) {
      const m = entry.re.exec(text);
      if (m) {
        foundWithPos.push({ code: entry.code, pos: m.index });
      }
    }
    foundWithPos.sort((a, b) => a.pos - b.pos);
    // Only record single mentions when preceded by an explicit directive ("write in X") or paired with multi-cue
    if (foundWithPos.length >= 2 || (foundWithPos.length === 1 && /\b(?:write|output|respond|translate|explain|generate)\s+in\b/i.test(text))) {
      for (const item of foundWithPos) push(item.code);
    }
  }

  // 4. Native Bengali conjunction cue: "বাংলা এবং ইংরেজি" / "বাংলা ও ইংরেজি" / "বাংলা এবং আরবি"
  if (/বাংলা\s*(?:এবং|ও|\+|&)\s*ইংরেজি|বাংলা\s*(?:এবং|ও|\+|&)\s*ইংলিশ|ইংরেজি\s*(?:এবং|ও|\+|&)\s*বাংলা|ইংলিশ\s*(?:এবং|ও|\+|&)\s*বাংলা/i.test(text)) {
    push('bn');
    push('en');
  }
  if (/বাংলা\s*(?:এবং|ও|\+|&)\s*আরবি|আরবি\s*(?:এবং|ও|\+|&)\s*বাংলা/i.test(text)) {
    push('bn');
    push('ar');
  }
  if (/বাংলা\s*(?:এবং|ও|\+|&)\s*হিন্দি|হিন্দি\s*(?:এবং|ও|\+|&)\s*বাংলা/i.test(text)) {
    push('bn');
    push('hi');
  }
  if (/বাংলা\s*(?:এবং|ও|\+|&)\s*উর্দু|উর্দু\s*(?:এবং|ও|\+|&)\s*বাংলা/i.test(text)) {
    push('bn');
    push('ur');
  }
  if (/العربية\s*و\s*الإنجليزية|بالعربية\s*والإنجليزية/i.test(text)) {
    push('ar');
    push('en');
  }
  if (/(?:हिंदी|हिन्दी)\s*और\s*(?:अंग्रेज़ी|अंग्रेजी)/i.test(text)) {
    push('hi');
    push('en');
  }

  return { languages: ordered, onlyRestriction: false };
}

function detectLatinLanguage(strippedText: string): string {
  const lower = ` ${strippedText.toLowerCase()} `;
  const countMatches = (re: RegExp) => (lower.match(re) ?? []).length;

  const scores: Record<string, number> = {
    en: countMatches(/\b(?:the|and|for|that|this|with|from|into|about|where|when|while|over|under|their|there|was|were|have|has|will|would|could|should|scene|story|script|build|create|make|write|light|night|city|desert|ocean|courtyard|scholar|before|after)\b/g),
    es:
      countMatches(/\b(?:el|la|los|las|un|una|unos|unas|de|del|que|en|por|para|con|como|pero|sobre|entre|esta|este|estos|estas|está|son|muy|más|tambien|también|cuando|donde|escena|historia|guion|noche|ciudad|desierto)\b/g) +
      countMatches(/[ñ¿¡áéíóúü]/g) * 1.5,
    fr:
      countMatches(/\b(?:le|la|les|un|une|des|du|dans|pour|avec|sur|par|plus|pas|que|qui|est|sont|mais|nous|vous|cette|cet|ce|aux|entre|comme|scène|histoire|nuit|ville|désert|lumière)\b/g) +
      countMatches(/[àâçéèêëîïôùûüœæ]/g) * 1.5,
    de:
      countMatches(/\b(?:der|die|das|den|dem|des|ein|eine|einer|und|oder|nicht|ist|sind|war|für|mit|von|auf|über|unter|aber|wie|wenn|nach|bei|aus|szene|geschichte|nacht|stadt|wüste)\b/g) +
      countMatches(/[äöüß]/g) * 2,
    pt:
      countMatches(/\b(?:o|a|os|as|um|uma|de|do|da|dos|das|em|no|na|para|com|por|que|não|nao|mais|como|mas|também|você|são|esta|este|cena|história|noite|cidade|deserto)\b/g) +
      countMatches(/[ãõçâêôáéíóú]/g) * 1.5,
    tr:
      countMatches(/\b(?:ve|bir|bu|için|ile|olan|gibi|daha|çok|ama|değil|olan|kadar|sonra|önce|sahne|hikaye|gece|şehir|çöl|ışık)\b/g) +
      countMatches(/[ğışçöüİ]/g) * 2,
    id: countMatches(/\b(?:yang|dan|dengan|untuk|dari|pada|ini|itu|adalah|tidak|bisa|akan|juga|dalam|ke|di|sebagai|sebuah|atau|tentang|malam|kota|gurun|cerita|adegan)\b/g),
  };

  let bestLang = 'en';
  let bestScore = scores.en;
  for (const [lang, score] of Object.entries(scores)) {
    if (lang === 'en') continue;
    // Require clear signal (>= 2.5 and beating English) so short English prompts never misfire
    if (score >= 2.5 && score > bestScore + 0.5) {
      bestLang = lang;
      bestScore = score;
    }
  }
  return bestLang;
}

function detectArabicScriptLanguages(text: string): string[] {
  const arabicChars = (text.match(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/g) ?? []).length;
  if (arabicChars === 0) return [];

  const urduSpecific = (text.match(/[ٹڈڑںےہھۂۓ]/g) ?? []).length;
  const urduWords = (text.match(/(?:^|\s)(?:اور|ہے|ہیں|میں|کے|کی|کا|نہیں|یہ|وہ|کرنا|ایک|کو|سے|پر|تھا|تھی|لیے|کہانی|منظر)(?=\s|$)/g) ?? []).length;

  const persianSpecific = (text.match(/[پچژگ]/g) ?? []).length;
  const persianWords = (text.match(/(?:^|\s)(?:است|در|این|برای|که|با|از|را|بود|شد|یک|داستان|صحنه|شب|شهر|بیابان)(?=\s|$)/g) ?? []).length;

  if (urduSpecific >= 1 || urduWords >= 2) return ['ur'];
  if (persianSpecific >= 1 || persianWords >= 2) return ['fa'];
  return ['ar'];
}

/** Detect natural languages present in text while ignoring technical Latin tokens. */
export function detectScriptLanguages(rawText: string): {
  languages: string[];
  dominant: string;
} {
  const stripped = stripTechnicalTokens(rawText);
  const counts: Array<{ code: string; count: number }> = [];
  const addCount = (code: string, count: number) => {
    if (count > 0) counts.push({ code, count });
  };

  // Non-Latin scripts (exclude shared danda punctuation U+0964/U+0965 used in Bengali sentences)
  const bn = (stripped.match(/[\u0980-\u09FF]/g) ?? []).length;
  const hi = (stripped.match(/[\u0900-\u0963\u0966-\u097F]/g) ?? []).length;
  const ta = (stripped.match(/[\u0B80-\u0BFF]/g) ?? []).length;
  const te = (stripped.match(/[\u0C00-\u0C7F]/g) ?? []).length;
  const th = (stripped.match(/[\u0E00-\u0E7F]/g) ?? []).length;
  const ru = (stripped.match(/[\u0400-\u04FF]/g) ?? []).length;
  const el = (stripped.match(/[\u0370-\u03FF]/g) ?? []).length;
  const he = (stripped.match(/[\u0590-\u05FF]/g) ?? []).length;
  const ko = (stripped.match(/[\uAC00-\uD7AF\u1100-\u11FF]/g) ?? []).length;
  const jpKana = (stripped.match(/[\u3040-\u30FF]/g) ?? []).length;
  const cjk = (stripped.match(/[\u4E00-\u9FFF]/g) ?? []).length;
  const arScript = (stripped.match(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/g) ?? []).length;

  addCount('bn', bn);
  addCount('hi', hi);
  addCount('ta', ta);
  addCount('te', te);
  addCount('th', th);
  addCount('ru', ru);
  addCount('el', el);
  addCount('he', he);
  addCount('ko', ko);

  if (jpKana > 0) {
    addCount('ja', jpKana + cjk);
  } else if (cjk > 0) {
    addCount('zh', cjk);
  }

  if (arScript > 0) {
    for (const arLang of detectArabicScriptLanguages(stripped)) {
      addCount(arLang, arScript);
    }
  }

  // Latin script (counted AFTER technical token stripping!)
  const latinChars = (stripped.match(/[A-Za-zÀ-ÖØ-öø-ÿĀ-ž]/g) ?? []).length;
  const latinWords = (stripped.match(/[A-Za-zÀ-ÖØ-öø-ÿĀ-ž]{2,}/g) ?? []).length;
  const nonLatinTotal = counts.reduce((sum, item) => sum + item.count, 0);

  if (latinChars > 0) {
    const latinShare = nonLatinTotal > 0 ? latinChars / (latinChars + nonLatinTotal) : 1;
    // Only count Latin alongside non-Latin scripts if it looks like genuine prose, not 1 stray word/acronym
    const isGenuineLatin =
      nonLatinTotal === 0 || (latinChars >= 10 && latinWords >= 2 && latinShare >= 0.12);
    if (isGenuineLatin) {
      addCount(detectLatinLanguage(stripped), latinChars);
    }
  }

  if (counts.length === 0) {
    // Fallback if input was entirely technical tokens or punctuation
    const fallbackBn = (rawText.match(/[\u0980-\u09FF]/g) ?? []).length;
    if (fallbackBn > 0) return { languages: ['bn'], dominant: 'bn' };
    return { languages: ['en'], dominant: 'en' };
  }

  counts.sort((a, b) => b.count - a.count);
  return {
    languages: counts.map((c) => c.code),
    dominant: counts[0].code,
  };
}

function buildAssistantDirective(outputLanguages: string[]): string {
  const displayList = outputLanguages.map(getLanguageDisplayName);
  const namesOnly = outputLanguages.map(getLanguageName);

  if (outputLanguages.length === 1) {
    const code = outputLanguages[0];
    const name = displayList[0];
    return `STRICT LANGUAGE RULE: Respond, narrate, write reel scripts, headings, and explanations in ${name} [${code}] ONLY. Do NOT add translations or duplicate sections in any other language (keep programming code, JSON keys, skill IDs, and Three.js/GLSL syntax in valid English).`;
  }

  if (outputLanguages.length === 2) {
    return `STRICT BILINGUAL RULE: Provide ALL requested output (narration, reel script, headings, and explanations) in BOTH ${displayList[0]} [${outputLanguages[0]}] AND ${displayList[1]} [${outputLanguages[1]}] together, cleanly separated under clear language labels (e.g. "${namesOnly[0]}" and "${namesOnly[1]}"). Do NOT omit either language or add unrequested third languages (keep programming code, JSON keys, skill IDs, and Three.js/GLSL syntax in valid English).`;
  }

  return `STRICT MULTILINGUAL RULE: Provide ALL requested output in ALL of the following languages together, cleanly separated with clear labels: ${displayList.map((n, i) => `${n} [${outputLanguages[i]}]`).join(', ')}. Do NOT omit any listed language or add unrequested languages (keep programming code, JSON keys, skill IDs, and Three.js/GLSL syntax in valid English).`;
}

/**
 * Authoritative resolver used across HIWS MCP tools.
 */
export function resolveLanguagePolicy(
  text: string,
  explicitRequestedLanguages?: string[],
  overrideMode?: string
): LanguagePolicyResult {
  const scriptDetected = detectScriptLanguages(text);
  const explicitFromOverride = parseOutputLanguageOverride(overrideMode);
  const explicitFromArg = (explicitRequestedLanguages ?? [])
    .map(normalizeLanguageCode)
    .filter((c): c is string => c !== null);
  const uniqueExplicitArg = Array.from(new Set(explicitFromArg));
  const explicitFromText = detectExplicitLanguageRequests(text);

  let outputLanguages: string[] = [];
  let explicitlyRequestedLanguages: string[] = [];
  let onlyRestrictionApplied = false;
  let sourceCue = '';

  if (explicitFromOverride && explicitFromOverride.length > 0) {
    outputLanguages = explicitFromOverride;
    explicitlyRequestedLanguages = explicitFromOverride;
    onlyRestrictionApplied = explicitFromOverride.length === 1;
    sourceCue = `Explicit output_language parameter: ${outputLanguages.join(' + ')}`;
  } else if (uniqueExplicitArg.length > 0) {
    outputLanguages = uniqueExplicitArg;
    explicitlyRequestedLanguages = uniqueExplicitArg;
    onlyRestrictionApplied = uniqueExplicitArg.length === 1;
    sourceCue = `Explicit languages parameter: ${outputLanguages.join(' + ')}`;
  } else if (explicitFromText.onlyRestriction && explicitFromText.languages.length === 1) {
    outputLanguages = explicitFromText.languages;
    explicitlyRequestedLanguages = explicitFromText.languages;
    onlyRestrictionApplied = true;
    sourceCue = `Explicit single-language instruction: ${outputLanguages[0]}`;
  } else if (explicitFromText.languages.length >= 2) {
    outputLanguages = explicitFromText.languages;
    explicitlyRequestedLanguages = explicitFromText.languages;
    sourceCue = `Explicit multi-language instruction: ${outputLanguages.join(' + ')}`;
  } else if (explicitFromText.languages.length === 1 && scriptDetected.languages.length === 1) {
    // e.g. Bengali prompt saying "write in English" -> respect explicit single target
    outputLanguages = explicitFromText.languages;
    explicitlyRequestedLanguages = explicitFromText.languages;
    sourceCue = `Explicit target language requested: ${outputLanguages[0]}`;
  } else {
    outputLanguages = scriptDetected.languages;
    sourceCue =
      outputLanguages.length === 1
        ? `Auto-detected single language: ${outputLanguages[0]}`
        : `Auto-detected mixed languages: ${outputLanguages.join(' + ')}`;
  }

  const mode: LanguagePolicyMode =
    outputLanguages.length === 1 ? 'single' : outputLanguages.length === 2 ? 'bilingual' : 'multilingual';
  const primaryLanguage = outputLanguages[0] ?? 'en';
  const primaryMeta = LANGUAGE_CATALOG[primaryLanguage] ?? LANGUAGE_CATALOG.en;

  const hasBn = outputLanguages.includes('bn');
  const hasEn = outputLanguages.includes('en');
  const scriptLanguageCompat: 'en' | 'bn' | 'mixed' =
    hasBn && hasEn ? 'mixed' : hasBn ? 'bn' : 'en';

  return {
    mode,
    primaryLanguage,
    primaryLanguageName: primaryMeta.englishName,
    detectedLanguages: scriptDetected.languages,
    outputLanguages,
    outputLanguageNames: outputLanguages.map(getLanguageName),
    explicitlyRequestedLanguages,
    onlyRestrictionApplied,
    scriptLanguageCompat,
    targetWpm: primaryMeta.targetWpm,
    sourceCue,
    assistantDirective: buildAssistantDirective(outputLanguages),
  };
}
