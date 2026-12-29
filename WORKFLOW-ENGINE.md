# HIWS Workflow Engine (`WORKFLOW-ENGINE.md`)

Phase 10 introduces a deterministic, step-based **AI Workflow Orchestration Engine** (`src/services/workflowEngine.ts`) backed by Dexie IndexedDB Schema v8.

## Design Principles
- **Planning & Orchestration Only**: HIWS coordinates research, visual planning, scene breakdowns, cinematography, audio, and historical QA. It does **not** render finished videos, images, or audio files.
- **Honest Execution Modes**: Every run explicitly records whether it ran in `local-rule-based` mode (deterministic templates/rules — offline, free, no LLM called) or `external-ai` mode (server-proxied BYOK provider after explicit user approval).
- **Never Silently Skip Failures**: Input validation errors, missing dependencies, safeguard blocks, or upstream provider errors immediately pause/fail the run and expose **Retry Step**.
- **Acyclic Graph Safety**: `validateWorkflowGraph()` uses Kahn's topological sort to reject duplicate step keys, missing dependencies, self-dependencies, and circular dependencies before saving or running.

## Step Types
1. **Research (`research`)**: Historical research, Source verification, Claim validation, Timeline creation
2. **Visual (`visual`)**: Character design, Costume design, Architecture design, Environment design
3. **Production (`production`)**: Script analysis, Scene breakdown, Shot planning, Storyboard specification, Camera planning, Lighting planning, Audio planning
4. **Quality (`quality`)**: Historical QA, Islamic source verification, Anachronism detection, Character continuity, Environment continuity
5. **Export (`export`)**: Markdown, JSON, CSV, Production package

## Human Approval Gates
Sensitive steps automatically pause in `waiting_approval` status:
- `disputed_claims` — Disputed historical claims, hadith grading, or scholarly disagreements
- `fictionalized_dialogue` — Dramatized dialogue reconstructions
- `uncertain_visual` — Uncertain architecture, costume, or visual reconstruction specs
- `external_provider_send` — Data egress to an external AI provider
- `final_export` — Final production package export

Approvals and rejections (with optional reviewer notes) persist in the `executionApprovals` IndexedDB table.

## Persistence (Dexie Schema v8)
Added 8 non-destructive tables alongside all 57 Phase 1–7 tables (65 total):
- `workflows`, `workflowVersions`, `workflowSteps`
- `workflowRuns`, `workflowStepResults`, `executionApprovals`
- `aiProviderConfigs`, `integrationRegistry`
