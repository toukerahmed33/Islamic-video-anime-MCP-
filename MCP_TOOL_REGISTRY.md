# MCP Tool Registry — HIWS Motion Studio

Verified directly against `mcp-server/src/server.ts`, `mcp-server/src/tools/*.ts`, `mcp-server/src/resources/index.ts`, `mcp-server/src/prompts/index.ts`, and `src/mcp/server.ts`.

---

## 1. Current Verified Counts

| Surface | Worker / Stdio | Node.js Express (`/mcp`) | Notes |
|---|---|---|---|
| **MCP SDK** | `@modelcontextprotocol/server` `^2.6.0` | `@modelcontextprotocol/server` `^2.6.0` | Stateless Streamable HTTP |
| **Tools** | **57** standalone tools | **60** tools (+3 legacy compat) | Verified via `npm run test:mcp` |
| **Resources** | **15** static + **2** dynamic templates (**17**) | **17** | Includes `hiws://skills/{id}` and `hiws://cities/{slug}` |
| **Prompts** | **11** prompts | **11** prompts | Research, Visual Design, Production, QC |
| **Packaged Skills** | **81** skills | **81** skills | 11 core + 19 documentary + 21 MovieLook + 30 realism |

> **Synced with Adaptive Character Architect**: `mcp-server/src/index.ts` discovery `note` matches exact registered totals (**57 standalone / 60 Express tools**).

---

## 2. Existing Registered Tools (Preserved 100%)

### A. Historical Knowledge (`mcp-server/src/tools/historical.ts` — 5 tools)
1. `get_period_profile`
2. `get_city_profile`
3. `verify_historical_claim`
4. `search_knowledge_library`
5. `get_historical_timeline`

### B. Visual Planning (`mcp-server/src/tools/visual.ts` — 2 tools)
6. `create_character_profile`
7. `create_environment_profile`

### C. Production & QA (`mcp-server/src/tools/production.ts` — 5 tools)
8. `generate_scene_breakdown`
9. `generate_3d_scene_prompt`
10. `generate_camera_plan`
11. `generate_audio_plan`
12. `run_historical_qa`

### D. Workflow Orchestration (`mcp-server/src/tools/workflows.ts` — 7 tools)
13. `list_workflows`
14. `get_workflow_details`
15. `validate_workflow`
16. `prepare_workflow_execution`
17. `execute_local_workflow`
18. `get_workflow_run_status`
19. `export_workflow_result`

### E. Auto Skill Router & Full-Instruction Delivery (`mcp-server/src/tools/skills.ts` — 6 tools)
20. `list_skills` (lightweight index of 81 skills)
21. `get_skill` (full instructions for 1–8 skills)
22. `build_movielook_pack` (10-term Three.js MovieLook pack)
23. `build_realism_boost_pack` (30-skill hybrid realism pack, Phases 1–6)
24. `select_skills_for_script` (automatic DAG selector across 81 skills)
25. `build_video_production_pack` (ordered multi-skill instruction pack)

### F. Documentary Animation Engine (`mcp-server/src/tools/documentary.ts` — 16 tools)
26. `analyze_documentary_script`
27. `build_story_structure`
28. `extract_historical_claims`
29. `create_character_bible`
30. `create_environment_bible`
31. `generate_shot_list`
32. `generate_storyboard_prompts`
33. `generate_cinematic_camera_plan`
34. `generate_animation_instructions`
35. `generate_lighting_plan`
36. `generate_soundscape_plan`
37. `generate_music_direction`
38. `generate_narration_and_dialogue`
39. `generate_editing_timeline`
40. `run_documentary_quality_check`
41. `export_production_package`

### G. Motion Studio Core, Podcast, Animation, Render Queue, Delivery, QC & Character Architect (`mcp-server/src/tools/motionStudio.ts` — 16 tools)
42. `analyze_production_script` *(Phase 02)*
43. `generate_shot_sequence` *(Phase 02)*
44. `create_documentary_storyboard` *(Phase 02)*
45. `generate_production_blueprint` *(Phase 02)*
46. `generate_production_timeline` *(Phase 02)*
47. `create_podcast_episode_plan` *(Phase 03 — `spec_only`)*
48. `generate_podcast_visual_layout` *(Phase 03 — `spec_only`)*
49. `build_parallax_layer_plan` *(Phase 04 — `spec_only`)*
50. `generate_blender_scene_spec` *(Phase 04 — `spec_only`)*
51. `create_render_job` *(Phase 05 — Control Plane)*
52. `get_render_job_status` *(Phase 05 — Control Plane)*
53. `cancel_render_job` *(Phase 05 — Control Plane)*
54. `list_render_adapters` *(Phase 05 — zero secrets)*
55. `assemble_post_production_package` *(Phase 06 — allowlisted FFmpeg manifest & upstream gate)*
56. `run_production_qc_gate` *(Phase 07 — `VALIDATING` & `QUALITY_CHECK` automated hard-block gates)*
57. `build_adaptive_character_spec` *(Adaptive Character Architect — 7-stage hybrid DNA spec `spec_only`)*

### H. Legacy Compatibility Tools (`src/mcp/server.ts` — 3 Express-only aliases)
- `list_historical_periods`
- `validate_skill_frontmatter`
- `build_scene_spec_outline`

---

## 3. Existing Resources (17) & Prompts (11)

- **Static Resources (15)**: `hiws://about`, `hiws://skills/catalog`, `hiws://history/periods`, `hiws://history/timelines`, `hiws://history/cities`, `hiws://history/architecture`, `hiws://history/culture`, `hiws://production/scene-templates`, `hiws://production/camera-templates`, `hiws://production/audio-templates`, `hiws://quality/historical-rules`, `hiws://quality/islamic-visual-safeguards`, `hiws://movielook/plan`, `hiws://periods` (legacy), `hiws://guidelines/historical-integrity` (legacy).
- **Dynamic Templates (2)**: `hiws://cities/{slug}`, `hiws://skills/{id}`.
- **Prompts (11)**: `historical-documentary`, `islamic-history-research`, `historical-city-reconstruction`, `historical-character-design`, `historical-costume-design`, `architecture-reconstruction`, `cinematic-3d-scene`, `2.5d-storyboard`, `documentary-narration`, `historical-soundscape`, `historical-quality-check`.

---

## 4. Planned New Tools

All planned Motion Studio MCP tools through **Phase 07** (`analyze_production_script` → `run_production_qc_gate`) are now implemented and verified. **Phase 08** focuses on studio integration polish, full regression verification, and Cloudflare Worker production deployment readiness.

*(Existing names `generate_scene_breakdown`, `create_character_bible`, and `create_environment_bible` will be extended backward-compatibly in Phase 02 rather than duplicated or broken.)*
