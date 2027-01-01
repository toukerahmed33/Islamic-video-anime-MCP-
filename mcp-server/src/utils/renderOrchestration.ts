/**
 * HIWS Motion Studio — Phase 05 Rendering Orchestration & Webhook Verification.
 *
 * Pure runtime-agnostic TypeScript with ZERO `node:*` imports.
 * Uses Web Crypto (`globalThis.crypto.subtle`) for HMAC-SHA256 signing & verification
 * so the exact same module runs inside Cloudflare Workers, Node.js 20+, and browsers.
 *
 * Security & honesty invariants:
 * - Control Plane NEVER executes FFmpeg, Blender, or shell commands.
 * - Rejects any operation outside `ALLOWLISTED_RENDER_OPERATIONS`.
 * - Hard-blocks jobs whose prompt/description violates Islamic visual safeguards.
 * - Blocks `COMPLETED` transitions unless a verified `OutputAsset` carries real bytes + SHA-256.
 * - Rejects private/loopback/link-local/HTTP webhook callback URLs (SSRF guard).
 * - Requires explicit user approval before queuing jobs targeting paid optional AI adapters.
 * - Enforces constant-time HMAC-SHA256 verification, ±300s replay window, and delivery dedupe.
 */
import {
  ALLOWLISTED_RENDER_OPERATIONS,
  type AllowlistedRenderOperation,
  type OutputAsset,
  type OutputFormat,
  type RenderAdapterCapabilities,
  type RenderAdapterHealth,
  type RenderAdapterKind,
  type RenderJob,
  type RenderJobStatus,
} from '../../../src/types/motionStudio';
import { checkIslamicAndHistoricalSafeguards, sanitizeText } from './safeguards';

export const RENDER_ORCHESTRATION_VERSION = '1.0.0';
export const WEBHOOK_MAX_SKEW_SEC = 300;
export const MAX_IN_MEMORY_JOBS = 200;
export const MAX_SEEN_DELIVERIES = 500;

export const RENDER_HONEST_NOTICE =
  'Control Plane queue only — NO video, audio, or Blender frames are rendered inside Cloudflare Workers or the browser. An authenticated external Render Agent must claim QUEUED jobs, run allowlisted tools with shell: false, and report verified SHA-256 output bytes.';

export const ALLOWED_RENDER_TRANSITIONS: Record<RenderJobStatus, RenderJobStatus[]> = {
  DRAFT: ['VALIDATING', 'FAILED', 'CANCELLED'],
  VALIDATING: ['QUEUED', 'FAILED', 'CANCELLED'],
  QUEUED: ['PROCESSING', 'FAILED', 'CANCELLED'],
  PROCESSING: ['RENDERING', 'QUEUED', 'FAILED', 'CANCELLED'],
  RENDERING: ['ASSEMBLING', 'QUALITY_CHECK', 'QUEUED', 'FAILED', 'CANCELLED'],
  ASSEMBLING: ['QUALITY_CHECK', 'QUEUED', 'FAILED', 'CANCELLED'],
  QUALITY_CHECK: ['COMPLETED', 'FAILED', 'CANCELLED'],
  COMPLETED: [],
  FAILED: ['QUEUED'],
  CANCELLED: [],
};

export interface RenderAdapterDescriptor {
  adapter_id: string;
  display_name: string;
  kind: RenderAdapterKind;
  capabilities: RenderAdapterCapabilities;
  health: RenderAdapterHealth;
  execution_note: string;
}

export interface CreateRenderJobInput {
  project_id?: string;
  scene_id?: string;
  shot_id?: string;
  operation: string;
  output_format?: OutputFormat;
  idempotency_key?: string;
  payload?: Record<string, unknown>;
  input_asset_ids?: string[];
  requested_by_actor?: string;
  webhook_callback_url?: string;
  user_approved_paid_adapter?: boolean;
  max_attempts?: number;
  backoff_ms?: number;
  timeout_ms?: number;
}

