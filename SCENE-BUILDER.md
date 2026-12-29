# Phase 5: Scene Builder & Storyboard Engine (`SCENE-BUILDER.md`)

## Scope & Honest Limitations
The **Scene Builder & Storyboard Engine** is a local-first **pre-production planning system** stored in IndexedDB.
- It **is** a structured planner turning scripts and narratives into video production projects, ordered scenes, shots, storyboard placeholders, continuity checks, audio/dialogue tracks, 13-section cinematic prompts, and exportable packages.
- It **is not** a video renderer, animation renderer, or external AI video generator.
- **Rule-Based Script Analysis**: Script analysis (`analyzeScriptRuleBased`) is deterministic regex/pattern extraction with **no AI model connected**. Users review and edit every extracted element.
- **Honest Storyboard Frames**: Image generation is not performed in-app; storyboard cards render editable text frame placeholders (`aspect-video`) rather than fake generated images. Storyboards export reliably as Markdown or printable PDF (`window.print()`).

## Database Schema v5 (9 New Tables → 39 Total)
Phase 1's existing `scenes` table (reusable Scene Templates) is preserved non-destructively with zero data loss. Phase 5 adds:
- `productionProjects` — Video production projects across 10 categories (`Historical documentary`, `Islamic history`, `Educational video`, `Historical storytelling`, `2D animation`, `2.5D animation`, `3D animation`, `Short film`, `Social media reel`, `Explainer video`).
- `scripts` — Verbatim preserved original script (manual/Markdown/TXT), organized chapters, and editable rule-based analysis review.
- `productionScenes` — Project-specific ordered scenes with duplication, reordering, transition notes, and Phase 3/4 link timestamp snapshots.
- `shots` — Multiple shots per scene (11 shot types, 10 camera movements) plus editable 13-section cinematic prompts.
- `storyboardPanels` — Reorderable, duplicable storyboard cards optionally linked to shots.
- `narrationTracks` & `dialogueTracks` — 6 separated track types (`Narrator`, `Character dialogue`, `Background announcements`, `Ambient sound`, `Sound effects`, `Music`) with dramatized/reconstructed attribution flags.
- `sceneContinuity` — Per-scene appearance, costume, location, props, environment, weather, time-of-day, lighting, boundary states, and user warning override notes.
- `productionExports` — Local history log of exported packages.

## Continuity & Linked Profile Protection
- Automatically flags costume jumps, unassigned characters appearing in shots, environment/time-of-day shifts without transition notes, and period mismatches.
- Tracks `updatedAt` snapshots for linked Phase 3 Historical Sources and Phase 4 Character, Costume, Architecture, and Environment profiles. When a linked profile changes, HIWS raises an update warning and **never silently overwrites** existing scene specs.

## Dynamic Durations & Cinematic Prompts
- Scene durations sum actual linked shot durations (falling back to manual estimate only when a scene has zero shots), with mismatch and target-duration warnings. Zero arbitrary fixed durations.
- Cinematic Shot Prompts emit all 13 sections (`Historical Context`, `Character Identity`, `Costume`, `Environment`, `Action`, `Camera`, `Lens`, `Lighting`, `Composition`, `Motion`, `Visual Style`, `Continuity Constraints`, `Negative Instructions`) and enforce live Islamic visual safeguards.

## Exports
- Complete Project JSON, Scene Breakdown Markdown, Formula-Safe Shot List CSV, Storyboard Document Markdown (plus Print/PDF), Individual Scene Prompts, Character/Environment References, and Complete Production Package Markdown.
