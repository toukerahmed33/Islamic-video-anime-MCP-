# Rendering Architecture — HIWS Motion Studio

> **Honesty Rule**: A prompt, storyboard, or timeline JSON is **never** a rendered video. Cloudflare Workers cannot run heavy GPU/Blender/FFmpeg workloads directly. HIWS cleanly separates the **Control Plane** from the **Execution Plane**.

---

## 1. Control Plane vs. Execution Plane

| Layer | Runtime | Responsibilities | What It NEVER Does |
|---|---|---|---|
| **Control Plane** | Cloudflare Worker (`mcp-server/src/worker.ts`) or Node.js Express (`server.ts`) | Validate requests, run Islamic/historical safeguards, build `RenderJob` specs, enforce allowlisted operations, track state transitions, verify HMAC webhooks, issue signed asset references | Run FFmpeg binaries, spawn Blender, execute arbitrary shell commands, claim prompts are videos, store paid GPU keys in client JS |
| **Execution Plane** | External Render Agent (local PC/workstation with Blender + FFmpeg, or approved external provider) | Authenticate with Control Plane, claim `QUEUED` jobs, execute allowlisted operations, stream progress, compute SHA-256 checksums, upload verified `OutputAsset` bytes to private storage, send signed webhooks | Bypass safeguard gates, accept unvalidated shell strings, run unknown operations |

---

## 2. `RenderJob` Lifecycle State Machine

```text
DRAFT ──► VALIDATING ──► QUEUED ──► PROCESSING ──► RENDERING ──► ASSEMBLING ──► QUALITY_CHECK ──► COMPLETED
  │           │            │            │              │              │               │
  │           ▼            ▼            ▼              ▼              ▼               ▼
  └───────► FAILED     CANCELLED    (retryable)    (retryable)    (retryable)      FAILED
                                        │              │              │
                                        └──────► QUEUED (up to retry_policy.max_attempts)
```

| Status | Meaning | Transition Gate |
|---|---|---|
| `DRAFT` | User or planner created a draft job spec. | Missing inputs or unapproved storyboard allowed. |
| `VALIDATING` | Control Plane checks Zod payload schema, allowlisted operation, and Islamic safeguard blockers. | Fails fast to `FAILED` if `prophetDepictionBlocked` or invalid op. |
| `QUEUED` | Job is persisted with unique `idempotency_key` awaiting an eligible Render Agent. | All upstream `input_asset_ids` must be valid. |
| `PROCESSING` | Render Agent claimed the job and is preparing assets/inputs. | Timeout governed by `retry_policy.timeout_ms`. |
| `RENDERING` | Active frame/clip/audio rendering in Blender, FFmpeg, or external AI adapter. | Streams frame/percent progress updates. |
| `ASSEMBLING` | Combining rendered clips, audio stems, subtitles, and loudness normalization. | Requires all referenced clips to be `rendered`. |
| `QUALITY_CHECK` | Automated checks on checksum, duration, resolution, codec, LUFS, and aspect ratio. | Fails if bytes are corrupt, missing, or out of spec. |
| `COMPLETED` | Verified `OutputAsset` exists with `storage_uri`, `checksum_sha256`, and `size_bytes > 0`. | Final terminal success state. |
| `FAILED` | Non-retryable error or retries exhausted; preserves `last_error`. | Error details sanitized (no secrets/stack traces). |
| `CANCELLED` | User cancelled job prior to completion; agent cleans up temp files. | Terminal cancelled state. |

---

## 3. Typed Adapter Hierarchy (`src/types/motionStudio.ts`)

Every backend implements `RenderAdapter`:
- `healthCheck()` — reports `'ready' | 'unconfigured' | 'offline' | 'degraded'` without revealing secrets.
- `validatePayload(operation, payload)` — enforces strict allowlist & parameter bounds before queuing.
- `submitJob(job)`, `pollJob(jobId, externalTaskId)`, `cancelJob(jobId, externalTaskId)`.

| Specialized Adapter Interface | Primary Use | Paid API Mandatory? |
|---|---|---|
| `ImageGenerationAdapter` | Keyframes, background plates, character reference sheets | No (optional BYOK or local ComfyUI/Flux) |
| `VideoGenerationAdapter` | Optional Image-to-Video (I2V) cinematic shots | No (optional external provider) |
| `SpeechGenerationAdapter` | Narration, dialogue, podcast voice tracks | No (supports local/open TTS or user-recorded WAV) |
| `TranscriptionAdapter` | Word-level timestamp alignment for lip-sync & captions | No (supports local Whisper agent) |
| `BlenderRenderAdapter` | Realistic 3D `.blend` validation, Eevee/Cycles PNG/EXR/MP4 | No (free open-source Blender on local agent) |
| `FFmpegRenderAdapter` | Allowlisted transcode, concat, mux, loudnorm, subtitle burn, waveforms | No (free open-source FFmpeg on local agent) |

*(Optional future extension: Remotion composition adapter for programmatic podcast lower-thirds and waveform graphics—routed through the same `RenderAdapter` contract.)*

---

## 4. Allowlisted Operations (Zero Arbitrary Command Execution)

Only enumerated `AllowlistedRenderOperation` values may be queued—never raw CLI strings:
- **FFmpeg**: `ffmpeg_transcode_h264`, `ffmpeg_concat_clips`, `ffmpeg_mux_audio_video`, `ffmpeg_loudnorm_lufs`, `ffmpeg_burn_subtitles`, `ffmpeg_extract_waveform`, `ffmpeg_generate_thumbnail`
- **Blender**: `blender_render_still_png`, `blender_render_sequence_exr`, `blender_render_eevee_mp4`, `blender_render_cycles_mp4`, `blender_validate_blend_scene`
- **AI Adapters**: `ai_generate_image_frame`, `ai_generate_i2v_clip`, `ai_synthesize_speech`, `ai_transcribe_timestamps`

The Render Agent constructs argument arrays directly from validated typed parameters (`spawn` with `shell: false`).

---

## 5. Resilience: Idempotency, Retries & Timeouts

- **Idempotency**: Every `RenderJob` carries a client/planner-generated `idempotency_key`; duplicate submissions return the existing job rather than double-rendering.
- **Retries**: Only errors marked `retryable: true` (transient network/agent disconnect, rate limits) re-enter `QUEUED` with exponential backoff (`retry_policy.backoff_ms`).
- **Timeouts**: Stale `PROCESSING`/`RENDERING` leases exceeding `retry_policy.timeout_ms` are reclaimed safely and marked retryable or `FAILED`.
- **Zero Paid GPU Lock-In**: Projects can stay 100% free via local Blender + FFmpeg on the user's workstation, or opt into external BYOK cloud adapters per shot.
