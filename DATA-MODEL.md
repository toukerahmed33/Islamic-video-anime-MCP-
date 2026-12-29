# Data Model — HIWS IndexedDB (`hiws-studio-db`)

Schema Version: **`8`** (managed via non-destructive Dexie.js v4 migrations in `src/db/database.ts`, **65 tables total**).

| Table | Primary Key | Secondary Indexes | Purpose |
| :--- | :--- | :--- | :--- |
| `skills` | `id` | `name, categoryId, status, enabled, version, updatedAt, *tags` | User-managed Agent Skills `SKILL.md` records with structured 9-section instructions |
| `skillVersions` | `id` | `skillId, version, status, savedAt` | Non-destructive version history snapshots for skills |
| `skillCategories` | `id` | `name, isCustom, orderIndex` | 13 predefined categories (A–M) plus custom categories |
| `skillDependencies` | `id` | `skillId, dependsOnSkillId` | Directed prerequisite relationships between skills (cycle-checked) |
| `skillTestRuns` | `id` | `skillId, skillVersion, createdAt` | Local execution simulator test runs and generated instruction packages |
| `periods` | `id` | `name, orderIndex` | 8 core historical periods with architectural & clothing guardrails (Phase 1) |
| `cities` | `id` | `slug, name, period, confidenceLevel` | Period-separated city profiles (Phase 1) |
| `historicalSources` | `id` | `title, period, category, sourceType, evidenceType, confidenceLevel, updatedAt` | Sources & references with Phase 3 bibliographic metadata |
| `claims` | `id` | `sourceId, period, evidenceType, confidenceLevel` | Legacy Phase 1 discrete claims ledger (preserved non-destructively) |
| `historicalPeriods` | `id` | `name, region, startDate, endDate, updatedAt` | Phase 3 periods supporting BCE, CE, centuries, and approximate dates |
| `historicalEvents` | `id` | `title, periodId, locationId, dateText, confidenceLevel, updatedAt` | Phase 3 events with causes, consequences, participants, sources, and confidence |
| `historicalFigures` | `id` | `name, periodId, historicalRole, confidenceLevel, updatedAt` | Phase 3 biographies with approximate dates and uncertainty notes |
| `historicalClaims` | `id` | `category, verificationStatus, epistemicType, relatedPeriodId, relatedEventId, relatedFigureId, relatedLocationId, updatedAt` | Phase 3 multi-source claim verification (supporting vs contradicting sources) |
| `historicalLocations` | `id` | `historicalName, modernName, region, periodId, updatedAt` | Phase 3 historical geography with optional validated coordinates |
| `historicalRelationships` | `id` | `sourceType, sourceId, relationType, targetType, targetId, createdAt` | Phase 3 typed cross-links across knowledge entity types |
| `islamicReferences` | `id` | `reportCategory, verificationStatus, surahName, hadithCollection, updatedAt` | Phase 3 Islamic source verification across 8 separated report categories |
| `characterProfiles` | `id` | `name, historicalStatus, periodId, region, evidenceLevel, updatedAt` | Phase 4 historical character profiles with turnaround views & evidence links |
| `costumeProfiles` | `id` | `name, periodId, region, socialContext, evidenceLevel, updatedAt` | Phase 4 historical costume specs & variation contexts |
| `architectureProfiles` | `id` | `name, buildingType, periodId, region, evidenceLevel, updatedAt` | Phase 4 architecture specs across 10 building types |
| `environmentProfiles` | `id` | `name, environmentKind, periodId, geography, evidenceLevel, updatedAt` | Phase 4 environment specs across 9 environment kinds |
| `visualStyles` | `id` | `name, isDefault, updatedAt` | Phase 4 editable visual style presets (7 defaults, distinct from evidence) |
| `visualReferences` | `id` | `title, targetType, targetId, evidenceLevel, updatedAt` | Phase 4 visual reference records with validated `http(s)` URLs |
| `characterConsistencySheets` | `id` | `characterId, title, updatedAt` | Phase 4 reusable Character Bibles across scenes and projects |
| `visualPromptTemplates` | `id` | `title, promptType, visualStyleId, evidenceLevel, updatedAt` | Phase 4 structured 11-section editable visual prompts |
| `productionProjects` | `id` | `title, category, status, historicalPeriod, updatedAt` | Phase 5 video production projects (10 categories) |
| `scripts` | `id` | `projectId, title, updatedAt` | Phase 5 verbatim scripts, chapters, and rule-based analysis review |
| `productionScenes` | `id` | `projectId, sceneNumber, sceneCode, title, period, updatedAt` | Phase 5 project-specific ordered scenes with Phase 3/4 link snapshots |
| `shots` | `id` | `projectId, sceneId, shotNumber, shotType, updatedAt` | Phase 5 shots & 13-section cinematic prompts |
| `storyboardPanels` | `id` | `projectId, sceneId, shotId, panelOrder, updatedAt` | Phase 5 editable storyboard frame placeholders |
| `dialogueTracks` | `id` | `projectId, sceneId, trackType, speaker, updatedAt` | Phase 5 character dialogue, announcements, ambient, SFX & music tracks |
| `narrationTracks` | `id` | `projectId, sceneId, trackType, speaker, updatedAt` | Phase 5 narrator tracks with dramatized/attribution flags |
| `sceneContinuity` | `id` | `projectId, sceneId, status, updatedAt` | Phase 5 continuity tracking states & warning overrides |
| `productionExports` | `id` | `projectId, exportType, exportedAt` | Phase 5 recorded export package history |
| `cameraPlans` | `id` | `projectId, sceneId, shotId, lensPresetId, cameraAngle, cameraMovement, updatedAt` | Phase 6 14-field camera planning engine per scene/shot |
| `lensPresets` | `id` | `name, focalLengthMm, isBuiltIn, updatedAt` | Phase 6 6 built-in + custom optical lens presets |
| `lightingPlans` | `id` | `projectId, sceneId, shotId, lightingType, lookPresetId, updatedAt` | Phase 6 13 lighting types with structured lighting fields |
| `cinematicLooks` | `id` | `name, isBuiltIn, updatedAt` | Phase 6 8 built-in + custom cinematic look presets |
| `audioPlans` | `id` | `projectId, sceneId, shotId, type, volumePriority, updatedAt` | Phase 6 7 audio plan cue types with timing & spatial notes |
| `soundLibrary` | `id` | `name, category, updatedAt` | Phase 6 12-category sound asset reference library |
| `voiceProfiles` | `id` | `projectId, voiceIdentity, language, updatedAt` | Phase 6 voice continuity profiles across scenes |
| `musicDirections` | `id` | `projectId, sceneId, title, isArtisticInterpretation, updatedAt` | Phase 6 music directions with modern anachronism detection |
| `audioMixPlans` | `id` | `projectId, sceneId, title, updatedAt` | Phase 6 audio mixing priority/level/ducking specification plans |
| `projectMemory` | `id` | `projectId, category, title, version, updatedAt, *tags` | Phase 7 6-category project memory entries with sources & uncertainty notes |
| `characterBibles` | `id` | `projectId, stableCharacterId, name, version, updatedAt` | Phase 7 reusable Character Bibles with forbidden changes & scene links |
| `environmentBibles` | `id` | `projectId, stableEnvironmentId, location, historicalPeriod, version, updatedAt` | Phase 7 reusable Environment Bibles with lighting/materials/rules |
| `continuityRules` | `id` | `projectId, level, scope, enabled, updatedAt` | Phase 7 `Mandatory`/`Preferred`/`Optional`/`Prohibited` rules |
| `continuityWarnings` | `id` | `projectId, sceneId, status, fingerprint, detectedAt, updatedAt` | Phase 7 non-destructive checker findings preserving resolutions |
| `productionDecisions` | `id` | `projectId, status, decisionDate, version, updatedAt` | Phase 7 creative/historical decision ledger with superseding links |
| `memoryVersions` | `id` | `projectId, entityType, entityId, version, savedAt` | Phase 7 version history snapshots for memory, bibles & decisions |
| `memoryRelationships` | `id` | `projectId, sourceType, sourceId, targetType, targetId, createdAt` | Phase 7 manual knowledge graph edges merged with auto-inferred links |
| `contextPackages` | `id` | `projectId, format, createdAt` | Phase 7 exported AI Context Package snapshot history |
| `workflows` | `id` | `name, category, status, version, isBuiltIn, updatedAt, *tags` | Phase 10 reusable workflow definitions (5 built-in + custom) |
| `workflowVersions` | `id` | `workflowId, version, savedAt` | Phase 10 workflow definition version history |
| `workflowSteps` | `id` | `workflowId, stepKey, orderIndex, stepType, approvalGate` | Phase 10 ordered DAG steps with dependencies and approval gates |
| `workflowRuns` | `id` | `workflowId, status, executionMode, providerId, startedAt, updatedAt` | Phase 10 execution run records (`local-rule-based` or server-proxied) |
| `workflowStepResults` | `id` | `runId, workflowId, stepKey, status, startedAt` | Phase 10 per-step outputs, warnings, and timestamps |
| `aiProviderConfigs` | `id` | `providerName, connectionStatus, enabled, updatedAt` | Phase 10 provider configuration metadata (never stores API keys) |
| `integrationRegistry` | `id` | `name, category, connectionStatus, isBuiltIn, updatedAt` | Phase 10 built-in and planned external integration entries |
| `executionApprovals` | `id` | `runId, workflowId, stepKey, decision, decidedAt` | Phase 10 human-in-the-loop approval gate audit log |
| `characters` | `id` | `name, category, period, region, historicalConfidence` | Reusable anonymous historical archetype profiles (Phase 1) |
| `environments` | `id` | `name, period, cityOrRegion, confidenceLevel` | Reusable architectural/natural environment specifications |
| `scenes` | `id` | `title, sceneType, period, historicalStatus, updatedAt` | Production scene specifications (2.5D, 3D, documentary) |
| `templates` | `id` | `kind, category, name, period, *tags` | Camera, lighting, audio, editing, prompt, and costume templates |
| `assets` | `id` | `assetKind, category, title, period, updatedAt` | Project Memory ledger records with embedded version history array |
| `settings` | `key` | — | Local studio preferences (never stores server secrets or API keys) |