export interface CreateRenderJobResult {
  ok: boolean;
  deduplicated: boolean;
  job?: RenderJob;
  adapter?: RenderAdapterDescriptor;
  error_code?:
    | 'INVALID_OPERATION'
    | 'INVALID_PAYLOAD'
    | 'SAFEGUARD_BLOCKED'
    | 'SSRF_BLOCKED'
    | 'PAID_APPROVAL_REQUIRED';
  error_message?: string;
  honest_notice: string;
}

/* ── In-memory bounded registries (Worker/session safe) ── */

const jobStore = new Map<string, RenderJob>();
const idempotencyIndex = new Map<string, string>();
const seenWebhookDeliveries: string[] = [];
const seenWebhookDeliverySet = new Set<string>();

function nowIso(): string {
  return new Date().toISOString();
}

function generateId(prefix: string): string {
  const randomPart =
    typeof globalThis.crypto?.randomUUID === 'function'
      ? globalThis.crypto.randomUUID().slice(0, 12)
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${randomPart}`;
}

function recordJob(job: RenderJob): void {
  if (jobStore.size >= MAX_IN_MEMORY_JOBS && !jobStore.has(job.job_id)) {
    const oldestKey = jobStore.keys().next().value;
    if (oldestKey) {
      const oldest = jobStore.get(oldestKey);
      jobStore.delete(oldestKey);
      if (oldest) idempotencyIndex.delete(oldest.idempotency_key);
    }
  }
  jobStore.set(job.job_id, job);
  idempotencyIndex.set(job.idempotency_key, job.job_id);
}

/* ── Adapter Registry (Honest: zero fake "ready" claims, zero secrets) ── */

export function listDefaultRenderAdapters(): RenderAdapterDescriptor[] {
  const checkedAt = nowIso();
  return [
    {
      adapter_id: 'blender-local-agent',
      display_name: 'Blender 3D Local Render Agent',
      kind: 'blender_render',
      capabilities: {
        supported_operations: [
          'blender_validate_blend_scene',
          'blender_render_still_png',
          'blender_render_sequence_exr',
          'blender_render_eevee_mp4',
          'blender_render_cycles_mp4',
        ],
        supported_formats: ['16:9', '9:16', '1:1'],
        max_duration_sec: 120,
        supports_streaming_progress: true,
        requires_paid_api: false,
        requires_local_gpu: true,
      },
      health: {
        adapter_id: 'blender-local-agent',
        available: false,
        status: 'unconfigured',
        message: 'Awaiting local Render Agent connection (free open-source Blender with --disable-autoexec).',
        checked_at: checkedAt,
      },
      execution_note: 'Runs externally via spawn(..., { shell: false }) with --disable-autoexec.',
    },
    {
      adapter_id: 'ffmpeg-local-agent',
      display_name: 'FFmpeg Post-Production Local Agent',
      kind: 'ffmpeg_render',
      capabilities: {
        supported_operations: [
          'ffmpeg_transcode_h264',
          'ffmpeg_concat_clips',
          'ffmpeg_mux_audio_video',
          'ffmpeg_loudnorm_lufs',
          'ffmpeg_burn_subtitles',
          'ffmpeg_extract_waveform',
          'ffmpeg_generate_thumbnail',
        ],
        supported_formats: ['16:9', '9:16', '1:1'],
        max_duration_sec: 3600,
        supports_streaming_progress: true,
        requires_paid_api: false,
        requires_local_gpu: false,
      },
      health: {
        adapter_id: 'ffmpeg-local-agent',
        available: false,
        status: 'unconfigured',
        message: 'Awaiting local Render Agent connection (free open-source FFmpeg).',
        checked_at: checkedAt,
      },
      execution_note: 'Allowlisted argument arrays only; never accepts raw shell strings.',
    },
    {
      adapter_id: 'image-gen-optional',
      display_name: 'Image Generation Adapter (Optional BYOK / Local)',
      kind: 'image_generation',
      capabilities: {
        supported_operations: ['ai_generate_image_frame'],
        supported_formats: ['16:9', '9:16', '1:1'],
        supports_streaming_progress: false,
        requires_paid_api: true,
        requires_local_gpu: false,
      },
      health: {
        adapter_id: 'image-gen-optional',
        available: false,
        status: 'unconfigured',
        message: 'Optional external adapter. Requires explicit user approval before queuing paid API calls.',
        checked_at: checkedAt,
      },
      execution_note: 'API keys stay strictly server-side; never stored in browser IndexedDB or Worker toml.',
    },
    {
      adapter_id: 'video-gen-optional',
      display_name: 'I2V Video Adapter (Optional BYOK)',
      kind: 'video_generation',
      capabilities: {
        supported_operations: ['ai_generate_i2v_clip'],
        supported_formats: ['16:9', '9:16', '1:1'],
        max_duration_sec: 15,
        supports_streaming_progress: true,
        requires_paid_api: true,
        requires_local_gpu: false,
      },
      health: {
        adapter_id: 'video-gen-optional',
        available: false,
        status: 'unconfigured',
        message: 'Optional external I2V adapter. Prompts are never claimed as rendered clips.',
        checked_at: checkedAt,
      },
      execution_note: 'Requires explicit user approval per paid job submission.',
    },
    {
      adapter_id: 'speech-local-or-byok',
      display_name: 'Speech Synthesis Adapter (Local TTS / BYOK)',
      kind: 'speech_generation',
      capabilities: {
        supported_operations: ['ai_synthesize_speech'],
        supported_formats: ['16:9', '9:16', '1:1'],
        max_duration_sec: 1800,
        supports_streaming_progress: false,
        requires_paid_api: false,
        requires_local_gpu: false,
      },
      health: {
        adapter_id: 'speech-local-or-byok',
        available: false,
        status: 'unconfigured',
        message: 'Supports local open TTS or user-recorded WAV stems (no paid API required).',
        checked_at: checkedAt,
      },
      execution_note: 'Target mastering: 48kHz / 24-bit / -16 LUFS.',
    },
    {
      adapter_id: 'whisper-transcription-agent',
      display_name: 'Whisper-Compatible Transcription Adapter',
      kind: 'transcription',
      capabilities: {
        supported_operations: ['ai_transcribe_timestamps'],
        supported_formats: ['16:9', '9:16', '1:1'],
        max_duration_sec: 7200,
        supports_streaming_progress: true,
        requires_paid_api: false,
        requires_local_gpu: false,
      },
      health: {
        adapter_id: 'whisper-transcription-agent',
        available: false,
        status: 'unconfigured',
        message: 'Never fabricates timestamps when disconnected — connect a local Whisper agent.',
        checked_at: checkedAt,
      },
      execution_note: 'Returns word-level timestamps for captions and lip-sync separation.',
    },
  ];
}

export function resolveAdapterForOperation(
  operation: AllowlistedRenderOperation
): RenderAdapterDescriptor | undefined {
  return listDefaultRenderAdapters().find((a) =>
    a.capabilities.supported_operations.includes(operation)
  );
}

/* ── Allowlist, Payload, Path-Traversal & SSRF Validation ── */

export function isAllowlistedRenderOperation(op: string): op is AllowlistedRenderOperation {
  return (ALLOWLISTED_RENDER_OPERATIONS as readonly string[]).includes(op);
}

const SHELL_META_RE = /[;&|`$<>]/;

