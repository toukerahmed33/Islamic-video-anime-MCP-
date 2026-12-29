# Phase 6: Cinematography & Audio Production Engine

Pre-production planning and prompt engineering engine integrated with HIWS **Scene Builder & Storyboard Engine**.

> **Scope Boundary:** This module does **not** render footage, synthesize voices, compose finished music, download copyrighted audio, or mix audio files. All records stay local-first in browser IndexedDB (`hiws-studio-db`, Schema v6).

## Modules
- **Dashboard:** KPIs for Camera Plans, Shot Compositions, Lighting Setups, Lens Presets, Movement Presets, Audio Plans, Sound Library, Cinematic Looks, and recently edited production plans.
- **Camera & Lenses:** 14-field per-shot/per-scene camera plans (supporting all 8 angles: Eye-level, Low angle, High angle, Bird's-eye, Worm's-eye, Dutch angle, Overhead, POV) + 6 editable optical lens presets (`14mm`, `24mm`, `35mm`, `50mm`, `85mm`, `135mm`).
- **Lighting & Looks:** 13 lighting types with 9 structured fields + 8 editable reusable cinematic looks.
- **Audio & Sound:** 7 audio cue types (`Dialogue`, `Narration`, `Ambient sound`, `Foley`, `Sound effects`, `Music`, `Silence`) with audio timeline span & overrun warnings + 12-category Sound Library accepting user-supplied local paths or `http(s)://` references only.
- **Voice, Music & Mix:** Voice continuity profiles across scenes, Music Direction with modern-instrument anachronism detection and `Artistic Interpretation` tagging, and an editable Audio Mix Plan specification generator.
- **Integration & Prompts:** Live Scene/Shot integration matrix with missing production info warnings, **8-type structured Prompt Generator** (Islamic visual safeguards enforced), and Markdown/JSON package export.

## Dexie Schema v6 Migration (48 Tables)
Added non-destructively while preserving all 39 v1–v5 tables (including Phase 1 `cinematography`/`audio` templates):
- `cameraPlans`, `lensPresets`, `lightingPlans`, `cinematicLooks`, `audioPlans`, `soundLibrary`, `voiceProfiles`, `musicDirections`, `audioMixPlans`

## Tests
Run `npm test` to execute all unit suites including `src/services/cinemaAudio.test.ts`.
