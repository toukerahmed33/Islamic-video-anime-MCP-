# AI Provider Adapters (`AI-PROVIDER-ADAPTERS.md`)

HIWS uses a modular provider adapter interface (`src/services/aiProviderAdapters.ts`) so external AI models remain strictly **optional Bring Your Own Key (BYOK)** add-ons.

## Supported Adapters
| Adapter ID | Name | Key Storage | Status |
|---|---|---|---|
| `local-rule-based` | Local Rule-Based Engine | None required | **Local Ready (Offline, Free)** |
| `gemini` | Google Gemini | Server env `GEMINI_API_KEY` | Optional BYOK (never assumed free) |
| `claude` | Anthropic Claude | Server env `ANTHROPIC_API_KEY` | Optional BYOK |
| `openai-compatible` | OpenAI-Compatible API | Server env `OPENAI_COMPAT_API_KEY` + `OPENAI_COMPAT_BASE_URL` | Optional BYOK (HTTPS public hosts only) |

## Adapter Contract
Each adapter defines:
- `providerName`, `modelName`, `connectionStatus`, `apiKeyStatus`
- `requestFormat`, `responseFormat`
- `errorHandling`, `rateLimitHandling`
- `validateConfig(config)` and `execute(request)`

## Server-Side Proxy Routes
- `GET /api/ai/providers` — Returns non-secret availability (`configured_server_env` vs `missing`) without exposing key values.
- `POST /api/ai/execute` — Validates payload with Zod (`userApproved: true` literal required), enforces HTTPS public-host SSRF allowlisting on `OPENAI_COMPAT_BASE_URL`, calls the upstream API only if configured, and never falls back to fake AI text on failure.

## Secret Hygiene
- API keys are **never** stored in browser IndexedDB.
- API keys are **never** included in exported JSON/Markdown/CSV files, console logs, or MCP tool responses.
- `redactSecrets()` scrubs secret-like field names and token strings across payload boundaries.
