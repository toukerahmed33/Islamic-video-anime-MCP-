/**
 * HIWS Motion Studio — Phase 07 End-to-End Quality Control Gates.
 *
 * Pure runtime-agnostic TypeScript with ZERO `node:*` imports.
 * Shared seamlessly by Cloudflare Workers, Node.js Express, stdio, and the React SPA.
 *
 * Implements two automated gates:
 * - Pre-render (`VALIDATING`): blocks unsafe depictions, fabricated quotes, path-traversal IDs,
 *   duplicate shot IDs, invalid durations, and broken Bible references BEFORE queuing costly renders.
 * - Post-render (`QUALITY_CHECK`): enforces ALL pre-render checks PLUS hard-blocks any asset
 *   missing verified rendered bytes (`size_bytes > 0`), valid 64-hex SHA-256 checksums,
 *   severe audio clipping/LUFS drift, or extreme subtitle timing corruption BEFORE `COMPLETED`.
 */
import type {
  AssetExecutionState,
  IslamicSafeguardSummary,
} from '../../../src/types/motionStudio';
import { checkIslamicAndHistoricalSafeguards, sanitizeText } from './safeguards';

export const QC_GATE_SCHEMA_VERSION = '1.0.0';

export const QC_GATE_HONEST_NOTICE =
  'Automated deterministic QC gate only — verifies supplied scripts, manifests, metrics, and checksum strings. It does NOT decode video frames or run audio DSP inside Cloudflare Workers or the browser.';

export type QcGateStage = 'VALIDATING' | 'QUALITY_CHECK';
export type QcCheckStatus = 'pass' | 'warn' | 'fail' | 'blocked';
export type QcSeverity = 'blocker' | 'warning' | 'info';
export type QcCheckCategory =
  | 'islamic_safeguards'
  | 'historical_integrity'
  | 'continuity'
  | 'audio_loudness'
  | 'subtitle_sync'
  | 'media_integrity';

export interface QcCheckItem {
  check_id: string;
  category: QcCheckCategory;
  label: string;
  status: QcCheckStatus;
  severity: QcSeverity;
  message: string;
  remediation?: string;
}

export interface QcShotRef {
  shot_id: string;
  scene_id?: string;
  duration_sec: number;
  character_ids?: string[];
  environment_id?: string;
  visual_description?: string;
  generation_prompt?: string;
}

export interface QcAudioMetrics {
  target_lufs?: -14 | -16;
  integrated_lufs?: number;
  true_peak_dbtp?: number;
}

export interface QcSubtitleCue {
  cue_id: string;
  start_sec: number;
  end_sec: number;
  text: string;
}

export interface QcAssetRef {
  asset_id: string;
  kind: 'video_clip' | 'mixed_audio_master' | 'voice_track' | 'subtitle_track' | 'final_master';
  execution_state: AssetExecutionState;
  size_bytes?: number;
  checksum_sha256?: string;
}

export interface RunProductionQcGateInput {
  project_id?: string;
  title?: string;
  stage: QcGateStage;
  period?: string;
  script?: string;
  dialogue?: string;
  artistic_reconstruction_labeled?: boolean;
  dramatized_dialogue_labeled?: boolean;
  known_character_ids?: string[];
  known_environment_ids?: string[];
  shots?: QcShotRef[];
  assets?: QcAssetRef[];
  audio_metrics?: QcAudioMetrics;
  subtitle_cues?: QcSubtitleCue[];
  expected_duration_sec?: number;
}

export interface ProductionQcGateResult {
  gate_id: string;
  schema_version: string;
  honest_notice: string;
  stage: QcGateStage;
  project_id: string;
  title: string;
  overall_status: 'PASS' | 'PASS_WITH_WARNINGS' | 'BLOCKED';
  can_advance_to_render: boolean;
  can_advance_to_completed: boolean;
  score_0_to_100: number;
  summary: {
    total_checks: number;
    passed: number;
    warnings: number;
    failed: number;
    blocked: number;
  };
  checks: QcCheckItem[];
  blocking_reasons: string[];
  recommended_fixes: string[];
  safeguards: IslamicSafeguardSummary;
}

