# Predefined Workflow Examples (`WORKFLOW-EXAMPLES.md`)

HIWS ships 5 editable, version-controlled starter workflows seeded non-destructively into Dexie Schema v8.

## A. Historical Documentary (`wf-historical-documentary`, 11 steps)
- Inputs: topic, period, region, target duration (sec), optional sources.
- Gates: `source_verify` (disputed claims), `scene_breakdown` (dramatized dialogue), `visual_plan` (uncertain visual), `export` (final export).

## B. Historical Character Production (`wf-character-production`, 7 steps)
- Inputs: character role, period, region, social context, optional sources.
- Safeguard: Strictly blocks visual depiction of Prophet Muhammad ﷺ.

## C. Historical City Reconstruction (`wf-city-reconstruction`, 7 steps)
- Inputs: city, period, geography, available evidence.
- Gates: `street_design` (uncertain visual), `anachronism_qa` (final export).

## D. 3D Animated Educational Video (`wf-3d-educational-video`, 11 steps)
- Inputs: title, period, script, target duration (sec), visual style.
- Produces planning breakdowns, bibles, storyboard specs, camera/lighting/audio plans — no video rendering.

## E. Islamic History Verification (`wf-islamic-verification`, 8 steps)
- Inputs: claim, period, optional Qur'an references, optional hadith references, historical sources.
- Safeguards: Never auto-declares `ijma` or fabricates `sahih`/`hasan`/`da'if` gradings without supplied evidence.
- Gates: `hadith_grading`, `disagreement`, `final_report`.
