/**
 * HIWS Motion Studio — Phase 03 Podcast Production Engine.
 *
 * Pure deterministic TypeScript with ZERO `node:*` imports.
 * Shared seamlessly by Cloudflare Workers, Node.js Express, stdio, and the React SPA.
 *
 * Produces speaker profiles, parsed dialogue turns, dynamic switching timelines,
 * B-roll cutaway triggers (2.5D card / archival map / 3D insert), chapter markers,
 * lower-third cards, subtitle cue alignment specs, and studio visual layout /
 * waveform visualizer specifications across 16:9, 9:16, and 1:1 formats.
 *
 * Honesty invariant: generates planning & layout SPECIFICATIONS only (`spec_only`).
 * Does NOT synthesize voice audio, render waveforms, or encode MP4 video.
 */
import type {
  IslamicSafeguardSummary,
  MusicPolicy,
  OutputFormat,
} from '../../../src/types/motionStudio';
import { resolveLanguagePolicy, type LanguagePolicyResult } from './languagePolicy';
import { RESOLUTION_BY_FORMAT } from './productionIntelligence';
import { checkIslamicAndHistoricalSafeguards, sanitizeText } from './safeguards';
import { countWords } from './scriptIntelligence';

export const PODCAST_SCHEMA_VERSION = '1.0.0';

export const PODCAST_HONEST_NOTICE =
  'Podcast production blueprint only — audio tracks, waveforms, captions, and studio layouts are spec_only (NOT rendered video or audio).';

export type PodcastBRollMode = 'none' | '2.5d_card' | 'archival_map' | '3d_insert';
export type PodcastFramingShot =
  | 'wide_two_shot'
  | 'speaker_close_up'
  | 'reaction_shot'
  | 'b_roll_cutaway';
export type WaveformStyle = 'minimal_bars' | 'subtle_line' | 'centered_mirror';

export interface PodcastSpeakerProfile {
  speaker_id: string;
  name: string;
  role: 'host' | 'guest' | 'co_host' | 'narrator';
  camera_slot: 'CAM-A-WIDE' | 'CAM-B-HOST' | 'CAM-C-GUEST' | 'CAM-D-ALT';
  lens_spec: string;
  screen_side: 'left' | 'right' | 'center';
  eye_line_direction: string;
  microphone_spec: string;
  target_lufs: number;
  lower_third_title: string;
  lower_third_subtitle: string;
  execution_state: 'spec_only';
}

export interface PodcastTurnSegment {
  turn_id: string;
  order_index: number;
  speaker_id: string;
  speaker_name: string;
  speaker_role: PodcastSpeakerProfile['role'];
  segment_type: 'intro' | 'question' | 'explanation' | 'historical_aside' | 'quote_citation' | 'outro';
  text: string;
  start_sec: number;
  end_sec: number;
  duration_sec: number;
  start_timestamp: string;
  end_timestamp: string;
  framing_shot: PodcastFramingShot;
  camera_slot: PodcastSpeakerProfile['camera_slot'];
  b_roll_mode: PodcastBRollMode;
  b_roll_prompt?: string;
  subtitle_cues: Array<{
    cue_id: string;
    start_sec: number;
    end_sec: number;
    text: string;
  }>;
  execution_state: 'spec_only';
}

export interface PodcastChapterMarker {
  chapter_id: string;
  order_index: number;
  start_sec: number;
  timestamp: string;
  title: string;
  summary: string;
}

export interface PodcastEpisodePlanResult {
  schema_version: string;
  honest_notice: string;
  episode_title: string;
  episode_number?: number;
  historical_period: string;
  output_format: OutputFormat;
  resolution: { width: number; height: number };
  fps: 24 | 25 | 30 | 60;
  music_policy: MusicPolicy;
  total_duration_sec: number;
  total_timestamp: string;
  speakers: PodcastSpeakerProfile[];
  turns: PodcastTurnSegment[];
  chapter_markers: PodcastChapterMarker[];
  youtube_chapters_text: string;
  audio_mastering_spec: {
    sample_rate_hz: 48000;
    bit_depth: 24;
    integrated_lufs: -16;
    true_peak_dbtp: -1.0;
    noise_floor_dbfs: -60;
    high_pass_hz: 80;
    music_duck_db: number;
    music_policy: MusicPolicy;
  };
  language_policy: LanguagePolicyResult;
  safeguards: IslamicSafeguardSummary;
  blocked: boolean;
  block_reason?: string;
}

