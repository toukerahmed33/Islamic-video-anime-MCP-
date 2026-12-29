# MCP Workflow Integration (`MCP-WORKFLOWS.md`)

Phase 10 exposes **7 non-destructive workflow orchestration tools** on the existing official `@modelcontextprotocol/server` v2.6.0 server (19 standalone tools total; 22 on Express with 3 legacy v1 aliases).

## Exposed MCP Tools
1. `list_workflows` — Lists the 5 packaged built-in workflows with step counts and approval gates.
2. `get_workflow_details` — Returns the full ordered step graph, dependencies, and approval gate metadata.
3. `validate_workflow` — Checks a supplied step dependency array for duplicates, unknown refs, self-deps, and circular cycles.
4. `prepare_workflow_execution` — Checks required inputs, computes topological order, and enumerates approval gates prior to running.
5. `execute_local_workflow` — Runs a packaged workflow deterministically in `local-rule-based` mode (zero external LLM calls).
6. `get_workflow_run_status` — Inspects a supplied run snapshot; explicitly reminds callers that browser IndexedDB runs stay local.
7. `export_workflow_result` — Exports a deterministic local workflow result in `markdown`, `json`, or `csv`.

## Security & Boundaries
- All inputs validated with **Zod 4**.
- Zero destructive delete/overwrite operations exposed.
- Zero `node:*` imports inside `mcp-server/src/utils/packagedWorkflows.ts`, preserving Cloudflare Workers compatibility.
- API keys and private browser IndexedDB memory are never accessed or returned.