const MIXED_PERIOD_RULES: Array<{ a: string; b: string; label: string; fix: string }> = [
  {
    a: 'hijaz',
    b: 'ottoman',
    label: '7th-century Hijaz mixed with Ottoman period motifs',
    fix: 'Separate early Hijazi scenes from later Ottoman architecture so domes/minarets do not bleed across eras.',
  },
  {
    a: 'cordoba',
    b: 'alhambra',
    label: '10th-century Caliphal Cordoba mixed with 14th-century Nasrid Alhambra',
    fix: 'Lock each scene strictly to either Caliphal Cordoba (10th c.) or Nasrid Granada (14th c.).',
  },
  {
    a: 'abbasid',
    b: 'mughal',
    label: 'Abbasid Baghdad mixed with Mughal architectural period cues',
    fix: 'Keep Abbasid brick/stucco geometry separate from later Mughal marble/pietra dura scenes.',
  },
  {
    a: 'umayyad',
    b: 'ottoman',
    label: 'Umayyad period cues mixed with Ottoman era details',
    fix: 'Assign distinct Environment Bibles per era so masonry and costume silhouettes stay historically separated.',
  },
];

function isSafeOpaqueAssetId(id: string): boolean {
  const trimmed = id.trim();
  if (trimmed.length < 2 || trimmed.length > 100) return false;
  if (trimmed.includes('..') || trimmed.includes('/') || trimmed.includes('\\') || trimmed.includes('\0')) {
    return false;
  }
  return /^[A-Za-z0-9._:-]+$/.test(trimmed);
}

function hasValidSha256(hash: unknown): boolean {
  return typeof hash === 'string' && /^[a-fA-F0-9]{64}$/.test(hash);
}