export interface SafeZoneBox {
  x_pct: number;
  y_pct: number;
  width_pct: number;
  height_pct: number;
  label: string;
}

export interface PodcastVisualLayoutResult {
  schema_version: string;
  honest_notice: string;
  output_format: OutputFormat;
  resolution: { width: number; height: number };
  layout_archetype: 'side_by_side_desk' | 'split_vertical_stack' | 'centered_solo_frame' | 'documentary_inset';
  lighting_plan: {
    key_kelvin: number;
    fill_kelvin: number;
    back_rim_kelvin: number;
    key_to_fill_ratio: string;
    notes: string;
  };
  camera_rig_setup: Array<{
    camera_slot: PodcastSpeakerProfile['camera_slot'];
    role: string;
    focal_length: string;
    aperture: string;
    framing_note: string;
  }>;
  waveform_visualizer: {
    enabled: boolean;
    style: WaveformStyle;
    accent_hex: string;
    background_hex: string;
    bar_count: number;
    smoothing: number;
    zone: SafeZoneBox;
  };
  lower_third_spec: {
    enabled: boolean;
    display_duration_sec: number;
    font_family_display: string;
    font_family_body: string;
    zone: SafeZoneBox;
    animation_note: string;
  };
  subtitle_zone: SafeZoneBox & {
    max_chars_per_line: number;
    max_lines: number;
    rtl_aware: boolean;
  };
  speaker_zones: SafeZoneBox[];
  b_roll_inset_zone: SafeZoneBox;
  palette: {
    background_hex: string;
    surface_hex: string;
    accent_hex: string;
    text_hex: string;
    muted_hex: string;
  };
  language_policy: LanguagePolicyResult;
  safeguards: IslamicSafeguardSummary;
  blocked: boolean;
  block_reason?: string;
}

/* ── Internal Helpers ── */