export function validateRenderPayload(
  operation: AllowlistedRenderOperation,
  payload: Record<string, unknown> = {}
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  for (const [key, value] of Object.entries(payload)) {
    if (typeof value === 'string') {
      if (value.includes('\0')) {
        errors.push(`Field "${key}" contains a prohibited null byte.`);
      }
      if (/^(path|file|filename|blend_path|output_path|input_path|storage_uri)$/i.test(key)) {
        if (value.includes('..') || value.startsWith('/') || /^[a-zA-Z]:\\/.test(value)) {
          errors.push(`Field "${key}" must use an opaque asset ID (no traversal or absolute paths).`);
        }
      }
      if (/^(command|cmd|args|cli|shell)$/i.test(key)) {
        errors.push(`Raw CLI/shell field "${key}" is prohibited by HIWS allowlist security.`);
      }
      if (/^(filter|codec|preset|format)$/i.test(key) && SHELL_META_RE.test(value)) {
        errors.push(`Field "${key}" contains disallowed shell metacharacters.`);
      }
    }
  }

  if (operation.startsWith('blender_') && payload.samples !== undefined) {
    const s = Number(payload.samples);
    if (!Number.isFinite(s) || s < 1 || s > 1024) {
      errors.push('Blender samples must be a finite number between 1 and 1024.');
    }
  }

  if (payload.frame_start !== undefined || payload.frame_end !== undefined) {
    const start = Number(payload.frame_start ?? 1);
    const end = Number(payload.frame_end ?? start);
    if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end < start || end - start > 36_000) {
      errors.push('Invalid frame range (must satisfy 0 <= frame_start <= frame_end, max 36,000 frames).');
    }
  }

  if (operation === 'ffmpeg_loudnorm_lufs' && payload.target_lufs !== undefined) {
    const lufs = Number(payload.target_lufs);
    if (!Number.isFinite(lufs) || lufs < -36 || lufs > -6) {
      errors.push('target_lufs must be between -36 and -6 LUFS.');
    }
  }

  return { valid: errors.length === 0, errors };
}

