# Known Limitations — HIWS v1.0.0

HIWS v1.0.0 is a complete, tested **local-first pre-production planning and MCP studio**, with the following honest scope boundaries and limitations:

1. **No Video, Image, Audio, or 3D Rendering**: HIWS plans research, characters, costumes, architecture, scenes, shots, camera/lighting specs, audio cues, and prompts. It does not generate finished videos, images, 3D models, voices, or music.
2. **Web Application Only (No Native Android APK)**: HIWS is responsive on Android phones (`390×844` and `412×915` tested), but no native Android APK has been built or published. Use it in Chrome for Android and optionally add it to your home screen.
3. **Local-Only Browser Storage**: All personal records live inside the browser's IndexedDB (`hiws-studio-db`). There is no automatic cloud sync between phone and PC—use **Settings & Backup** JSON exports/imports to transfer projects.
4. **Remote MCP Cannot Read Browser IndexedDB**: The stateless MCP server serves packaged knowledge and workflow/validation tools only. It never accesses your browser's local database.
5. **Static Bearer Token Auth on MCP (Not OAuth 2.1)**: Remote MCP protection currently relies on a single shared `MCP_AUTH_TOKEN` rather than per-user OAuth 2.1 accounts.
6. **Not Publicly Deployed Yet**: Neither the web app nor the Cloudflare Workers MCP server (`mcp-server/dist/worker.mjs`) has been publicly deployed without your explicit approval.
7. **External AI & Claude Live Connections Untested**: `local-rule-based` workflow mode works offline and is fully tested. `GEMINI_API_KEY` is configured in the container environment (`configured_untested`), while `ANTHROPIC_API_KEY` and `OPENAI_COMPAT_API_KEY` are unset. Live paid API executions and remote Claude client connections have not been tested yet.
8. **Single-Process Rate Limiting**: Server rate-limit counters live in memory and reset on server restart; public multi-instance hosting should add edge/proxy rate limiting.
9. **Physical Android Hardware & Accessibility Audit**: Mobile layout was verified in headless Chromium at `390×844` and `412×915`, not on physical Android devices with screen readers or low-memory background tab suspension.
10. **Vite Config Warning**: `npm run build` prints a harmless future-version Vite notice about `__dirname` in `vite.config.ts`. It does not affect the current build.