function formatMmSs(totalSec: number): string {
  const clamped = Math.max(0, Math.floor(totalSec));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function buildSafeguardSummary(
  sg: ReturnType<typeof checkIslamicAndHistoricalSafeguards>
): IslamicSafeguardSummary {
  return {
    prophetDepictionBlocked: sg.blocked,
    artisticReconstructionLabeled: true,
    dramatizedDialogueLabeled: true,
    warnings: sg.warnings,
    blockers: sg.blocked ? [sg.blockReason ?? 'Blocked by HIWS Islamic Visual Safeguard.'] : [],
  };
}

function buildSpeakerProfiles(
  hostName?: string,
  guestNames?: string[],
  period?: string
): PodcastSpeakerProfile[] {
  const cleanHost = sanitizeText(hostName?.trim() || 'Host', 80);
  const cleanGuests = (guestNames && guestNames.length > 0 ? guestNames : ['Historical Guest'])
    .map((g) => sanitizeText(g.trim(), 80))
    .filter(Boolean)
    .slice(0, 3);

  const speakers: PodcastSpeakerProfile[] = [
    {
      speaker_id: 'SPK-HOST',
      name: cleanHost,
      role: 'host',
      camera_slot: 'CAM-B-HOST',
      lens_spec: '50mm prime, f/2.8',
      screen_side: 'left',
      eye_line_direction: 'Right toward guest (180-degree axis locked)',
      microphone_spec: 'Dynamic broadcast mic, cardioid, -16 LUFS target',
      target_lufs: -16,
      lower_third_title: cleanHost,
      lower_third_subtitle: 'Host · Historical Documentary Podcast',
      execution_state: 'spec_only',
    },
  ];

  cleanGuests.forEach((guest, idx) => {
    const slot: PodcastSpeakerProfile['camera_slot'] = idx === 0 ? 'CAM-C-GUEST' : 'CAM-D-ALT';
    speakers.push({
      speaker_id: `SPK-GUEST-${idx + 1}`,
      name: guest,
      role: 'guest',
      camera_slot: slot,
      lens_spec: '50mm prime, f/2.8 (matched focal plane)',
      screen_side: 'right',
      eye_line_direction: 'Left toward host (180-degree axis locked)',
      microphone_spec: 'Dynamic broadcast mic, cardioid, -16 LUFS target',
      target_lufs: -16,
      lower_third_title: guest,
      lower_third_subtitle: period ? `Historian · ${period}` : 'Guest Researcher',
      execution_state: 'spec_only',
    });
  });

  return speakers;
}

const SPEAKER_PREFIX_RE =
  /^\s*(host|moderator|interviewer|guest|historian|scholar|narrator|co[- ]?host|হোস্ট|উপস্থাপক|অতিথি|ইতিহাসবিদ|বর্ণনাকারী|المقدم|الضيف)\s*[:：\-—]\s*(.+)$/i;

function matchSpeaker(
  label: string,
  speakers: PodcastSpeakerProfile[]
): PodcastSpeakerProfile {
  const lower = label.trim().toLowerCase();
  const byName = speakers.find((s) => s.name.toLowerCase() === lower);
  if (byName) return byName;

  if (/host|moderator|interviewer|হোস্ট|উপস্থাপক|المقدم/.test(lower)) {
    return speakers[0];
  }
  if (/guest|historian|scholar|অতিথি|ইতিহাসবিদ|الضيف/.test(lower)) {
    return speakers[1] ?? speakers[0];
  }
  return speakers[0];
}

function detectBRollMode(text: string): PodcastBRollMode {
  if (/\b(map|route|trade|border|river|city|coast|manuscript|library|scroll|মানচিত্র|গ্রন্থাগার|নদী|পাণ্ডুলিপি)\b/i.test(text)) {
    return 'archival_map';
  }
  if (/\b(courtyard|arch|mosque|hall|palace|astrolabe|architecture|dome|মসজিদ|প্রাসাদ|দরবার|স্থাপত্য)\b/i.test(text)) {
    return '3d_insert';
  }
  if (/\b(dawn|dusk|evening|caravan|market|scholar|scene|lantern|ভোর|সন্ধ্যা|বাজার|কাফেলা)\b/i.test(text)) {
    return '2.5d_card';
  }
  return 'none';
}

function splitIntoSubtitleCues(
  text: string,
  startSec: number,
  durationSec: number,
  turnId: string,
  maxWordsPerCue: number
): PodcastTurnSegment['subtitle_cues'] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const chunks: string[] = [];
  for (let i = 0; i < words.length; i += maxWordsPerCue) {
    chunks.push(words.slice(i, i + maxWordsPerCue).join(' '));
  }
  const perCue = durationSec / chunks.length;
  return chunks.map((chunk, idx) => ({
    cue_id: `${turnId}-SUB-${idx + 1}`,
    start_sec: Number((startSec + idx * perCue).toFixed(2)),
    end_sec: Number((startSec + (idx + 1) * perCue).toFixed(2)),
    text: chunk,
  }));
}