function isPrivateOrBlockedHostname(rawHostname: string): boolean {
  const host = rawHostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }
  // IPv6 loopback / unique-local / link-local
  if (host.includes(':') && (host.startsWith('fc') || host.startsWith('fd') || host.startsWith('fe80'))) {
    return true;
  }
  // IPv4 private/loopback/link-local/metadata ranges
  const ipv4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (ipv4) {
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
  }
  return false;
}

export function validatePublicHttpsWebhookUrl(rawUrl: string): { valid: boolean; reason?: string } {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { valid: false, reason: 'Webhook callback URL is not a valid URL.' };
  }
  if (parsed.protocol !== 'https:') {
    return { valid: false, reason: 'Webhook callback URL must use HTTPS.' };
  }
  if (parsed.username || parsed.password) {
    return { valid: false, reason: 'Webhook callback URL must not embed credentials.' };
  }
  if (isPrivateOrBlockedHostname(parsed.hostname)) {
    return { valid: false, reason: 'Webhook callback URL cannot target loopback, private, or metadata hosts.' };
  }
  return { valid: true };
}

/* ── Lifecycle State Machine ── */

export function canTransitionRenderStatus(from: RenderJobStatus, to: RenderJobStatus): boolean {
  return ALLOWED_RENDER_TRANSITIONS[from].includes(to);
}

export function computeRetryBackoffMs(attemptCount: number, baseBackoffMs: number): number {
  const safeBase = Math.max(500, Math.min(60_000, baseBackoffMs));
  const exponent = Math.max(0, Math.min(6, attemptCount - 1));
  return Math.min(300_000, safeBase * Math.pow(2, exponent));
}

