# Data Model — HIWS Motion Studio

> Note: Existing [`DATA-MODEL.md`](./DATA-MODEL.md) documents the original studio domain model and is preserved untouched. This file (`DATA_MODEL.md`) maps the **verified current Dexie v4 database** alongside the **new Phase 01 Motion Studio typed interfaces** in [`src/types/motionStudio.ts`](./src/types/motionStudio.ts).

---

## 1. Current Verified Storage Architecture

- **Browser Database**: Dexie.js `^4.4.7` (IndexedDB)
  - Database name: `hiws-studio-db` (`HIWS_DB_NAME`)
  - Schema version: `8` (`HIWS_SCHEMA_VERSION`)
  - Table count: **65 tables** verified in `src/db/database.ts`
  - Key security rule: **Zero plaintext API keys** are ever stored in IndexedDB (`AiProviderConfigRecord.apiKeyStatus` stores only `'not_required' | 'missing' | 'configured_server_env'`).
- **Server / Worker Storage**: **Stateless** today (`server.ts` holds only bounded in-memory `Map` rate-limit buckets, max 5,000 entries; Cloudflare Worker holds zero database state).
- **Planned Persistence (Phase 05+)**: Control-plane `RenderJob` and `OutputAsset` records will require durable cloud persistence (e.g., Cloudflare D1 / R2 or external database) **only** when asynchronous remote Render Agents are connected—without breaking offline local-first IndexedDB usage.

---

## 2. Existing Core IndexedDB Record Groups (Preserved Unchanged)

| Domain | Key Tables / Records (`src/types/models.ts`) |
|---|---|
| **Skills & Templates** | `skills`, `skillVersions`, `skillTags`, `templates`, `backups` |
| **Historical Research** | `periods`, `cities`, `timelineEvents`, `sources`, `historicalClaims`, `anachronismRules` |
| **Visual Production** | `characters`, `costumes`, `architectureAssets`, `environments`, `styleGuides`, `visualReferences`, `visualPrompts` |
| **Scene & Storyboard** | `projects`, `scenes`, `shots`, `storyboards`, `sceneContinuityLinks` |
| **Cinema & Audio** | `cameraPlans`, `lightingPlans`, `voiceProfiles`, `dialogueLines`, `ambienceBeds`, `foleyCues`, `musicCues`, `audioMixes` |
| **Memory & Continuity** | `memoryEntries`, `characterBibles`, `environmentBibles`, `continuityRules`, `continuityWarnings`, `productionDecisions`, `memoryVersions`, `memoryRelationships`, `contextPackages` |
| **Workflows & Integrations** | `workflows`, `workflowVersions`, `workflowSteps`, `workflowRuns`, `workflowStepResults`, `aiProviderConfigs`, `integrationRegistry`, `executionApprovals` |

*(Existing IDs are mapped via optional `legacy_hiws_project_id`, `legacy_character_bible_id`, and `legacy_environment_bible_id` links so no migration destroys existing data.)*

---

## 3. New Phase 01 Motion Studio Entities (`src/types/motionStudio.ts`)

### Entity Relationship Diagram

```text
Project (1) ───────< (N) Scene (1) ───────< (N) Shot
   │                      │                      │
   │                      ├── Environment (N:1)  ├── AudioAsset (0..N via ShotAudioCue)
   │                      ├── Character (M:N)    └── OutputAsset (0..N, rendered_asset_id)
   │                      └── AudioAsset (0..N)
   │
   ├──< (N) Character
   ├──< (N) Environment
   ├──< (N) AudioAsset
   ├──< (N) RenderJob ────── (N:1) RenderAdapter
   └──< (N) OutputAsset
```

### Canonical Entity Definitions

1. **`Project`**
   - Primary key: `project_id`
   - Mode & Format: `production_mode` (`podcast | 2.5d | 3d | hybrid`), `output_format` (`16:9 | 9:16 | 1:1`), `fps`, `resolution`
   - Historical lock: `historical_period_id`, `region`, `year_range`, `target_audience`, `narrative_purpose`
   - Language & Policy: `language: LanguageDirective`, `music_policy: MusicPolicy`, optional `podcast_config: PodcastConfig`
   - Integrity & Honesty: `safeguards: IslamicSafeguardSummary`, `approval_state`, `render_readiness` (`planning | ready_for_render | rendering | mastered`)
   - Relations: `character_ids[]`, `environment_ids[]`, `scene_ids[]`, optional `legacy_hiws_project_id`

2. **`Scene`**
   - Primary key: `scene_id`, Foreign key: `project_id`
   - Structure: `order_index`, `act_label`, `title`, `summary`, `duration_sec`, `emotional_tone`, `production_mode`
   - Historical lock: `historical_period_lock`, `evidence_tier`
   - Mode-specific specs: optional `parallax_layers: ParallaxLayerSpec[]`, optional `scene_3d: Scene3DSpec`, optional `podcast_segment: PodcastSegmentSpec`
   - Relations: `environment_id`, `character_ids[]`, `shot_ids[]`, `audio_asset_ids[]`
   - Integrity: `continuity_notes[]`, `safeguards`, `approval_state`

