# HIWS MCP Resources Reference (Phase 8)

All resources are **read-only** and explicitly classified (`Built-in reference`, `Example template`, `Policy charter`, `Legacy alias`, or `Dynamic template`).

| URI | MIME Type | Classification | Description |
| :--- | :--- | :--- | :--- |
| `hiws://about` | `application/json` | Built-in reference | Purpose, version, and local storage boundary notice |
| `hiws://skills/catalog` | `application/json` | Built-in reference | Built-in skill domains summary |
| `hiws://history/periods` | `application/json` | Built-in reference | 8 core Islamic historical periods with guardrails |
| `hiws://history/timelines` | `application/json` | Built-in reference | Chronological reference events (approximate dates preserved) |
| `hiws://history/cities` | `application/json` | Built-in reference | 7 period-separated historical city profiles |
| `hiws://history/architecture` | `application/json` | Built-in reference | Century-locked materials and structural guardrails |
| `hiws://history/culture` | `application/json` | Built-in reference | Historical civic, bookmen, and caravan context |
| `hiws://production/scene-templates` | `application/json` | Example template | Example 2.5D and documentary scene templates |
| `hiws://production/camera-templates` | `application/json` | Example template | Optical focal length planning presets (`14mm`–`135mm`) |
| `hiws://production/audio-templates` | `application/json` | Example template | Voice-first mixing priority and foley guidance |
| `hiws://quality/historical-rules` | `text/markdown` | Policy charter | Source honesty, period separation, and uncertainty charter |
| `hiws://quality/islamic-visual-safeguards` | `text/markdown` | Policy charter | Strict visual/textual safeguards including Prophet Muhammad ﷺ protections |
| `hiws://periods` | `application/json` | Legacy alias | Alias for `hiws://history/periods` |
| `hiws://guidelines/historical-integrity` | `text/markdown` | Legacy alias | Alias for `hiws://quality/historical-rules` |
| `hiws://cities/{slug}` | `application/json` | Dynamic template | Returns a single city profile by slug or structured error |