export function transitionRenderJob(
  job: RenderJob,
  nextStatus: RenderJobStatus,
  options?: {
    stageLabel?: string;
    percent?: number;
    errorMessage?: string;
    errorCode?: string;
    retryable?: boolean;
    verifiedOutputs?: OutputAsset[];
  }
): { ok: boolean; job?: RenderJob; reason?: string } {
  if (!canTransitionRenderStatus(job.status, nextStatus)) {
    return {
      ok: false,
      reason: `Illegal render job transition: ${job.status} -> ${nextStatus}.`,
    };
  }

  if (nextStatus === 'COMPLETED') {
    const outputs = options?.verifiedOutputs ?? [];
    const hasVerifiedBytes =
      outputs.length > 0 &&
      outputs.every(
        (a) =>
          (a.execution_state === 'rendered' || a.execution_state === 'verified_master') &&
          typeof a.checksum_sha256 === 'string' &&
          a.checksum_sha256.length === 64 &&
          typeof a.size_bytes === 'number' &&
          a.size_bytes > 0
      );
    if (!hasVerifiedBytes) {
      return {
        ok: false,
        reason:
          'Cannot mark RenderJob COMPLETED without verified OutputAsset bytes (size_bytes > 0) and a 64-hex SHA-256 checksum.',
      };
    }
  }

  const ts = nowIso();
  const isRetryRequeue = nextStatus === 'QUEUED' && (job.status === 'PROCESSING' || job.status === 'RENDERING' || job.status === 'ASSEMBLING' || job.status === 'FAILED');
  const nextAttempts = nextStatus === 'PROCESSING' ? job.attempt_count + 1 : job.attempt_count;

  if (isRetryRequeue && job.attempt_count >= job.retry_policy.max_attempts) {
    return {
      ok: false,
      reason: `Retry limit exhausted (${job.attempt_count}/${job.retry_policy.max_attempts}).`,
    };
  }

  const updated: RenderJob = {
    ...job,
    status: nextStatus,
    attempt_count: nextAttempts,
    output_asset_ids: options?.verifiedOutputs
      ? Array.from(new Set([...job.output_asset_ids, ...options.verifiedOutputs.map((a) => a.asset_id)]))
      : job.output_asset_ids,
    progress: {
      percent: options?.percent ?? (nextStatus === 'COMPLETED' ? 100 : job.progress.percent),
      stage_label: options?.stageLabel ?? nextStatus.replace(/_/g, ' '),
      updated_at: ts,
    },
    last_error:
      nextStatus === 'FAILED' || options?.errorMessage
        ? {
            code: sanitizeText(options?.errorCode ?? 'RENDER_ERROR', 64),
            message: sanitizeText(options?.errorMessage ?? 'Render failed.', 400),
            retryable: Boolean(options?.retryable),
            occurred_at: ts,
          }
        : job.last_error,
    queued_at: nextStatus === 'QUEUED' ? ts : job.queued_at,
    started_at: nextStatus === 'PROCESSING' && !job.started_at ? ts : job.started_at,
    completed_at: nextStatus === 'COMPLETED' ? ts : job.completed_at,
    updated_at: ts,
  };

  recordJob(updated);
  return { ok: true, job: updated };
}

/* ── Control Plane Job API ── */

