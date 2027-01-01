/**
 * HIWS Motion Studio — Phase 06 Post Production & Multi-Aspect Delivery Pipeline.
 *
 * Pure runtime-agnostic TypeScript with ZERO `node:*` imports.
 * Shared seamlessly by Cloudflare Workers, Node.js Express, stdio, and the React SPA.
 *
 * Generates ordered, allowlisted FFmpeg RenderJob specifications covering:
 * - Clip concatenation (`ffmpeg_concat_clips`)
 * - Two-pass EBU R128 loudness normalization (`ffmpeg_loudnorm_lufs`, -14 / -16 LUFS)
 * - Audio/video muxing (`ffmpeg_mux_audio_video`)
 * - Optional subtitle burn-in (`ffmpeg_burn_subtitles`)
 * - Optional waveform extraction (`ffmpeg_extract_waveform`)
 * - Thumbnail extraction (`ffmpeg_generate_thumbnail`)
 * - Per-aspect H.264 delivery transcodes (`16:9`, `9:16`, `1:1`)
 *
 * Security & honesty invariants:
 * - Rejects any missing or non-rendered upstream asset unless `preview_spec_only: true`.
 * - Never emits raw CLI shell strings; only `ALLOWLISTED_RENDER_OPERATIONS` + typed params.
 * - Rejects path-traversal/absolute asset IDs (`..`, `/`, `\`, null bytes).
 * - Never claims an assembly manifest is a rendered MP4 master (`spec_only` until agent bytes exist).
 */
import type {
  AllowlistedRenderOperation,
  AssetExecutionState,
  IslamicSafeguardSummary,
  OutputFormat,
} from '../../../src/types/motionStudio';
import { RESOLUTION_BY_FORMAT } from './productionIntelligence';
import { checkIslamicAndHistoricalSafeguards, sanitizeText } from './safeguards';

export const POST_PRODUCTION_SCHEMA_VERSION = '1.0.0';

export const POST_PRODUCTION_HONEST_NOTICE =
  'Post-production assembly manifest only — NO MP4, waveform, or thumbnail has been rendered inside Cloudflare Workers or the browser. All upstream clips must carry verified rendered bytes and SHA-256 checksums before an external FFmpeg Render Agent runs these allowlisted steps.';

export type LoudnessTargetLufs = -14 | -16;

export interface UpstreamAssetRef {
  asset_id: string;
  kind: 'video_clip' | 'mixed_audio_master' | 'voice_track' | 'subtitle_track';
  execution_state: AssetExecutionState;
  duration_sec?: number;
  checksum_sha256?: string;
  size_bytes?: number;
}

export interface AssemblyJobStep {
  step_id: string;
  order_index: number;
  operation: Extract<
    AllowlistedRenderOperation,
    | 'ffmpeg_concat_clips'
    | 'ffmpeg_loudnorm_lufs'
    | 'ffmpeg_mux_audio_video'
    | 'ffmpeg_burn_subtitles'
    | 'ffmpeg_extract_waveform'
    | 'ffmpeg_generate_thumbnail'
    | 'ffmpeg_transcode_h264'
  >;
  adapter_id: 'ffmpeg-local-agent';
  depends_on_step_ids: string[];
  target_format?: OutputFormat;
  input_asset_ids: string[];
  parameters: Record<string, string | number | boolean>;
  summary: string;
  execution_state: 'spec_only' | 'ready_for_agent';
}

export interface DeliveryTargetSpec {
  format: OutputFormat;
  label: string;
  width_px: number;
  height_px: number;
  fps: 24 | 25 | 30 | 60;
  video_codec: 'h264_high_profile';
  pixel_format: 'yuv420p';
  target_video_bitrate_kbps: number;
  audio_codec: 'aac_lc';
  audio_sample_rate_hz: 48000;
  audio_bitrate_kbps: 192;
  target_lufs: LoudnessTargetLufs;
  true_peak_dbtp: -1.0;
  container: 'mp4_faststart';
  execution_state: 'not_rendered';
}

export interface PostProductionPackageResult {
  ok: boolean;
  schema_version: string;
  honest_notice: string;
  package_id: string;
  project_id: string;
  title: string;
  preview_spec_only: boolean;
  target_lufs: LoudnessTargetLufs;
  fps: 24 | 25 | 30 | 60;
  assembly_steps: AssemblyJobStep[];
  delivery_matrix: DeliveryTargetSpec[];
  upstream_summary: {
    video_clips_count: number;
    audio_assets_count: number;
    has_subtitle_track: boolean;
    rejected_asset_ids: string[];
  };
  safeguards: IslamicSafeguardSummary;
  error_code?: 'SAFEGUARD_BLOCKED' | 'MISSING_UPSTREAM_ASSETS' | 'UNRENDERED_UPSTREAM_ASSET' | 'INVALID_ASSET_ID';
  error_message?: string;
}