function parseDialogueTurns(
  script: string,
  speakers: PodcastSpeakerProfile[]
): Array<{ speaker: PodcastSpeakerProfile; text: string }> {
  const lines = script
    .split(/\n+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const turns: Array<{ speaker: PodcastSpeakerProfile; text: string }> = [];
  lines.forEach((line, idx) => {
    const match = SPEAKER_PREFIX_RE.exec(line);
    if (match) {
      turns.push({
        speaker: matchSpeaker(match[1], speakers),
        text: match[2].trim(),
      });
    } else {
      const assigned = speakers[idx % speakers.length] ?? speakers[0];
      turns.push({ speaker: assigned, text: line });
    }
  });

  if (turns.length === 0 && script.trim().length > 0) {
    turns.push({ speaker: speakers[0], text: script.trim() });
  }
  return turns;
}

/* ── Public Phase 03 Functions ── */

export interface CreatePodcastEpisodePlanOptions {
  title?: string;
  episodeNumber?: number;
  script: string;
  hostName?: string;
  guestNames?: string[];
  historicalPeriod?: string;
  outputFormat?: OutputFormat;
  fps?: 24 | 25 | 30 | 60;
  musicPolicy?: MusicPolicy;
  outputLanguage?: string;
}

export function createPodcastEpisodePlan(
  options: CreatePodcastEpisodePlanOptions
): PodcastEpisodePlanResult {
  const cleanScript = sanitizeText(options.script, 25_000);
  const sg = checkIslamicAndHistoricalSafeguards(cleanScript);
  const langPolicy = resolveLanguagePolicy(cleanScript, undefined, options.outputLanguage);
  const outputFormat: OutputFormat = options.outputFormat ?? '16:9';
  const fps: 24 | 25 | 30 | 60 = options.fps ?? 30;
  const res = RESOLUTION_BY_FORMAT[outputFormat];
  const musicPolicy: MusicPolicy = options.musicPolicy ?? 'minimal_acoustic';
  const period = sanitizeText(options.historicalPeriod ?? 'Period to verify from historical brief', 140);
  const title = sanitizeText(options.title?.trim() || 'HIWS Historical Podcast Episode', 140);
  const speakers = buildSpeakerProfiles(options.hostName, options.guestNames, period);

  if (sg.blocked) {
    return {
      schema_version: PODCAST_SCHEMA_VERSION,
      honest_notice: PODCAST_HONEST_NOTICE,
      episode_title: title,
      episode_number: options.episodeNumber,
      historical_period: period,
      output_format: outputFormat,
      resolution: { width: res.width, height: res.height },
      fps,
      music_policy: musicPolicy,
      total_duration_sec: 0,
      total_timestamp: '00:00',
      speakers: [],
      turns: [],
      chapter_markers: [],
      youtube_chapters_text: '',
      audio_mastering_spec: {
        sample_rate_hz: 48000,
        bit_depth: 24,
        integrated_lufs: -16,
        true_peak_dbtp: -1.0,
        noise_floor_dbfs: -60,
        high_pass_hz: 80,
        music_duck_db: musicPolicy === 'no_music' ? 0 : -20,
        music_policy: musicPolicy,
      },
      language_policy: langPolicy,
      safeguards: buildSafeguardSummary(sg),
      blocked: true,
      block_reason: sg.blockReason,
    };
  }

  const parsedTurns = parseDialogueTurns(cleanScript, speakers);
  const wpm = Math.max(95, langPolicy.targetWpm);
  const maxWordsPerCue = outputFormat === '9:16' ? 6 : 11;

  let cursorSec = 0;
  const turns: PodcastTurnSegment[] = parsedTurns.map((pt, idx) => {
    const words = countWords(pt.text);
    const durationSec = Math.max(4, Math.round((words / wpm) * 60 + 1.5));
    const startSec = cursorSec;
    const endSec = startSec + durationSec;
    cursorSec = endSec;

    const isFirst = idx === 0;
    const isLast = idx === parsedTurns.length - 1 && parsedTurns.length > 1;
    const bRollMode = isFirst || isLast ? 'none' : detectBRollMode(pt.text);
    const isQuestion = /[?？]/.test(pt.text);
    const isQuote = /\b(source|chronicle|ibn|quote|cited|reported|সূত্র|ইতিহাস গ্রন্থ|উদ্ধৃতি)\b/i.test(pt.text);

    const segmentType: PodcastTurnSegment['segment_type'] = isFirst
      ? 'intro'
      : isLast
        ? 'outro'
        : isQuestion
          ? 'question'
          : isQuote
            ? 'quote_citation'
            : bRollMode !== 'none'
              ? 'historical_aside'
              : 'explanation';

    const framingShot: PodcastFramingShot = isFirst
      ? 'wide_two_shot'
      : bRollMode !== 'none'
        ? 'b_roll_cutaway'
        : isLast
          ? 'wide_two_shot'
          : 'speaker_close_up';

    const cameraSlot: PodcastSpeakerProfile['camera_slot'] =
      framingShot === 'wide_two_shot' ? 'CAM-A-WIDE' : pt.speaker.camera_slot;

    const turnId = `TURN-${String(idx + 1).padStart(3, '0')}`;

    return {
      turn_id: turnId,
      order_index: idx,
      speaker_id: pt.speaker.speaker_id,
      speaker_name: pt.speaker.name,
      speaker_role: pt.speaker.role,
      segment_type: segmentType,
      text: pt.text,
      start_sec: startSec,
      end_sec: endSec,
      duration_sec: durationSec,
      start_timestamp: formatMmSs(startSec),
      end_timestamp: formatMmSs(endSec),
      framing_shot: framingShot,
      camera_slot: cameraSlot,
      b_roll_mode: bRollMode,
      b_roll_prompt:
        bRollMode === 'none'
          ? undefined
          : `Photorealistic ${bRollMode.replace('_', ' ')} cutaway (${outputFormat}), ${period}, matching spoken cue: "${pt.text.slice(0, 120)}". Artistic reconstruction labeled; never depict Prophet Muhammad ﷺ.`,
      subtitle_cues: splitIntoSubtitleCues(pt.text, startSec, durationSec, turnId, maxWordsPerCue),
      execution_state: 'spec_only',
    };
  });

  const chapterMarkers: PodcastChapterMarker[] = [];
  const step = turns.length <= 4 ? 1 : Math.max(1, Math.ceil(turns.length / 5));
  for (let i = 0; i < turns.length; i += step) {
    const t = turns[i];
    const rawHeadline = t.text.split(/[.!?।\n]/)[0]?.trim() || `Segment ${i + 1}`;
    const headline =
      rawHeadline.length <= 58
        ? rawHeadline
        : `${rawHeadline.slice(0, 58).replace(/\s+\S*$/, '').trim() || rawHeadline.slice(0, 58)}…`;
    chapterMarkers.push({
      chapter_id: `CH-${String(chapterMarkers.length + 1).padStart(2, '0')}`,
      order_index: chapterMarkers.length,
      start_sec: t.start_sec,
      timestamp: t.start_timestamp,
      title: i === 0 ? `Intro — ${headline}` : headline,
      summary: `${t.speaker_name} · ${t.segment_type.replace('_', ' ')}`,
    });
  }

  const youtubeChaptersText = chapterMarkers.map((c) => `${c.timestamp} ${c.title}`).join('\n');

  return {
    schema_version: PODCAST_SCHEMA_VERSION,
    honest_notice: PODCAST_HONEST_NOTICE,
    episode_title: title,
    episode_number: options.episodeNumber,
    historical_period: period,
    output_format: outputFormat,
    resolution: { width: res.width, height: res.height },
    fps,
    music_policy: musicPolicy,
    total_duration_sec: cursorSec,
    total_timestamp: formatMmSs(cursorSec),
    speakers,
    turns,
    chapter_markers: chapterMarkers,
    youtube_chapters_text: youtubeChaptersText,
    audio_mastering_spec: {
      sample_rate_hz: 48000,
      bit_depth: 24,
      integrated_lufs: -16,
      true_peak_dbtp: -1.0,
      noise_floor_dbfs: -60,
      high_pass_hz: 80,
      music_duck_db: musicPolicy === 'no_music' ? 0 : -20,
      music_policy: musicPolicy,
    },
    language_policy: langPolicy,
    safeguards: buildSafeguardSummary(sg),
    blocked: false,
  };
}

export interface GeneratePodcastVisualLayoutOptions {
  outputFormat?: OutputFormat;
  speakerCount?: number;
  enableWaveform?: boolean;
  waveformStyle?: WaveformStyle;
  enableLowerThirds?: boolean;
  languageHint?: string;
}

export function generatePodcastVisualLayout(
  options: GeneratePodcastVisualLayoutOptions = {}
): PodcastVisualLayoutResult {
  const outputFormat: OutputFormat = options.outputFormat ?? '16:9';
  const speakerCount = Math.max(1, Math.min(4, options.speakerCount ?? 2));
  const res = RESOLUTION_BY_FORMAT[outputFormat];
  const langPolicy = resolveLanguagePolicy(options.languageHint ?? 'Historical documentary podcast layout.');
  const rtlAware = langPolicy.outputLanguages.some((code) => code === 'ar' || code === 'ur' || code === 'fa' || code === 'he');
  const sg = checkIslamicAndHistoricalSafeguards(options.languageHint ?? '');

  const layoutArchetype: PodcastVisualLayoutResult['layout_archetype'] =
    speakerCount === 1
      ? 'centered_solo_frame'
      : outputFormat === '9:16'
        ? 'split_vertical_stack'
        : 'side_by_side_desk';

  const speakerZones: SafeZoneBox[] =
    speakerCount === 1
      ? [{ x_pct: 12, y_pct: 10, width_pct: 76, height_pct: 64, label: 'Primary Host Frame' }]
      : outputFormat === '9:16'
        ? [
            { x_pct: 6, y_pct: 6, width_pct: 88, height_pct: 32, label: 'Host (CAM-B)' },
            { x_pct: 6, y_pct: 40, width_pct: 88, height_pct: 32, label: 'Guest (CAM-C)' },
          ]
        : [
            { x_pct: 5, y_pct: 12, width_pct: 43, height_pct: 58, label: 'Host (CAM-B)' },
            { x_pct: 52, y_pct: 12, width_pct: 43, height_pct: 58, label: 'Guest (CAM-C)' },
          ];

  const waveformZone: SafeZoneBox =
    outputFormat === '9:16'
      ? { x_pct: 10, y_pct: 74, width_pct: 80, height_pct: 5, label: 'Audio Waveform Band' }
      : { x_pct: 32, y_pct: 74, width_pct: 36, height_pct: 6, label: 'Audio Waveform Band' };

  const lowerThirdZone: SafeZoneBox =
    outputFormat === '9:16'
      ? { x_pct: 8, y_pct: 63, width_pct: 66, height_pct: 8, label: 'Speaker Lower-Third' }
      : { x_pct: 5, y_pct: 73, width_pct: 25, height_pct: 9, label: 'Speaker Lower-Third' };

  const subtitleZone =
    outputFormat === '9:16'
      ? {
          x_pct: 8,
          y_pct: 80,
          width_pct: 84,
          height_pct: 10,
          label: 'Caption Safe Band (above 20% UI edge)',
          max_chars_per_line: 26,
          max_lines: 2,
          rtl_aware: rtlAware,
        }
      : {
          x_pct: 16,
          y_pct: 84,
          width_pct: 68,
          height_pct: 10,
          label: 'Lower Broadcast Title-Safe Caption Band',
          max_chars_per_line: 44,
          max_lines: 2,
          rtl_aware: rtlAware,
        };

  const bRollInsetZone: SafeZoneBox =
    outputFormat === '9:16'
      ? { x_pct: 8, y_pct: 14, width_pct: 84, height_pct: 46, label: 'Archival / 2.5D / 3D Cutaway Overlay' }
      : { x_pct: 14, y_pct: 10, width_pct: 72, height_pct: 60, label: 'Archival / 2.5D / 3D Cutaway Overlay' };

  return {
    schema_version: PODCAST_SCHEMA_VERSION,
    honest_notice: PODCAST_HONEST_NOTICE,
    output_format: outputFormat,
    resolution: { width: res.width, height: res.height },
    layout_archetype: layoutArchetype,
    lighting_plan: {
      key_kelvin: 4800,
      fill_kelvin: 4200,
      back_rim_kelvin: 3200,
      key_to_fill_ratio: '2:1 soft documentary wrap',
      notes: 'Avoid harsh specular hotspots on skin/glasses; preserve warm practical studio depth behind speakers.',
    },
    camera_rig_setup: [
      { camera_slot: 'CAM-A-WIDE', role: 'Master establishing two-shot', focal_length: '35mm spherical', aperture: 'f/4.0', framing_note: 'Keep horizon level; capture acoustic wooden backdrop.' },
      { camera_slot: 'CAM-B-HOST', role: 'Host medium close-up', focal_length: '50mm prime', aperture: 'f/2.8', framing_note: 'Place eyes on upper-third line; lead room right.' },
      { camera_slot: 'CAM-C-GUEST', role: 'Guest medium close-up', focal_length: '50mm prime', aperture: 'f/2.8', framing_note: 'Match lens height & Kelvin ratio; lead room left.' },
    ],
    waveform_visualizer: {
      enabled: options.enableWaveform ?? true,
      style: options.waveformStyle ?? 'minimal_bars',
      accent_hex: '#c9a255',
      background_hex: 'rgba(20, 20, 17, 0.72)',
      bar_count: outputFormat === '9:16' ? 28 : 48,
      smoothing: 0.72,
      zone: waveformZone,
    },
    lower_third_spec: {
      enabled: options.enableLowerThirds ?? true,
      display_duration_sec: 5,
      font_family_display: 'Cormorant Garamond',
      font_family_body: 'Plus Jakarta Sans',
      zone: lowerThirdZone,
      animation_note: 'Subtle 200ms opacity/translateY ease; zero flashing or bouncing.',
    },
    subtitle_zone: subtitleZone,
    speaker_zones: speakerZones,
    b_roll_inset_zone: bRollInsetZone,
    palette: {
      background_hex: '#11110f',
      surface_hex: '#181814',
      accent_hex: '#c9a255',
      text_hex: '#ece4d0',
      muted_hex: '#847b68',
    },
    language_policy: langPolicy,
    safeguards: buildSafeguardSummary(sg),
    blocked: sg.blocked,
    block_reason: sg.blockReason,
  };
}