export function createOrReuseRenderJob(input: CreateRenderJobInput): CreateRenderJobResult {
  if (!isAllowlistedRenderOperation(input.operation)) {
    return {
      ok: false,
      deduplicated: false,
      error_code: 'INVALID_OPERATION',
      error_message: `Operation "${sanitizeText(input.operation, 80)}" is not in ALLOWLISTED_RENDER_OPERATIONS.`,
      honest_notice: RENDER_HONEST_NOTICE,
    };
  }

  const adapter = resolveAdapterForOperation(input.operation);
  if (!adapter) {
    return {
      ok: false,
      deduplicated: false,
      error_code: 'INVALID_OPERATION',
      error_message: `No registered adapter supports operation "${input.operation}".`,
      honest_notice: RENDER_HONEST_NOTICE,
    };
  }

  const payload = input.payload ?? {};
  const payloadCheck = validateRenderPayload(input.operation, payload);
  if (!payloadCheck.valid) {
    return {
      ok: false,
      deduplicated: false,
      error_code: 'INVALID_PAYLOAD',
      error_message: payloadCheck.errors.join(' '),
      honest_notice: RENDER_HONEST_NOTICE,
    };
  }

  // Islamic visual safeguard check across prompt/description strings inside payload
  const safeguardText = Object.values(payload)
    .filter((v): v is string => typeof v === 'string')
    .join('\n');
  if (safeguardText.trim().length > 0) {
    const sg = checkIslamicAndHistoricalSafeguards(safeguardText);
    if (sg.blocked) {
      return {
        ok: false,
        deduplicated: false,
        error_code: 'SAFEGUARD_BLOCKED',
        error_message: sg.blockReason ?? 'Blocked by HIWS Islamic Visual Safeguard.',
        honest_notice: RENDER_HONEST_NOTICE,
      };
    }
  }

  if (input.webhook_callback_url) {
    const urlCheck = validatePublicHttpsWebhookUrl(input.webhook_callback_url);
    if (!urlCheck.valid) {
      return {
        ok: false,
        deduplicated: false,
        error_code: 'SSRF_BLOCKED',
        error_message: urlCheck.reason ?? 'Invalid webhook callback URL.',
        honest_notice: RENDER_HONEST_NOTICE,
      };
    }
  }

  if (adapter.capabilities.requires_paid_api && !input.user_approved_paid_adapter) {
    return {
      ok: false,
      deduplicated: false,
      error_code: 'PAID_APPROVAL_REQUIRED',
      error_message: `Adapter "${adapter.display_name}" may invoke a paid external API. Re-submit with user_approved_paid_adapter: true.`,
      adapter,
      honest_notice: RENDER_HONEST_NOTICE,
    };
  }

  const idempotencyKey = sanitizeText(
    input.idempotency_key?.trim() || `${input.project_id ?? 'proj'}:${input.operation}:${JSON.stringify(payload).slice(0, 64)}`,
    120
  );
  const existingId = idempotencyIndex.get(idempotencyKey);
  if (existingId) {
    const existing = jobStore.get(existingId);
    if (existing) {
      return {
        ok: true,
        deduplicated: true,
        job: existing,
        adapter,
        honest_notice: RENDER_HONEST_NOTICE,
      };
    }
  }

  const ts = nowIso();
  const job: RenderJob = {
    job_id: generateId('JOB'),
    idempotency_key: idempotencyKey,
    project_id: sanitizeText(input.project_id?.trim() || 'HIWS-LOCAL', 80),
    scene_id: input.scene_id ? sanitizeText(input.scene_id, 80) : undefined,
    shot_id: input.shot_id ? sanitizeText(input.shot_id, 80) : undefined,
    adapter_id: adapter.adapter_id,
    adapter_kind: adapter.kind,
    operation: input.operation,
    status: 'QUEUED',
    output_format: input.output_format ?? '16:9',
    payload,
    input_asset_ids: (input.input_asset_ids ?? []).map((id) => sanitizeText(id, 80)).slice(0, 32),
    output_asset_ids: [],
    retry_policy: {
      max_attempts: Math.max(1, Math.min(5, Math.round(input.max_attempts ?? 3))),
      backoff_ms: Math.max(500, Math.min(60_000, Math.round(input.backoff_ms ?? 2000))),
      timeout_ms: Math.max(10_000, Math.min(3_600_000, Math.round(input.timeout_ms ?? 300_000))),
    },
    attempt_count: 0,
    progress: {
      percent: 0,
      stage_label: 'Queued — awaiting external Render Agent',
      updated_at: ts,
    },
    requested_by_actor: sanitizeText(input.requested_by_actor?.trim() || 'studio-user', 80),
    webhook_callback_url: input.webhook_callback_url,
    created_at: ts,
    queued_at: ts,
    updated_at: ts,
  };

  recordJob(job);
  return {
    ok: true,
    deduplicated: false,
    job,
    adapter,
    honest_notice: RENDER_HONEST_NOTICE,
  };
}

export function getRenderJobById(jobId: string): RenderJob | undefined {
  return jobStore.get(jobId);
}