## Non-Destructive Migration History (v1 → v8)
- **v1 → v2**: Added `skillCategories`, `skillDependencies`, `skillTestRuns`; backfilled skill metadata.
- **v2 → v3**: Added 7 Phase 3 knowledge tables; extended `historicalSources`; backfilled non-destructively.
- **v3 → v4**: Added 8 Phase 4 Visual Production Studio tables.
- **v4 → v5**: Added 9 Phase 5 Scene Builder & Storyboard tables.
- **v5 → v6**: Added 9 Phase 6 Cinematography & Audio Production tables.
- **v6 → v7**: Added 9 Phase 7 Project Memory & Continuity tables.
- **v7 → v8**: Added 8 Phase 10 Workflow Orchestration tables (`workflows`, `workflowVersions`, `workflowSteps`, `workflowRuns`, `workflowStepResults`, `aiProviderConfigs`, `integrationRegistry`, `executionApprovals`) and seeded 5 built-in workflows idempotently.

## Validation & Backup Formats
All imports and saves pass strict **Zod 4** schemas in `src/validators/schemas.ts`. Backup imports enforce a **25 MB** size cap and run `detectBackupDuplicates()` before modifying any records.
- Full Workspace Backup (`hiws-backup` JSON, all 65 tables)
- Selected Project Backup (JSON)
- Skills Library Package (`hiws-skill-package` ZIP)
- Historical Library Export (JSON)
- Project Memory Export (`hiws-project-memory-v7` JSON)
- Scene Templates Export (JSON)
