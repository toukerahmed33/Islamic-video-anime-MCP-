# Modules — HIWS Motion Studio (9-Domain Modular Architecture)

All Motion Studio capabilities are organized into **9 loosely coupled domain modules** built around shared pure TypeScript contracts in `src/types/motionStudio.ts` (zero `node:*` dependencies).

Existing HIWS modules (`mcp-server/src/utils/scriptIntelligence.ts`, `documentaryProduction.ts`, `skillRegistry.ts`, `languagePolicy.ts`, `safeguards.ts`, and `src/services/*`) are reused directly—never duplicated or broken.

---

## Module Overview & Dependency Map

```text
[1] Script Intelligence ──────────────────────────────────┐
      │                                                   │
      ├──► [2] Podcast Production ──┐                     │
      ├──► [3] 2.5D Animation ──────┼──► [5] Cinematography
      └──► [4] Realistic 3D ────────┘         │           │
                    │                         ▼           ▼
                    └────────────────► [6] Audio Production
                                              │
                                              ▼
                                     [7] Rendering Orchestration
                                              │
                                              ▼
                                     [8] Post Production
                                              │
                                              ▼
                                     [9] Quality Control ──► Verified OutputAsset
```

---

## 1. Script Intelligence (`script-intelligence`)
- **Purpose**: Central script-to-production analysis engine supporting any language (via `languagePolicy.ts`) and modes `podcast | 2.5d | 3d | hybrid`.
- **Reuses**: `mcp-server/src/utils/scriptIntelligence.ts`, `languagePolicy.ts`, `safeguards.ts`, `documentaryPlaybooks.ts`.
- **Inputs**: Raw script/outline, optional `OutputFormat` (`16:9 | 9:16 | 1:1`), optional `ProductionMode`, optional supplied historical sources.
- **Outputs**: Main topic, target audience, narrative purpose, organic act structure, key events, characters, locations, historical claims with evidence tiers, emotional progression, visual opportunities, audio requirements, complexity estimate, adaptive `Scene[]` and `Shot[]` skeletons.
- **Boundary**: Produces structured planning records only; never calls paid APIs automatically or invents citations.
- **Dependencies**: None (root planning module).

## 2. Podcast Production (`podcast-production`)
- **Purpose**: Turn scripts, interviews, and scholarly discussions into structured video-podcast episodes with dynamic speaker framing, waveform specs, chapter markers, and archival/2.5D/3D cutaway inserts.
- **Inputs**: `Project` (`podcast_config`), `Character[]` (hosts/guests), `AudioAsset[]` (with word-level timestamps), optional historical B-roll scenes.
- **Outputs**: `PodcastSegmentSpec[]`, speaker switching timeline, B-roll cutaway triggers, chapter metadata, subtitle cue alignment, waveform visualizer specs.
- **Boundary**: Emits timing/framing/layout specifications; actual audio synthesis and MP4 encoding run via Module 7 (`SpeechGenerationAdapter`, `TranscriptionAdapter`, `FFmpegRenderAdapter`).
- **Dependencies**: Module 1, Module 6.

## 3. 2.5D Animation (`animation-25d`)
- **Purpose**: Plan layered parallax storytelling compositions (foreground / midground / background / atmosphere) with depth factors, camera drift, cutout rigging notes, and subtle atmospheric FX.
- **Inputs**: `Scene`, `Shot[]`, `Environment`, `Character[]`, `OutputFormat`.
- **Outputs**: `ParallaxLayerSpec[]`, foreground/background separation masks, depth-sorted motion instructions, I2V/still plate prompts with Wardrobe-Rule consistency locks.
- **Boundary**: Distinct from true 3D geometry—explicitly declares `2.5D parallax` rather than faking full 3D camera parallax claims.
- **Dependencies**: Module 1, Module 5.

## 4. Realistic 3D Animation (`animation-3d`)
- **Purpose**: Plan photorealistic cinematic 3D environments, character acting/blocking, crowd simulation, physical materials/weathering, cloth/smoke/weather dynamics, and Blender/Three.js scene specs.
- **Reuses**: 21 MovieLook skills (`movielookSkills.ts`) + 30 Advanced Realism skills (`realismSkills.ts`).
- **Inputs**: `Scene` (`scene_3d`), `Character[]`, `Environment`, realism presets, `OutputFormat`.
- **Outputs**: `Scene3DSpec`, lighting Kelvin plan, camera rig keyframes, procedural/Blender scene validation manifest, EXR/MP4 render job specs.
- **Boundary**: Planning and spec generation stay on Control Plane; heavy Cycles/Eevee renders execute exclusively via external `BlenderRenderAdapter`.
- **Dependencies**: Module 1, Module 5.