export function listRenderJobs(projectId?: string): RenderJob[] {
  const all = Array.from(jobStore.values());
  return projectId ? all.filter((j) => j.project_id === projectId) : all;
}

export function cancelRenderJobById(
  jobId: string,
  reason = 'Cancelled by user.'
): { ok: boolean; job?: RenderJob; reason?: string } {
  const job = jobStore.get(jobId);
  if (!job) {
    return { ok: false, reason: `Render job "${sanitizeText(jobId, 80)}" not found.` };
  }
  if (job.status === 'COMPLETED' || job.status === 'CANCELLED') {
    return { ok: false, reason: `Cannot cancel job in terminal status "${job.status}".` };
  }
  return transitionRenderJob(job, 'CANCELLED', {
    stageLabel: sanitizeText(reason, 120),
  });
}

export function clearRenderOrchestrationStoreForTests(): void {
  jobStore.clear();
  idempotencyIndex.clear();
  seenWebhookDeliveries.length = 0;
  seenWebhookDeliverySet.clear();
}

/* ── Web Crypto HMAC-SHA256 Webhook Signing & Verification ── */

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function timingSafeEqualHex(a: string, b: string): boolean {
  const normA = a.trim().toLowerCase();
  const normB = b.trim().toLowerCase();
  if (normA.length !== normB.length || normA.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < normA.length; i++) {
    diff |= normA.charCodeAt(i) ^ normB.charCodeAt(i);
  }
  return diff === 0;
}

export async function signRenderWebhookPayload(
  secret: string,
  timestampSec: string | number,
  rawBody: string
): Promise<string> {
  const enc = new TextEncoder();
  const key = await globalThis.crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signed = await globalThis.crypto.subtle.sign(
    'HMAC',
    key,
    enc.encode(`${timestampSec}.${rawBody}`)
  );
  return bytesToHex(new Uint8Array(signed));
}

export interface VerifyWebhookInput {
  secret: string;
  signatureHeader: string;
  timestampHeader: string;
  deliveryIdHeader: string;
  rawBody: string;
  nowEpochSec?: number;
}

export async function verifyRenderWebhookSignature(
  input: VerifyWebhookInput
): Promise<{ valid: boolean; duplicate?: boolean; reason?: string }> {
  if (!input.secret || input.secret.trim().length < 8) {
    return { valid: false, reason: 'Webhook signing secret is not configured.' };
  }
  if (!input.signatureHeader || !input.timestampHeader || !input.deliveryIdHeader) {
    return { valid: false, reason: 'Missing required HIWS webhook signature headers.' };
  }
  const ts = Number(input.timestampHeader);
  if (!Number.isFinite(ts) || !Number.isInteger(ts)) {
    return { valid: false, reason: 'Invalid x-hiws-timestamp header.' };
  }
  const nowSec = input.nowEpochSec ?? Math.floor(Date.now() / 1000);
  if (Math.abs(nowSec - ts) > WEBHOOK_MAX_SKEW_SEC) {
    return { valid: false, reason: 'Webhook timestamp outside allowed ±300s replay window.' };
  }

  const expected = await signRenderWebhookPayload(input.secret, input.timestampHeader, input.rawBody);
  const provided = input.signatureHeader.replace(/^sha256=/i, '');
  if (!timingSafeEqualHex(provided, expected)) {
    return { valid: false, reason: 'HMAC-SHA256 webhook signature mismatch.' };
  }

  if (seenWebhookDeliverySet.has(input.deliveryIdHeader)) {
    return { valid: true, duplicate: true };
  }
  if (seenWebhookDeliveries.length >= MAX_SEEN_DELIVERIES) {
    const oldest = seenWebhookDeliveries.shift();
    if (oldest) seenWebhookDeliverySet.delete(oldest);
  }
  seenWebhookDeliveries.push(input.deliveryIdHeader);
  seenWebhookDeliverySet.add(input.deliveryIdHeader);

  return { valid: true, duplicate: false };
}
