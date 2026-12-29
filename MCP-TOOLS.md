# HIWS MCP Tools Reference (Phase 8)

The standalone `mcp-server/` exposes **12 tools** validated strictly with Zod 4. The integrated Express `server.ts` endpoint also mounts **3 legacy v1 compatibility tools** (15 total).

## Historical Knowledge (5 Tools)
1. **`get_period_profile`** (`period_id?`, `period_name?`): Returns period summary, date range, region, context, references, and guardrails.
2. **`get_city_profile`** (`city_id?`, `city_name?`, `identifier?`, `historical_period?`): Returns period-separated city geography, architecture, culture, and confidence level.
3. **`verify_historical_claim`** (`claim`, `supporting_sources?`, `contradicting_sources?`, `context?`): Evaluates supplied evidence only. Never fabricates sources or performs live research; returns `Insufficient Evidence` when no sources are supplied.
4. **`search_knowledge_library`** (`query`, `category?`, `period?`, `limit?`, `context?`): Searches packaged server knowledge and optional supplied context. Does not access browser IndexedDB.
5. **`get_historical_timeline`** (`period`, `region?`, `start_date?`, `end_date?`): Returns chronological packaged events preserving approximate/uncertain dates.

## Visual Planning (2 Tools)
6. **`create_character_profile`** (`character_details`, `historical_context`, `appearance_constraints?`, `costume_details`, `reference_data?`, `context?`): Outputs structured design spec, consistency rules, and prompt draft. Strictly blocks depictions/quotes of Prophet Muhammad ﷺ.
7. **`create_environment_profile`** (`location`, `period`, `geography`, `architecture`, `environment_details?`, `evidence_references?`, `context?`): Outputs period-locked environment profile, accuracy notes, and prompt draft.

## Production & QA (5 Tools)
8. **`generate_scene_breakdown`** (`script_or_narrative`, `project_context?`, `target_duration_sec?`, `visual_style?`, `context?`): Rule-based scene outline with character assignments, durations, and warnings (no LLM calls).
9. **`generate_3d_scene_prompt`** (`scene_description`, `character_profiles?`, `environment_profile?`, `visual_style?`, `camera_instructions?`, `context?`): Structured 3D/2.5D planning prompt with lighting, composition, movement, continuity constraints, and negatives.
10. **`generate_camera_plan`** (`scene_description`, `shot_type?`, `visual_objective`, `camera_preferences?`): Suggests angle, shot size, movement, lens focal length, composition, and lighting notes.
11. **`generate_audio_plan`** (`scene_description`, `dialogue?`, `environment`, `audio_preferences?`): Voice-first planning sheet covering dialogue, narration, ambient bed, foley, music direction, and mixing notes.
12. **`run_historical_qa`** (`project_context?`, `scene_descriptions`, `historical_claims?`, `character_profiles?`, `environment_profiles?`, `context?`): Audits anachronisms, mixed centuries, unsupported claims, religious sensitivity risks, and continuity gaps.

## Legacy v1 Compatibility Tools (Express `server.ts` only)
- `list_historical_periods`
- `validate_skill_frontmatter`
- `build_scene_spec_outline`