export function runProductionQcGate(input: RunProductionQcGateInput): ProductionQcGateResult {
  const stage: QcGateStage = input.stage === 'QUALITY_CHECK' ? 'QUALITY_CHECK' : 'VALIDATING';
  const projectId = sanitizeText(input.project_id?.trim() || 'HIWS-LOCAL', 80);
  const title = sanitizeText(input.title?.trim() || 'HIWS Production QC Gate', 140);
  const gateId = `QC-${stage === 'QUALITY_CHECK' ? 'POST' : 'PRE'}-${projectId.replace(/[^A-Za-z0-9]/g, '').slice(0, 10) || 'HIWS'}`;

  const checks: QcCheckItem[] = [];
  const addCheck = (item: Omit<QcCheckItem, 'check_id'>) => {
    checks.push({
      check_id: `CHK-${String(checks.length + 1).padStart(2, '0')}`,
      ...item,
    });
  };

  const shots = input.shots ?? [];
  const assets = input.assets ?? [];
  const subtitleCues = input.subtitle_cues ?? [];
  const knownCharSet = new Set((input.known_character_ids ?? []).map((id) => id.trim()));
  const knownEnvSet = new Set((input.known_environment_ids ?? []).map((id) => id.trim()));

  const combinedText = [
    title,
    input.period ?? '',
    input.script ?? '',
    input.dialogue ?? '',
    ...shots.map((s) => `${s.visual_description ?? ''}\n${s.generation_prompt ?? ''}`),
    ...subtitleCues.map((c) => c.text),
  ]
    .filter(Boolean)
    .join('\n');

  // 1. Islamic Visual Safeguards
  const sg = checkIslamicAndHistoricalSafeguards(combinedText);
  if (sg.blocked) {
    addCheck({
      category: 'islamic_safeguards',
      label: 'Prophet Muhammad ﷺ Visual & Quote Safeguard',
      status: 'blocked',
      severity: 'blocker',
      message: sg.blockReason ?? 'Prohibited visual depiction or fabricated quote detected.',
      remediation: 'Remove all visual depiction or fabricated quotation references to Prophet Muhammad ﷺ immediately.',
    });
  } else {
    addCheck({
      category: 'islamic_safeguards',
      label: 'Prophet Muhammad ﷺ Visual & Quote Safeguard',
      status: 'pass',
      severity: 'blocker',
      message: 'No prohibited visual depiction or fabricated quotation requests detected.',
    });
  }

  const sensitivityWarnings = sg.warnings.filter(
    (w) => /prophet|hadith|ijma/i.test(w) && !sg.blocked
  );
  if (sensitivityWarnings.length > 0) {
    addCheck({
      category: 'islamic_safeguards',
      label: 'Hadith / Scholarly Sensitivity Audit',
      status: 'warn',
      severity: 'warning',
      message: sensitivityWarnings.join(' '),
      remediation: 'Verify all religious references and grading against recognized classical or academic sources.',
    });
  }

  if (input.artistic_reconstruction_labeled === false || input.dramatized_dialogue_labeled === false) {
    addCheck({
      category: 'islamic_safeguards',
      label: 'Reconstruction & Dramatization Disclosure',
      status: 'warn',
      severity: 'warning',
      message: 'Artistic reconstruction or dramatized dialogue disclosure is not explicitly marked.',
      remediation: 'Enable on-screen/metadata labels distinguishing verified history from artistic reconstruction.',
    });
  } else {
    addCheck({
      category: 'islamic_safeguards',
      label: 'Reconstruction & Dramatization Disclosure',
      status: 'pass',
      severity: 'info',
      message: 'Artistic reconstruction and dramatized dialogue labeling enabled.',
    });
  }

  // 2. Historical Integrity & Period Separation
  const anachronismWarnings = sg.warnings.filter((w) => /anachronism/i.test(w));
  if (anachronismWarnings.length > 0) {
    addCheck({
      category: 'historical_integrity',
      label: 'Modern Anachronism Scan',
      status: 'warn',
      severity: 'warning',
      message: anachronismWarnings.join(' '),
      remediation: 'Replace modern objects/materials with historically verified period alternatives.',
    });
  } else {
    addCheck({
      category: 'historical_integrity',
      label: 'Modern Anachronism Scan',
      status: 'pass',
      severity: 'info',
      message: 'No modern anachronism terms detected across supplied text and prompts.',
    });
  }

  const lower = combinedText.toLowerCase();
  const periodHits = MIXED_PERIOD_RULES.filter((r) => lower.includes(r.a) && lower.includes(r.b));
  if (periodHits.length > 0) {
    for (const hit of periodHits) {
      addCheck({
        category: 'historical_integrity',
        label: 'Period Separation Check',
        status: 'warn',
        severity: 'warning',
        message: `Mixed period risk: ${hit.label}.`,
        remediation: hit.fix,
      });
    }
  } else {
    addCheck({
      category: 'historical_integrity',
      label: 'Period Separation Check',
      status: 'pass',
      severity: 'info',
      message: input.period?.trim()
        ? `Locked to period context "${sanitizeText(input.period.trim(), 80)}" with no conflicting era bleed detected.`
        : 'No conflicting historical era mixtures detected.',
    });
  }

  // 3. Continuity & Referential Integrity
  if (shots.length > 0) {
    const seenIds = new Set<string>();
    const dupIds: string[] = [];
    const badDurations: string[] = [];
    const danglingChars: string[] = [];
    const danglingEnvs: string[] = [];

    for (const shot of shots) {
      if (seenIds.has(shot.shot_id)) {
        dupIds.push(shot.shot_id);
      } else {
        seenIds.add(shot.shot_id);
      }
      if (!Number.isFinite(shot.duration_sec) || shot.duration_sec <= 0 || shot.duration_sec > 600) {
        badDurations.push(`${shot.shot_id}(${shot.duration_sec}s)`);
      }
      if (knownCharSet.size > 0 && shot.character_ids) {
        for (const cid of shot.character_ids) {
          if (!knownCharSet.has(cid)) danglingChars.push(`${shot.shot_id}:${cid}`);
        }
      }
      if (knownEnvSet.size > 0 && shot.environment_id && !knownEnvSet.has(shot.environment_id)) {
        danglingEnvs.push(`${shot.shot_id}:${shot.environment_id}`);
      }
    }

    if (dupIds.length > 0) {
      addCheck({
        category: 'continuity',
        label: 'Unique Shot ID Integrity',
        status: 'fail',
        severity: 'blocker',
        message: `Duplicate shot ID(s) detected: ${Array.from(new Set(dupIds)).join(', ')}.`,
        remediation: 'Assign strictly unique shot IDs across the entire project timeline.',
      });
    } else {
      addCheck({
        category: 'continuity',
        label: 'Unique Shot ID Integrity',
        status: 'pass',
        severity: 'blocker',
        message: `All ${shots.length} shot IDs are unique.`,
      });
    }

    if (badDurations.length > 0) {
      addCheck({
        category: 'continuity',
        label: 'Shot Duration Bounds',
        status: 'fail',
        severity: 'blocker',
        message: `Invalid shot duration(s): ${badDurations.join(', ')}. Must be between 0.1s and 600s.`,
        remediation: 'Correct invalid shot durations before timeline assembly or rendering.',
      });
    } else {
      addCheck({
        category: 'continuity',
        label: 'Shot Duration Bounds',
        status: 'pass',
        severity: 'blocker',
        message: 'All shot durations fall within valid documentary bounds (0.1s–600s).',
      });
    }

    if (danglingChars.length > 0 || danglingEnvs.length > 0) {
      addCheck({
        category: 'continuity',
        label: 'Bible Reference Continuity',
        status: 'fail',
        severity: 'blocker',
        message: [
          danglingChars.length > 0 ? `Unregistered character ref(s): ${danglingChars.join(', ')}` : '',
          danglingEnvs.length > 0 ? `Unregistered environment ref(s): ${danglingEnvs.join(', ')}` : '',
        ]
          .filter(Boolean)
          .join(' | '),
        remediation: 'Register missing characters/environments in the project Bible or update shot references.',
      });
    } else if (shots.length >= 2 && knownCharSet.size === 0 && knownEnvSet.size === 0) {
      addCheck({
        category: 'continuity',
        label: 'Bible Reference Continuity',
        status: 'warn',
        severity: 'warning',
        message: 'Multiple shots supplied without Character or Environment Bible IDs to enforce continuity.',
        remediation: 'Supply known_character_ids and known_environment_ids from the production blueprint.',
      });
    } else {
      addCheck({
        category: 'continuity',
        label: 'Bible Reference Continuity',
        status: 'pass',
        severity: 'blocker',
        message: 'All supplied shot character and environment references resolve cleanly.',
      });
    }
  } else {
    addCheck({
      category: 'continuity',
      label: 'Shot List Coverage',
      status: 'warn',
      severity: 'warning',
      message: 'No shots supplied to continuity gate.',
      remediation: 'Attach blueprint shots to verify unique IDs, durations, and Bible consistency.',
    });
  }

  // 4. Audio Loudness & True-Peak Clipping
  const audio = input.audio_metrics;
  const targetLufs = audio?.target_lufs === -14 ? -14 : -16;
  if (audio && typeof audio.integrated_lufs === 'number') {
    const drift = Math.abs(audio.integrated_lufs - targetLufs);
    if (drift <= 1.0) {
      addCheck({
        category: 'audio_loudness',
        label: 'Integrated Loudness (EBU R128)',
        status: 'pass',
        severity: 'blocker',
        message: `Measured ${audio.integrated_lufs.toFixed(1)} LUFS matches ${targetLufs} LUFS target (drift ${drift.toFixed(1)} LU).`,
      });
    } else if (drift <= 2.0) {
      addCheck({
        category: 'audio_loudness',
        label: 'Integrated Loudness (EBU R128)',
        status: 'warn',
        severity: 'warning',
        message: `Measured ${audio.integrated_lufs.toFixed(1)} LUFS drifts ${drift.toFixed(1)} LU from ${targetLufs} LUFS target.`,
        remediation: `Re-run two-pass ffmpeg_loudnorm_lufs targeting ${targetLufs} LUFS.`,
      });
    } else {
      addCheck({
        category: 'audio_loudness',
        label: 'Integrated Loudness (EBU R128)',
        status: 'fail',
        severity: 'blocker',
        message: `Measured ${audio.integrated_lufs.toFixed(1)} LUFS exceeds ±2.0 LU tolerance against ${targetLufs} LUFS target.`,
        remediation: `Block master delivery and normalize audio stem to ${targetLufs} LUFS (-1.0 dBTP).`,
      });
    }
  } else {
    addCheck({
      category: 'audio_loudness',
      label: 'Integrated Loudness (EBU R128)',
      status: stage === 'QUALITY_CHECK' ? 'warn' : 'pass',
      severity: 'warning',
      message:
        stage === 'QUALITY_CHECK'
          ? 'No integrated LUFS measurement supplied for post-render QUALITY_CHECK.'
          : `Pre-render target locked at ${targetLufs} LUFS; loudness measurement runs after audio mix rendering.`,
      remediation: stage === 'QUALITY_CHECK' ? 'Attach FFmpeg loudnorm probe metrics before marking master complete.' : undefined,
    });
  }

  if (audio && typeof audio.true_peak_dbtp === 'number') {
    if (audio.true_peak_dbtp <= -1.0) {
      addCheck({
        category: 'audio_loudness',
        label: 'True-Peak Clipping Guard',
        status: 'pass',
        severity: 'blocker',
        message: `True peak ${audio.true_peak_dbtp.toFixed(1)} dBTP safely below -1.0 dBTP ceiling.`,
      });
    } else if (audio.true_peak_dbtp <= -0.2) {
      addCheck({
        category: 'audio_loudness',
        label: 'True-Peak Clipping Guard',
        status: 'warn',
        severity: 'warning',
        message: `True peak ${audio.true_peak_dbtp.toFixed(1)} dBTP exceeds -1.0 dBTP streaming headroom.`,
        remediation: 'Apply true-peak limiter at -1.0 dBTP to avoid lossy AAC inter-sample clipping.',
      });
    } else {
      addCheck({
        category: 'audio_loudness',
        label: 'True-Peak Clipping Guard',
        status: 'fail',
        severity: 'blocker',
        message: `Digital clipping detected: true peak ${audio.true_peak_dbtp.toFixed(1)} dBTP exceeds -0.2 dBTP limit.`,
        remediation: 'Re-mix master stem and engage a brickwall true-peak limiter at -1.0 dBTP.',
      });
    }
  }

  // 5. Subtitle Sync & RTL Safety
  if (subtitleCues.length > 0) {
    const invertedCues: string[] = [];
    const overlappingCues: string[] = [];
    const fastCues: string[] = [];
    let hasRtl = false;
    let maxEnd = 0;

    const sorted = [...subtitleCues].sort((a, b) => a.start_sec - b.start_sec);
    for (let i = 0; i < sorted.length; i++) {
      const cue = sorted[i];
      const dur = cue.end_sec - cue.start_sec;
      if (dur <= 0) {
        invertedCues.push(cue.cue_id);
      } else {
        const cps = cue.text.trim().length / dur;
        if (cps > 24) fastCues.push(`${cue.cue_id}(${cps.toFixed(0)}cps)`);
      }
      if (i > 0 && cue.start_sec < sorted[i - 1].end_sec - 0.01) {
        overlappingCues.push(`${sorted[i - 1].cue_id}↔${cue.cue_id}`);
      }
      if (/[\u0600-\u06FF\u0590-\u05FF]/.test(cue.text)) hasRtl = true;
      if (cue.end_sec > maxEnd) maxEnd = cue.end_sec;
    }

    if (invertedCues.length > 0) {
      addCheck({
        category: 'subtitle_sync',
        label: 'Subtitle Timing Monotonicity',
        status: 'fail',
        severity: 'blocker',
        message: `Inverted or zero-length subtitle cue(s): ${invertedCues.join(', ')}.`,
        remediation: 'Fix end_sec > start_sec on all affected subtitle cues.',
      });
    } else if (overlappingCues.length > 0 || fastCues.length > 0) {
      addCheck({
        category: 'subtitle_sync',
        label: 'Subtitle Pacing & Overlap',
        status: 'warn',
        severity: 'warning',
        message: [
          overlappingCues.length > 0 ? `Overlapping cues: ${overlappingCues.join(', ')}` : '',
          fastCues.length > 0 ? `Fast reading speed (>24 cps): ${fastCues.join(', ')}` : '',
        ]
          .filter(Boolean)
          .join(' | '),
        remediation: 'Tighten cue phrasing or adjust timecodes for clean documentary legibility.',
      });
    } else {
      addCheck({
        category: 'subtitle_sync',
        label: 'Subtitle Timing & Readability',
        status: 'pass',
        severity: 'info',
        message: `All ${subtitleCues.length} subtitle cue(s) pass monotonic timing and reading speed checks${hasRtl ? ' (RTL shaping required)' : ''}.`,
      });
    }

    if (typeof input.expected_duration_sec === 'number' && input.expected_duration_sec > 0) {
      const drift = maxEnd - input.expected_duration_sec;
      if (drift > 5) {
        addCheck({
          category: 'subtitle_sync',
          label: 'Subtitle Timeline Drift',
          status: 'fail',
          severity: 'blocker',
          message: `Subtitles extend ${drift.toFixed(1)}s past expected video runtime (${input.expected_duration_sec}s).`,
          remediation: 'Re-align subtitle timecodes to final mixed master duration.',
        });
      } else if (drift > 1.5) {
        addCheck({
          category: 'subtitle_sync',
          label: 'Subtitle Timeline Drift',
          status: 'warn',
          severity: 'warning',
          message: `Subtitles extend ${drift.toFixed(1)}s beyond expected runtime.`,
          remediation: 'Trim trailing subtitle cue to match video tail.',
        });
      }
    }
  } else {
    addCheck({
      category: 'subtitle_sync',
      label: 'Subtitle Sync Check',
      status: 'pass',
      severity: 'info',
      message: 'No subtitle cues supplied — sync check skipped.',
    });
  }

  // 6. Media Integrity & SHA-256 Verification
  const unsafeAssetIds = assets.filter((a) => !isSafeOpaqueAssetId(a.asset_id)).map((a) => a.asset_id);
  if (unsafeAssetIds.length > 0) {
    addCheck({
      category: 'media_integrity',
      label: 'Asset ID Path Safety',
      status: 'blocked',
      severity: 'blocker',
      message: `Unsafe/path-traversal asset ID(s) rejected: ${unsafeAssetIds.join(', ')}.`,
      remediation: 'Replace file paths with opaque alphanumeric asset IDs containing no "..", "/", or "\\".',
    });
  } else if (assets.length > 0) {
    addCheck({
      category: 'media_integrity',
      label: 'Asset ID Path Safety',
      status: 'pass',
      severity: 'blocker',
      message: `All ${assets.length} asset ID(s) pass opaque identifier validation.`,
    });
  }

  if (stage === 'QUALITY_CHECK') {
    if (assets.length === 0) {
      addCheck({
        category: 'media_integrity',
        label: 'Post-Render Bytes & SHA-256 Gate',
        status: 'fail',
        severity: 'blocker',
        message: 'Post-render QUALITY_CHECK requires at least one rendered asset with verified bytes and SHA-256 checksum.',
        remediation: 'Submit rendered assets from the external Render Agent before running QUALITY_CHECK.',
      });
    } else {
      const badAssets = assets
        .filter(
          (a) =>
            (a.execution_state !== 'rendered' && a.execution_state !== 'verified_master') ||
            typeof a.size_bytes !== 'number' ||
            a.size_bytes <= 0 ||
            !hasValidSha256(a.checksum_sha256)
        )
        .map((a) => a.asset_id);

      if (badAssets.length > 0) {
        addCheck({
          category: 'media_integrity',
          label: 'Post-Render Bytes & SHA-256 Gate',
          status: 'fail',
          severity: 'blocker',
          message: `Cannot advance to COMPLETED — unrendered or unverified asset(s): ${badAssets.join(', ')}.`,
          remediation: 'Ensure every asset has execution_state rendered/verified_master, size_bytes > 0, and a valid 64-hex SHA-256 checksum.',
        });
      } else {
        addCheck({
          category: 'media_integrity',
          label: 'Post-Render Bytes & SHA-256 Gate',
          status: 'pass',
          severity: 'blocker',
          message: `All ${assets.length} asset(s) passed rendered state, positive byte count, and 64-hex SHA-256 checks.`,
        });
      }
    }
  } else {
    const planningOnlyCount = assets.filter(
      (a) => a.execution_state === 'prompt_only' || a.execution_state === 'spec_only'
    ).length;
    addCheck({
      category: 'media_integrity',
      label: 'Pre-Render Asset State Notice',
      status: 'pass',
      severity: 'info',
      message:
        assets.length === 0
          ? 'Pre-render VALIDATING stage: media byte/SHA-256 checks deferred until post-render QUALITY_CHECK.'
          : `${planningOnlyCount} of ${assets.length} asset(s) are prompt_only/spec_only (permitted in VALIDATING; hard-blocked in QUALITY_CHECK).`,
    });
  }

  // Tally & Score
  const passed = checks.filter((c) => c.status === 'pass').length;
  const warnings = checks.filter((c) => c.status === 'warn').length;
  const failed = checks.filter((c) => c.status === 'fail').length;
  const blocked = checks.filter((c) => c.status === 'blocked').length;

  const blockerFailures = checks.filter(
    (c) => c.severity === 'blocker' && (c.status === 'fail' || c.status === 'blocked')
  );
  const blockingReasons = blockerFailures.map((c) => c.message);
  const recommendedFixes = Array.from(
    new Set(
      checks
        .filter((c) => c.status !== 'pass' && c.remediation)
        .map((c) => c.remediation as string)
    )
  );

  const score = Math.max(0, Math.min(100, 100 - blockerFailures.length * 25 - warnings * 7));
  const overallStatus: ProductionQcGateResult['overall_status'] =
    blockerFailures.length > 0
      ? 'BLOCKED'
      : warnings > 0
        ? 'PASS_WITH_WARNINGS'
        : 'PASS';

  const safeguards: IslamicSafeguardSummary = {
    prophetDepictionBlocked: sg.blocked,
    artisticReconstructionLabeled: input.artistic_reconstruction_labeled !== false,
    dramatizedDialogueLabeled: input.dramatized_dialogue_labeled !== false,
    warnings: sg.warnings,
    blockers: sg.blocked ? [sg.blockReason ?? 'Blocked by HIWS Islamic Visual Safeguard.'] : [],
  };

  return {
    gate_id: gateId,
    schema_version: QC_GATE_SCHEMA_VERSION,
    honest_notice: QC_GATE_HONEST_NOTICE,
    stage,
    project_id: projectId,
    title,
    overall_status: overallStatus,
    can_advance_to_render: stage === 'VALIDATING' && blockerFailures.length === 0,
    can_advance_to_completed: stage === 'QUALITY_CHECK' && blockerFailures.length === 0,
    score_0_to_100: score,
    summary: {
      total_checks: checks.length,
      passed,
      warnings,
      failed,
      blocked,
    },
    checks,
    blocking_reasons: blockingReasons,
    recommended_fixes: recommendedFixes,
    safeguards,
  };
}
