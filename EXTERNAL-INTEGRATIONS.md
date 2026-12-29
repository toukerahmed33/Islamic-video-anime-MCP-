# External Tool Registry (`EXTERNAL-INTEGRATIONS.md`)

The **External Tool Registry** (`integrationRegistry` table in IndexedDB, managed in **Workflows → Providers & Integrations**) tracks planned and future external tool connections honestly.

## Built-In Registry Categories
1. **Image Generation** (`planned`) — Manual prompt export for concept plates.
2. **Video Generation** (`planned`) — Manual shot spec/storyboard export (HIWS does not render video).
3. **Voice Generation / TTS** (`planned`) — Narration script & voice profile export.
4. **Audio Tools / DAW** (`not_connected`) — Audio cue sheet CSV/Markdown export.
5. **File Storage** (`planned`) — Manual JSON/ZIP backup downloads from Settings & Backup.
6. **Research Sources** (`planned`) — Manual citation entry and MCP packaged knowledge search.
7. **Editing Applications (NLE)** (`not_connected`) — Shot list CSV and production package export.

## Honesty Policy
- No integration is marked `connected` unless a real connection test succeeds.
- Each entry records: name, category, purpose, provider, supported operations, auth type, required permissions, connection status, documentation URL (validated HTTPS), and known limitations.
- Users may register custom future tool entries and update statuses as integrations are built and tested.
