/**
 * Phase 10 MCP Workflow Orchestration Tools (7 non-destructive tools).
 *
 * Uses official @modelcontextprotocol/server v2.6.0 + Zod 4.
 * Runs statelessly on Node Express, stdio, and Cloudflare Workers.
 * Never exposes secrets, API keys, or destructive write/delete operations.
 */
import type { McpServer } from '@modelcontextprotocol/server';
import {
  executeLocalWorkflowInput,
  exportWorkflowResultInput,
  getWorkflowDetailsInput,
  getWorkflowRunStatusInput,
  listWorkflowsInput,
  prepareWorkflowExecutionInput,
  validateWorkflowInput,
} from '../schemas/index';
import {
  PACKAGED_WORKFLOWS,
  runPackagedLocalWorkflow,
  validatePackagedWorkflowSteps,
} from '../utils/packagedWorkflows';
import {
  STORAGE_BOUNDARY_NOTICE,
  formatToolError,
  formatToolJson,
  sanitizeText,
} from '../utils/safeguards';

export function registerWorkflowTools(server: McpServer): void {
  // 1. list_workflows
  server.registerTool(
    'list_workflows',
    {
      description:
        'List the 6 built-in packaged HIWS orchestration workflows (custom user workflows live in browser IndexedDB).',
      inputSchema: listWorkflowsInput,
    },
    async ({ category, query }) => {
      const cat = (category ?? '').trim().toLowerCase();
      const q = (query ?? '').trim().toLowerCase();
      const matches = PACKAGED_WORKFLOWS.filter((wf) => {
        if (cat && !wf.category.toLowerCase().includes(cat)) return false;
        if (
          q &&
          !wf.name.toLowerCase().includes(q) &&
          !wf.description.toLowerCase().includes(q) &&
          !wf.id.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      }).map((wf) => ({
        id: wf.id,
        name: wf.name,
        category: wf.category,
        version: wf.version,
        stepCount: wf.steps.length,
        requiredInputs: wf.requiredInputs,
        approvalGateCount: wf.steps.filter((s) => s.approvalGate !== 'none').length,
        description: wf.description,
      }));

      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        count: matches.length,
        workflows: matches,
      });
    }
  );

  // 2. get_workflow_details
  server.registerTool(
    'get_workflow_details',
    {
      description: 'Inspect the full ordered step graph, dependencies, and approval gates of a packaged HIWS workflow.',
      inputSchema: getWorkflowDetailsInput,
    },
    async ({ workflow_id }) => {
      const wf = PACKAGED_WORKFLOWS.find((w) => w.id === workflow_id);
      if (!wf) {
        return formatToolError(
          `Unknown workflow_id "${sanitizeText(workflow_id, 80)}". Call list_workflows to see valid IDs.`
        );
      }
      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        workflow: wf,
      });
    }
  );

  // 3. validate_workflow
  server.registerTool(
    'validate_workflow',
    {
      description: 'Validate a workflow step dependency graph for duplicates, missing references, self-deps, and circular dependencies.',
      inputSchema: validateWorkflowInput,
    },
    async ({ workflow_name, steps }) => {
      const validation = validatePackagedWorkflowSteps(steps);
      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        workflowName: sanitizeText(workflow_name, 160),
        ...validation,
      });
    }
  );

  // 4. prepare_workflow_execution
  server.registerTool(
    'prepare_workflow_execution',
    {
      description: 'Validate required inputs, compute dependency execution order, and list required human approval gates before running.',
      inputSchema: prepareWorkflowExecutionInput,
    },
    async ({ workflow_id, inputs }) => {
      const wf = PACKAGED_WORKFLOWS.find((w) => w.id === workflow_id);
      if (!wf) {
        return formatToolError(`Unknown workflow_id "${sanitizeText(workflow_id, 80)}".`);
      }
      const missingInputs = wf.requiredInputs.filter((key) => !(inputs[key] ?? '').trim());
      const graph = validatePackagedWorkflowSteps(wf.steps);
      const approvalGates = wf.steps
        .filter((s) => s.approvalGate !== 'none')
        .map((s) => ({ stepKey: s.stepKey, name: s.name, gateType: s.approvalGate }));

      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        workflowId: wf.id,
        workflowName: wf.name,
        readyToExecute: missingInputs.length === 0 && graph.valid,
        missingInputs,
        graphValid: graph.valid,
        orderedStepKeys: graph.orderedStepKeys,
        approvalGates,
        notice: 'Prepared locally with zero external AI calls. Secret API keys are never accepted or returned via MCP.',
      });
    }
  );

  // 5. execute_local_workflow
  server.registerTool(
    'execute_local_workflow',
    {
      description:
        'Execute a packaged HIWS workflow deterministically in local rule-based mode (no external LLM calls, no paid APIs, preserves approval gates).',
      inputSchema: executeLocalWorkflowInput,
    },
    async ({ workflow_id, inputs }) => {
      const wf = PACKAGED_WORKFLOWS.find((w) => w.id === workflow_id);
      if (!wf) {
        return formatToolError(`Unknown workflow_id "${sanitizeText(workflow_id, 80)}".`);
      }
      const result = runPackagedLocalWorkflow(wf, inputs);
      if (!result.ok) {
        return formatToolError(result.error ?? 'Workflow execution blocked.');
      }
      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        ...result,
      });
    }
  );

  // 6. get_workflow_run_status
  server.registerTool(
    'get_workflow_run_status',
    {
      description:
        'Inspect status of a supplied workflow run snapshot. Stateless remote MCP server cannot directly read browser IndexedDB runs.',
      inputSchema: getWorkflowRunStatusInput,
    },
    async ({ run_id, supplied_run_snapshot }) => {
      if (!supplied_run_snapshot) {
        return formatToolJson({
          storageBoundary: STORAGE_BOUNDARY_NOTICE,
          runId: sanitizeText(run_id, 140),
          status: 'unavailable_on_stateless_server',
          message:
            'HIWS run history is stored locally in browser IndexedDB. Pass supplied_run_snapshot or inspect runs inside HIWS → Workflows → Run History.',
        });
      }
      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        runId: sanitizeText(run_id, 140),
        ...supplied_run_snapshot,
      });
    }
  );

  // 7. export_workflow_result
  server.registerTool(
    'export_workflow_result',
    {
      description: 'Export a deterministic local workflow run result in Markdown, JSON, or CSV format (no secrets included).',
      inputSchema: exportWorkflowResultInput,
    },
    async ({ workflow_id, format, inputs }) => {
      const wf = PACKAGED_WORKFLOWS.find((w) => w.id === workflow_id);
      if (!wf) {
        return formatToolError(`Unknown workflow_id "${sanitizeText(workflow_id, 80)}".`);
      }
      const result = runPackagedLocalWorkflow(wf, inputs);
      if (!result.ok) {
        return formatToolError(result.error ?? 'Export blocked.');
      }

      if (format === 'json') {
        return formatToolJson({
          format: 'json',
          exportedAt: new Date().toISOString(),
          ...result,
        });
      }

      if (format === 'csv') {
        const esc = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
        const rows = [
          ['stepKey', 'name', 'stepType', 'status', 'approvalGate', 'summary'].join(','),
          ...result.orderedSteps.map((s) =>
            [s.stepKey, s.name, s.stepType, s.status, s.approvalGate, s.summary].map(esc).join(',')
          ),
        ];
        return formatToolJson({ format: 'csv', content: rows.join('\n') });
      }

      const mdLines = [
        `# ${wf.name} — Local Workflow Export`,
        `Run ID: \`${result.runId}\` | Mode: \`local-rule-based\` | Status: \`${result.status}\``,
        '',
        ...result.orderedSteps.map(
          (s, i) => `${i + 1}. **${s.name}** (\`${s.stepKey}\`) — ${s.status}${s.approvalGate !== 'none' ? ` [Gate: ${s.approvalGate}]` : ''}`
        ),
        '',
        'Notice: Deterministic rule-based output only. No external LLM or media rendering performed.',
      ];
      return formatToolJson({ format: 'markdown', content: mdLines.join('\n') });
    }
  );
}