3. **`Shot`** *(all 19 Phase 02 required fields included)*
   - Required fields: `shot_id`, `scene_id`, `duration`, `narrative_purpose`, `visual_description`, `subject`, `character_ids`, `environment_id`, `camera_angle`, `camera_movement`, `composition`, `lens_guidance`, `lighting`, `motion_instructions`, `audio_cues`, `transition`, `generation_prompt`, `negative_prompt`, `continuity_requirements`
   - Supplementary non-breaking fields: `order_index`, `production_mode`, `output_format`, `execution_state`, `rendered_asset_id`, `approval_state`

4. **`Character`**
   - Primary key: `character_id`, optional `project_id`
   - Identity & Safeguard: `role`, `is_anonymous_archetype`, `visual_depiction_allowed` (hard-enforced `false` for prohibited sacred figures)
   - Continuity: `appearance_summary`, `age_range`, `costume_rules[]`, `color_palette[]`, `props[]`, `expression_notes`, `movement_notes`, `forbidden_changes[]`, `approved_variations[]`
   - Voice: `voice_profile_id`, `speaking_style`
   - Evidence: `evidence_tier`, `reference_asset_ids[]`, `legacy_character_bible_id`

5. **`Environment`**
   - Primary key: `environment_id`, optional `project_id`
   - Historical lock: `location_label`, `historical_period`, `region`, `evidence_tier`
   - Visual rules: `architecture_notes[]`, `geography_notes`, `materials[]`, `color_palette[]`, `default_lighting`, `weather_states[]`, `time_of_day_variants[]`, `background_elements[]`
   - Guardrails: `forbidden_anachronisms[]`, `continuity_rules[]`, `symbolic_safe_alternative`

6. **`AudioAsset`**
   - Primary key: `audio_asset_id`, Foreign keys: `project_id`, optional `scene_id`, `shot_id`, `character_id`
   - Track metadata: `track_type`, `language`, `script_text`, `voice_provider`, `voice_id`, `duration_sec`, `sample_rate_hz` (`44100 | 48000`), `channels` (`1 | 2`), `target_lufs`, `true_peak_dbtp`
   - Alignment: `segments: AudioSegmentAlignment[]` with optional word-level `AudioTimestampWord[]` for lip-sync separation and animated captions
   - Honesty: `execution_state` (`prompt_only | spec_only | queued_for_render | rendered | verified_master | failed`), `evidence_label`

7. **`RenderJob`**
   - Primary key: `job_id`, Idempotency key: `idempotency_key`
   - Target: `project_id`, optional `scene_id`, `shot_id`, `adapter_id`, `adapter_kind`, `operation: AllowlistedRenderOperation`
   - State machine: `status: RenderJobStatus` (`DRAFT | VALIDATING | QUEUED | PROCESSING | RENDERING | ASSEMBLING | QUALITY_CHECK | COMPLETED | FAILED | CANCELLED`)
   - Resilience: `retry_policy` (`max_attempts`, `backoff_ms`, `timeout_ms`), `attempt_count`, `progress`, `last_error`
   - Audit: `requested_by_actor`, `assigned_agent_id`, `webhook_callback_url`, timestamps

8. **`RenderAdapter`** *(interface hierarchy)*
   - Base contract: `RenderAdapter` (`healthCheck`, `validatePayload`, `submitJob`, `pollJob`, `cancelJob`)
   - Specialized adapters: `ImageGenerationAdapter`, `VideoGenerationAdapter`, `SpeechGenerationAdapter`, `TranscriptionAdapter`, `BlenderRenderAdapter`, `FFmpegRenderAdapter`

9. **`OutputAsset`**
   - Primary key: `asset_id`, Foreign keys: `project_id`, optional `scene_id`, `shot_id`, `job_id`
   - Honesty flags: `kind`, `execution_state`, `storage_provider` (`none_prompt_only | local_indexeddb | local_agent_disk | r2_private | s3_compatible`), `is_artistic_reconstruction`
   - Integrity & QC: `checksum_sha256`, `mime_type`, `size_bytes`, `width_px`, `height_px`, `duration_sec`, `fps`, `output_format`, `qc_passed`, `qc_notes[]`

---

## 4. Honesty Invariants

- A `Shot` with `generation_prompt` filled in **MUST NOT** create an `OutputAsset` with `execution_state: 'rendered'`.
- An `OutputAsset` marked `'rendered'` or `'verified_master'` **MUST** have a non-empty `storage_uri`, `checksum_sha256`, `mime_type`, and positive `size_bytes`.
- `is_artistic_reconstruction` defaults to `true` whenever `evidence_tier` is `'artistic_reconstruction'`, `'disputed'`, or `'unverified'`.
