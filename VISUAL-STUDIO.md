# Phase 4: Historical Visual Production Studio (`VISUAL-STUDIO.md`)

## Scope & Honest Limitations
The **Historical Visual Production Studio** is a **visual planning and prompt-engineering system** stored locally in IndexedDB.
- It **is** a structured specification builder for characters, reusable Character Bibles, costumes, architecture, environments, visual style presets, references, and 11-section AI prompts.
- It **is not** a 3D rendering engine, an image generator, or a video renderer, and it requires **zero paid external APIs**.

## Islamic Historical Visual Safeguards
Enforced live in `src/services/visualProduction.ts`, the Character Designer, and the Prompt Builder:
1. **Never visually depict Prophet Muhammad ﷺ**, never invent his physical appearance, and never generate fictional quotations attributed to him. Matching requests are **blocked** from saving, copying, or exporting.
2. **Historical figure distinction**: Non-prophetic historical and religious figures display a safeguard note requiring separation between verified portrait evidence and artistic reconstruction.
3. **Visual Style vs. Historical Evidence**: Every prompt and style preset explicitly separates **Evidence Level** (`Directly documented`, `Supported by multiple sources`, `Reasonable reconstruction`, `Artistic interpretation`, `Unknown`) from **Visual Style** (rendering language only).

## Modules & Schema v4 Tables (8 New Tables, 30 Total)
- `characterProfiles` — Basic info, physical design, turnaround descriptions, color palette, accessories, optional safe `http(s)` reference image URLs, evidence level, Phase 3 links.
- `characterConsistencySheets` — Reusable Character Bibles across scenes and projects (MD/JSON export).
- `costumeProfiles` — Period materials, fabrics, layers, headwear, footwear, accessories, construction details, and 6 variation contexts (`Daily life`, `Formal occasions`, `Travel`, `Military context`, `Work`, `Seasonal clothing`).
- `architectureProfiles` — All 10 building types (`Residential buildings`, `Palaces`, `Mosques`, `Markets`, `Schools`, `Fortifications`, `Roads`, `Farms`, `Public spaces`, `Workshops`).
- `environmentProfiles` — All 9 environment kinds (`City`, `Village`, `Desert`, `Oasis`, `Mountain`, `Farmland`, `Coast`, `Interior`, `Battlefield environment`).
- `visualStyles` — 7 editable style presets (`Historical documentary realism`, `Photorealistic cinematic 3D`, `Stylized 3D animation`, `2.5D illustrated environment`, `Historical painting reconstruction`, `Educational animation`, `Minimal historical infographic`).
- `visualReferences` — Linked visual references with safe `http(s)` URL validation and citations.
- `visualPromptTemplates` — 10 prompt types producing structured 11-section prompts that remain **fully manually editable** before copy/export (MD/JSON).

## Anachronism & Accuracy Checks
`getVisualAccuracyWarnings()` automatically checks for missing period/region labels, high evidence levels without linked Phase 3 sources, uncited documented-figure portraits, and common modern anachronism keywords (e.g., `zipper`, `denim`, `plastic`, `neon`, `asphalt`, `skyscraper`).

## Backwards Compatibility & Security
- Schema v3 → v4 is strictly non-destructive: all 22 Phase 1–3 tables remain untouched, and `ensurePhase4Defaults()` only populates empty Phase 4 tables.
- Backup validation accepts v1, v2, v3, and v4 JSON backups.
- Optional URLs are validated strictly to `http:`/`https:`. Zero `dangerouslySetInnerHTML`.
