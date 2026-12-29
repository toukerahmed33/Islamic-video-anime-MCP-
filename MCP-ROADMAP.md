# MCP Roadmap — Historical Islamic World Studio

## Implemented in v1.0 Foundation
- Official **MCP TypeScript SDK v2** (`@modelcontextprotocol/server`, `@modelcontextprotocol/node`).
- Stateless Streamable HTTP endpoint at `POST /mcp` (`createMcpHandler` with `legacy: 'stateless'`).
- Origin validation middleware + optional constant-time Bearer token auth (`MCP_AUTH_TOKEN`).
- Separate future-ready stdio adapter (`mcp-server/stdio.ts`, invoked via `npm run mcp:stdio`).
- Built-in packaged server knowledge kept strictly separate from browser IndexedDB.
- Registered Tools:
  - `list_historical_periods`
  - `get_city_profile`
  - `validate_skill_frontmatter`
  - `build_scene_spec_outline`
- Registered Resources:
  - `hiws://periods`
  - `hiws://guidelines/historical-integrity`
  - `hiws://cities/{slug}`
- Registered Prompts:
  - `historical-scene-brief`
  - `period-accuracy-review`

## Next MCP Milestones
1. **Skill Package Loader (stdio / local CLI)**: Load exported `hiws-skills-*.zip` or local directory of `SKILL.md` files into a local-only stdio server instance.
2. **Anachronism Cross-Checker Tool**: Structured rule matrix validating scene specs against century-specific masonry, textiles, and urban layouts.
3. **Citation Verification Workflow**: Tooling to track verified page/folio references without inventing bibliographic entries.
4. **Scoped Read-Only Export Sync**: Explicit user-initiated snapshot upload (never silent browser IndexedDB mirroring) for remote MCP clients that require custom project memory.