## 5. Cinematography (`cinematography`)
- **Purpose**: Enforce coherent visual grammar across Podcast, 2.5D, 3D, and Hybrid shots—angles, lens focal lengths (`14mm–135mm`), DOF, camera physics, movement motivation, framing rules per aspect ratio (`16:9`, `9:16`, `1:1`), lighting Kelvin continuity, and 180-degree axis rules.
- **Reuses**: `generate_cinematic_camera_plan`, `generate_lighting_plan`, `PACKAGED_CAMERA_TEMPLATES`.
- **Inputs**: `Scene`, `Shot[]`, `Environment`, `ProductionMode`, `OutputFormat`.
- **Outputs**: Completed `Shot` optical fields (`camera_angle`, `camera_movement`, `composition`, `lens_guidance`, `lighting`, `continuity_requirements`, `transition`).
- **Boundary**: Never mixes incompatible lighting temperatures or period architectural motifs without an explicit transition justification.
- **Dependencies**: Module 1.

## 6. Audio Production (`audio-production`)
- **Purpose**: Voice-first audio architecture covering narration, dramatized dialogue labeling, podcast host/guest tracks, period-plausible ambience, foley sync, music policy enforcement (`no_music | vocal_only_nasheed | minimal_acoustic | ambient_drone`), silence intervals, loudness targets (LUFS), and word-level timestamps for lip-sync separation and captions.
- **Reuses**: `generate_soundscape_plan`, `generate_music_direction`, `generate_narration_and_dialogue`, `PACKAGED_AUDIO_TEMPLATES`.
- **Inputs**: `Scene[]`, `Shot[]`, `Character[]`, `MusicPolicy`, `LanguageDirective`.
- **Outputs**: `AudioAsset[]` specs, `ShotAudioCue[]` (with J/L cuts), timestamped `AudioSegmentAlignment[]`, lip-sync separation markers.
- **Boundary**: Never marks TTS or mixed audio as `rendered` until an adapter returns verified audio bytes.
- **Dependencies**: Module 1.

## 7. Rendering Orchestration (`rendering-orchestration`)
- **Purpose**: Manage the `RenderJob` lifecycle state machine (`DRAFT → VALIDATING → QUEUED → PROCESSING → RENDERING → ASSEMBLING → QUALITY_CHECK → COMPLETED | FAILED | CANCELLED`), adapter discovery, idempotency, retry/backoff/timeouts, allowlisted payload validation, and signed webhook updates.
- **Inputs**: Approved `Project` / `Scene` / `Shot` / `AudioAsset` specs + target `RenderAdapter`.
- **Outputs**: Persistent `RenderJob` state transitions, dispatched jobs to external Render Agent, registered `OutputAsset` records.
- **Boundary**: Runs **no** arbitrary shell commands and **no** GPU renders inside Cloudflare Workers. All execution goes through typed `RenderAdapter` interfaces.
- **Dependencies**: Modules 2, 3, 4, 5, 6, 9 (pre-queue gate).

## 8. Post Production (`post-production`)
- **Purpose**: Assemble rendered clips, audio stems, subtitles, chapter markers, ACES/LUT color grading guidance, loudness normalization specs (`ffmpeg_loudnorm_lufs`), thumbnail specs, and final delivery manifests across `16:9`, `9:16`, and `1:1`.
- **Reuses**: `generate_editing_timeline`, `export_production_package`.
- **Inputs**: Rendered `OutputAsset[]`, `AudioAsset[]`, `Project.output_format`, `LanguageDirective`.
- **Outputs**: Contiguous EDL timeline, allowlisted `FFmpegRenderAdapter` assembly jobs, subtitle track specs (SRT/VTT), delivery `production_manifest`.
- **Boundary**: Never fabricates missing video clips; assembly jobs fail validation if required upstream assets remain `prompt_only` or `spec_only`.
- **Dependencies**: Modules 6, 7.

## 9. Quality Control (`quality-control`)
- **Purpose**: Dual-gate verification before rendering (`VALIDATING`) and after rendering (`QUALITY_CHECK`): Islamic visual safeguards, Prophet Muhammad ﷺ depiction hard blocks, anachronism detection, century/period mixing checks, character/environment continuity audits, audio loudness checks, subtitle sync verification, and honest `prompt_only` vs `rendered` verification.
- **Reuses**: `safeguards.ts`, `run_historical_qa`, `run_documentary_quality_check`, `continuityRules` / `continuityWarnings`.
- **Inputs**: `Project`, `Scene[]`, `Shot[]`, `Character[]`, `Environment[]`, `AudioAsset[]`, `OutputAsset[]`.
- **Outputs**: Structured pass/fail report, `IslamicSafeguardSummary`, actionable blocker list, `qc_passed` status on `OutputAsset`.
- **Boundary**: Any unresolved `prophetDepictionBlocked` or fabricated-quote blocker hard-stops `RenderJob` submission.
- **Dependencies**: All modules (1–8).