export interface AssemblePostProductionInput {
  project_id?: string;
  title?: string;
  upstream_assets: UpstreamAssetRef[];
  delivery_formats?: OutputFormat[];
  target_lufs?: LoudnessTargetLufs;
  fps?: 24 | 25 | 30 | 60;
  burn_subtitles?: boolean;
  extract_waveform?: boolean;
  generate_thumbnail?: boolean;
  rtl_subtitles?: boolean;
  preview_spec_only?: boolean;
}

function isSafeOpaqueAssetId(id: string): boolean {
  const trimmed = id.trim();
  if (trimmed.length < 2 || trimmed.length > 100) return false;
  if (trimmed.includes('..') || trimmed.includes('/') || trimmed.includes('\\') || trimmed.includes('\0')) {
    return false;
  }
  return /^[A-Za-z0-9._:-]+$/.test(trimmed);
}

function isVerifiedRenderedAsset(asset: UpstreamAssetRef): boolean {
  if (asset.execution_state !== 'rendered' && asset.execution_state !== 'verified_master') {
    return false;
  }
  if (typeof asset.size_bytes !== 'number' || asset.size_bytes <= 0) {
    return false;
  }
  if (typeof asset.checksum_sha256 !== 'string' || !/^[a-fA-F0-9]{64}$/.test(asset.checksum_sha256)) {
    return false;
  }
  return true;
}

function buildDeliveryTargetSpec(
  format: OutputFormat,
  fps: 24 | 25 | 30 | 60,
  targetLufs: LoudnessTargetLufs
): DeliveryTargetSpec {
  const res = RESOLUTION_BY_FORMAT[format];
  const label =
    format === '16:9'
      ? 'YouTube / Documentary Master (16:9)'
      : format === '9:16'
        ? 'Vertical Reel / Short Master (9:16)'
        : 'Square Social Feed Master (1:1)';

  const bitrateKbps = format === '16:9' ? 12_000 : format === '9:16' ? 9_000 : 8_000;

  return {
    format,
    label,
    width_px: res.width,
    height_px: res.height,
    fps,
    video_codec: 'h264_high_profile',
    pixel_format: 'yuv420p',
    target_video_bitrate_kbps: bitrateKbps,
    audio_codec: 'aac_lc',
    audio_sample_rate_hz: 48000,
    audio_bitrate_kbps: 192,
    target_lufs: targetLufs,
    true_peak_dbtp: -1.0,
    container: 'mp4_faststart',
    execution_state: 'not_rendered',
  };
}

