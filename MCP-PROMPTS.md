# HIWS MCP Prompts Reference (Phase 8)

All 11 reusable prompts embed the HIWS safeguards footer reminding AI clients never to fabricate citations, invent hadith gradings, claim unsupported `ijma`, or depict Prophet Muhammad ﷺ.

| Prompt Name | Category | Required Arguments |
| :--- | :--- | :--- |
| `historical-documentary` | Research | `topic`, `period` (optional: `duration`) |
| `islamic-history-research` | Research | `topic`, `period` |
| `historical-city-reconstruction` | Research | `city`, `period` |
| `historical-character-design` | Visual Design | `role`, `period`, `region` |
| `historical-costume-design` | Visual Design | `socialContext`, `period`, `region` |
| `architecture-reconstruction` | Visual Design | `buildingType`, `period`, `region` |
| `cinematic-3d-scene` | Production & Audio | `sceneDescription`, `period` (optional: `cameraStyle`) |
| `2.5d-storyboard` | Production & Audio | `sceneTitle`, `narrative` |
| `documentary-narration` | Production & Audio | `topic`, `period` (optional: `tone`) |
| `historical-soundscape` | Production & Audio | `environment`, `period` |
| `historical-quality-check` | Quality Control | `targetPeriod`, `draftContent` |