export function assemblePostProductionPackage(
  input: AssemblePostProductionInput
): PostProductionPackageResult {
  const title = sanitizeText(input.title?.trim() || 'HIWS Post-Production Delivery Package', 140);
  const projectId = sanitizeText(input.project_id?.trim() || 'HIWS-LOCAL', 80);
  const previewOnly = Boolean(input.preview_spec_only);
  const targetLufs: LoudnessTargetLufs = input.target_lufs === -14 ? -14 : -16;
  const fps: 24 | 25 | 30 | 60 = input.fps ?? 24;
  const deliveryFormats: OutputFormat[] =
    input.delivery_formats && input.delivery_formats.length > 0
      ? Array.from(new Set(input.delivery_formats))
      : ['16:9'];
  const packageId = `PKG-${projectId.replace(/[^A-Za-z0-9]/g, '').slice(0, 12) || 'HIWS'}-${deliveryFormats.length}F`;

  const sg = checkIslamicAndHistoricalSafeguards(title);
  const safeguards: IslamicSafeguardSummary = {
    prophetDepictionBlocked: sg.blocked,
    artisticReconstructionLabeled: true,
    dramatizedDialogueLabeled: true,
    warnings: sg.warnings,
    blockers: sg.blocked ? [sg.blockReason ?? 'Blocked by HIWS Islamic Visual Safeguard.'] : [],
  };

  if (sg.blocked) {
    return {
      ok: false,
      schema_version: POST_PRODUCTION_SCHEMA_VERSION,
      honest_notice: POST_PRODUCTION_HONEST_NOTICE,
      package_id: packageId,
      project_id: projectId,
      title,
      preview_spec_only: previewOnly,
      target_lufs: targetLufs,
      fps,
      assembly_steps: [],
      delivery_matrix: [],
      upstream_summary: {
        video_clips_count: 0,
        audio_assets_count: 0,
        has_subtitle_track: false,
        rejected_asset_ids: [],
      },
      safeguards,
      error_code: 'SAFEGUARD_BLOCKED',
      error_message: sg.blockReason ?? 'Blocked by HIWS Islamic Visual Safeguard.',
    };
  }

  const assets = input.upstream_assets ?? [];
  const invalidIds = assets.filter((a) => !isSafeOpaqueAssetId(a.asset_id)).map((a) => a.asset_id);
  if (invalidIds.length > 0) {
    return {
      ok: false,
      schema_version: POST_PRODUCTION_SCHEMA_VERSION,
      honest_notice: POST_PRODUCTION_HONEST_NOTICE,
      package_id: packageId,
      project_id: projectId,
      title,
      preview_spec_only: previewOnly,
      target_lufs: targetLufs,
      fps,
      assembly_steps: [],
      delivery_matrix: [],
      upstream_summary: {
        video_clips_count: 0,
        audio_assets_count: 0,
        has_subtitle_track: false,
        rejected_asset_ids: invalidIds,
      },
      safeguards,
      error_code: 'INVALID_ASSET_ID',
      error_message: `Rejected invalid/unsafe asset ID(s): ${invalidIds.join(', ')}. Use opaque IDs without path traversal.`,
    };
  }

  const videoClips = assets.filter((a) => a.kind === 'video_clip');
  const audioAssets = assets.filter((a) => a.kind === 'mixed_audio_master' || a.kind === 'voice_track');
  const subtitleAssets = assets.filter((a) => a.kind === 'subtitle_track');

  if (videoClips.length === 0) {
    return {
      ok: false,
      schema_version: POST_PRODUCTION_SCHEMA_VERSION,
      honest_notice: POST_PRODUCTION_HONEST_NOTICE,
      package_id: packageId,
      project_id: projectId,
      title,
      preview_spec_only: previewOnly,
      target_lufs: targetLufs,
      fps,
      assembly_steps: [],
      delivery_matrix: [],
      upstream_summary: {
        video_clips_count: 0,
        audio_assets_count: audioAssets.length,
        has_subtitle_track: subtitleAssets.length > 0,
        rejected_asset_ids: [],
      },
      safeguards,
      error_code: 'MISSING_UPSTREAM_ASSETS',
      error_message: 'Assembly requires at least one upstream video_clip asset.',
    };
  }

  const unrenderedIds = assets
    .filter((a) => !isVerifiedRenderedAsset(a))
    .map((a) => a.asset_id);

  if (!previewOnly && unrenderedIds.length > 0) {
    return {
      ok: false,
      schema_version: POST_PRODUCTION_SCHEMA_VERSION,
      honest_notice: POST_PRODUCTION_HONEST_NOTICE,
      package_id: packageId,
      project_id: projectId,
      title,
      preview_spec_only: false,
      target_lufs: targetLufs,
      fps,
      assembly_steps: [],
      delivery_matrix: [],
      upstream_summary: {
        video_clips_count: videoClips.length,
        audio_assets_count: audioAssets.length,
        has_subtitle_track: subtitleAssets.length > 0,
        rejected_asset_ids: unrenderedIds,
      },
      safeguards,
      error_code: 'UNRENDERED_UPSTREAM_ASSET',
      error_message: `Refusing to assemble non-rendered/unverified upstream asset(s): ${unrenderedIds.join(', ')}. Every upstream asset must have execution_state 'rendered'/'verified_master', size_bytes > 0, and a 64-hex SHA-256 checksum.`,
    };
  }

  const stepState: AssemblyJobStep['execution_state'] = previewOnly ? 'spec_only' : 'ready_for_agent';
  const steps: AssemblyJobStep[] = [];
  const nextStepId = () => `STEP-${String(steps.length + 1).padStart(2, '0')}`;

  // 1. Concatenate video clips
  const concatId = nextStepId();
  steps.push({
    step_id: concatId,
    order_index: steps.length,
    operation: 'ffmpeg_concat_clips',
    adapter_id: 'ffmpeg-local-agent',
    depends_on_step_ids: [],
    input_asset_ids: videoClips.map((c) => c.asset_id),
    parameters: {
      clip_count: videoClips.length,
      fps,
      container: 'mp4_intermediate',
    },
    summary: `Concatenate ${videoClips.length} ordered video clip(s) at ${fps} fps.`,
    execution_state: stepState,
  });

  // 2. Normalize audio (if present) + optional waveform
  let activeAudioDep: string | undefined;
  if (audioAssets.length > 0) {
    const loudnormId = nextStepId();
    activeAudioDep = loudnormId;
    steps.push({
      step_id: loudnormId,
      order_index: steps.length,
      operation: 'ffmpeg_loudnorm_lufs',
      adapter_id: 'ffmpeg-local-agent',
      depends_on_step_ids: [],
      input_asset_ids: audioAssets.map((a) => a.asset_id),
      parameters: {
        target_lufs: targetLufs,
        true_peak_dbtp: -1.0,
        lra_lu: 7,
        two_pass: true,
        sample_rate_hz: 48000,
      },
      summary: `Two-pass EBU R128 loudness normalization to ${targetLufs} LUFS / -1.0 dBTP (48 kHz).`,
      execution_state: stepState,
    });

    if (input.extract_waveform) {
      steps.push({
        step_id: nextStepId(),
        order_index: steps.length,
        operation: 'ffmpeg_extract_waveform',
        adapter_id: 'ffmpeg-local-agent',
        depends_on_step_ids: [loudnormId],
        input_asset_ids: audioAssets.map((a) => a.asset_id),
        parameters: {
          accent_hex: '#c9a255',
          width_px: 1200,
          height_px: 140,
        },
        summary: 'Extract normalized audio waveform visualization PNG overlay.',
        execution_state: stepState,
      });
    }
  }

  // 3. Mux video + audio
  let masterVideoDep = concatId;
  if (activeAudioDep) {
    const muxId = nextStepId();
    masterVideoDep = muxId;
    steps.push({
      step_id: muxId,
      order_index: steps.length,
      operation: 'ffmpeg_mux_audio_video',
      adapter_id: 'ffmpeg-local-agent',
      depends_on_step_ids: [concatId, activeAudioDep],
      input_asset_ids: [...videoClips.map((c) => c.asset_id), ...audioAssets.map((a) => a.asset_id)],
      parameters: {
        shortest: true,
        audio_codec: 'aac_lc',
        audio_bitrate_kbps: 192,
      },
      summary: 'Mux concatenated video timeline with normalized master audio stem.',
      execution_state: stepState,
    });
  }

  // 4. Optional subtitle burn-in
  if (input.burn_subtitles && subtitleAssets.length > 0) {
    const subId = nextStepId();
    steps.push({
      step_id: subId,
      order_index: steps.length,
      operation: 'ffmpeg_burn_subtitles',
      adapter_id: 'ffmpeg-local-agent',
      depends_on_step_ids: [masterVideoDep],
      input_asset_ids: [subtitleAssets[0].asset_id],
      parameters: {
        rtl_aware: Boolean(input.rtl_subtitles),
        font_family: 'Plus Jakarta Sans',
        safe_margin_pct: 10,
      },
      summary: `Burn in subtitles (${subtitleAssets[0].asset_id})${input.rtl_subtitles ? ' with RTL shaping' : ''}.`,
      execution_state: stepState,
    });
    masterVideoDep = subId;
  }

  // 5. Per-aspect delivery transcodes (16:9 / 9:16 / 1:1)
  const deliveryMatrix = deliveryFormats.map((fmt) => buildDeliveryTargetSpec(fmt, fps, targetLufs));
  for (const target of deliveryMatrix) {
    steps.push({
      step_id: nextStepId(),
      order_index: steps.length,
      operation: 'ffmpeg_transcode_h264',
      adapter_id: 'ffmpeg-local-agent',
      depends_on_step_ids: [masterVideoDep],
      target_format: target.format,
      input_asset_ids: [],
      parameters: {
        width_px: target.width_px,
        height_px: target.height_px,
        fps: target.fps,
        video_bitrate_kbps: target.target_video_bitrate_kbps,
        pixel_format: target.pixel_format,
        faststart: true,
      },
      summary: `Transcode ${target.format} H.264/AAC delivery (${target.width_px}×${target.height_px}, ${target.target_video_bitrate_kbps} kbps).`,
      execution_state: stepState,
    });
  }

  // 6. Optional thumbnail
  if (input.generate_thumbnail !== false) {
    steps.push({
      step_id: nextStepId(),
      order_index: steps.length,
      operation: 'ffmpeg_generate_thumbnail',
      adapter_id: 'ffmpeg-local-agent',
      depends_on_step_ids: [masterVideoDep],
      input_asset_ids: [],
      parameters: {
        width_px: 1280,
        height_px: 720,
        format: 'jpg',
        timestamp_pct: 20,
      },
      summary: 'Extract 1280×720 high-contrast thumbnail frame at 20% runtime.',
      execution_state: stepState,
    });
  }

  return {
    ok: true,
    schema_version: POST_PRODUCTION_SCHEMA_VERSION,
    honest_notice: POST_PRODUCTION_HONEST_NOTICE,
    package_id: packageId,
    project_id: projectId,
    title,
    preview_spec_only: previewOnly,
    target_lufs: targetLufs,
    fps,
    assembly_steps: steps,
    delivery_matrix: deliveryMatrix,
    upstream_summary: {
      video_clips_count: videoClips.length,
      audio_assets_count: audioAssets.length,
      has_subtitle_track: subtitleAssets.length > 0,
      rejected_asset_ids: previewOnly ? unrenderedIds : [],
    },
    safeguards,
  };
}
