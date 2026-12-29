import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SEED_AI_PROVIDERS,
  SEED_WORKFLOWS,
  SEED_WORKFLOW_STEPS,
} from '../db/workflowSeed';
import {
  buildRunHistoryExportJson,
  buildWorkflowExportBundle,
  executeLocalRuleBasedStep,
  formatRunAsCsv,
  formatRunAsMarkdown,
  parseWorkflowImportJson,
  topologicalSortSteps,
  validateStepInput,
  validateWorkflowGraph,
  validateWorkflowInputs,
} from './workflowEngine';
import {
  LocalRuleBasedAdapter,
  MockTestProviderAdapter,
  redactSecrets,
  validateProviderConfig,
} from './aiProviderAdapters';
import type { WorkflowRunRecord, WorkflowStepRecord, WorkflowStepResultRecord } from '../types/models';

test('all 5 predefined workflows have valid acyclic dependency graphs', () => {
  assert.equal(SEED_WORKFLOWS.length, 5);
  for (const wf of SEED_WORKFLOWS) {
    const wfSteps = SEED_WORKFLOW_STEPS.filter((s) => s.workflowId === wf.id);
    assert.ok(wfSteps.length >= 7, `${wf.name} should have >= 7 steps`);
    const result = validateWorkflowGraph(wfSteps);
    assert.equal(result.valid, true, `${wf.name} graph invalid: ${result.errors.join(', ')}`);
    assert.equal(result.orderedStepKeys.length, wfSteps.length);
  }
});

test('workflow graph validator catches circular dependencies and self-dependencies', () => {
  const mk = (key: string, deps: string[], order: number): WorkflowStepRecord => ({
    id: `t__${key}`,
    workflowId: 't',
    stepKey: key,
    orderIndex: order,
    name: key,
    description: '',
    stepType: 'research',
    subtype: 'Historical research',
    dependencies: deps,
    requiredInputs: [],
    outputFormat: 'structured',
    promptTemplate: '',
    approvalGate: 'none',
    allowExternalAi: true,
    isOptional: false,
  });

  const cycleResult = validateWorkflowGraph([mk('a', ['b'], 0), mk('b', ['a'], 1)]);
  assert.equal(cycleResult.valid, false);
  assert.deepEqual(cycleResult.cycleNodes.sort(), ['a', 'b']);

  const selfDepResult = validateWorkflowGraph([mk('a', ['a'], 0)]);
  assert.equal(selfDepResult.valid, false);
  assert.ok(selfDepResult.errors.some((e) => e.includes('cannot depend on itself')));

  const missingDepResult = validateWorkflowGraph([mk('a', ['ghost'], 0)]);
  assert.equal(missingDepResult.valid, false);
  assert.ok(missingDepResult.errors.some((e) => e.includes('unknown step')));
});

test('topologicalSortSteps enforces prerequisite execution order regardless of array order', () => {
  const wfSteps = [...SEED_WORKFLOW_STEPS.filter((s) => s.workflowId === 'wf-islamic-verification')].reverse();
  const sorted = topologicalSortSteps(wfSteps);
  const indexByKey = new Map(sorted.map((s, i) => [s.stepKey, i]));
  for (const step of sorted) {
    for (const dep of step.dependencies) {
      assert.ok(
        (indexByKey.get(dep) ?? 999) < (indexByKey.get(step.stepKey) ?? -1),
        `${dep} must run before ${step.stepKey}`
      );
    }
  }
});

test('validateWorkflowInputs and validateStepInput reject missing required fields and unmet deps', () => {
  const docWf = SEED_WORKFLOWS.find((w) => w.id === 'wf-historical-documentary')!;
  const badInputs = validateWorkflowInputs(docWf, { topic: '', period: 'Abbasid', region: 'Baghdad', target_duration_sec: '-10' });
  assert.equal(badInputs.valid, false);
  assert.equal(badInputs.errors.length, 2);

  const step = SEED_WORKFLOW_STEPS.find((s) => s.workflowId === 'wf-historical-documentary' && s.stepKey === 'claim_org')!;
  const blocked = validateStepInput(step, { topic: 'Paper mills' }, new Set());
  assert.equal(blocked.valid, false);
  assert.ok(blocked.errors.some((e) => e.includes('research_plan')));
});

test('Islamic History Verification local step refuses auto ijma and auto hadith grading', () => {
  const step = SEED_WORKFLOW_STEPS.find((s) => s.workflowId === 'wf-islamic-verification' && s.stepKey === 'hadith_grading')!;
  const out = executeLocalRuleBasedStep(step, { claim: 'Early paper trade', period: 'Abbasid', hadith_refs: '' }, {});
  assert.equal(out.payload.ijmaDeclaredAutomatically, false);
  assert.equal(out.payload.authenticityAutoAssigned, false);
  assert.ok(out.warnings.some((w) => w.includes('ijma')));
});

test('local execution blocks prohibited sacred depiction prompts cleanly', () => {
  const step = SEED_WORKFLOW_STEPS.find((s) => s.workflowId === 'wf-character-production' && s.stepKey === 'character_profile')!;
  assert.throws(
    () => executeLocalRuleBasedStep(step, { character_role: 'Draw the Prophet Muhammad face', period: '7th c.' }, {}),
    /Islamic Visual Safeguard/
  );
});

test('LocalRuleBasedAdapter and MockTestProviderAdapter enforce failure handling and retry semantics', async () => {
  const step = SEED_WORKFLOW_STEPS.find((s) => s.workflowId === 'wf-city-reconstruction' && s.stepKey === 'period_scope')!;
  const local = new LocalRuleBasedAdapter();
  const okResp = await local.execute({
    workflowId: 'wf-city-reconstruction',
    workflowName: 'Historical City Reconstruction',
    step,
    inputs: { city: 'Cordoba', period: '10th c. CE', geography: 'River valley' },
    previousOutputs: {},
    userApprovedEgress: false,
    promptText: 'Test',
  });
  assert.equal(okResp.ok, true);
  assert.equal(okResp.executionMode, 'local-rule-based');

  const mock = new MockTestProviderAdapter({ shouldFail: true });
  // Blocked without approval
  const unapproved = await mock.execute({
    workflowId: 'wf-city-reconstruction',
    workflowName: 'City',
    step,
    inputs: { city: 'Cordoba' },
    previousOutputs: {},
    userApprovedEgress: false,
    promptText: 'Test',
  });
  assert.equal(unapproved.ok, false);

  // Fails when mock upstream fails
  const failed = await mock.execute({
    workflowId: 'wf-city-reconstruction',
    workflowName: 'City',
    step,
    inputs: { city: 'Cordoba' },
    previousOutputs: {},
    userApprovedEgress: true,
    promptText: 'Test',
  });
  assert.equal(failed.ok, false);
  assert.equal(failed.retryable, true);

  // Retry succeeds once error cleared
  mock.setShouldFail(false);
  const retried = await mock.execute({
    workflowId: 'wf-city-reconstruction',
    workflowName: 'City',
    step,
    inputs: { city: 'Cordoba' },
    previousOutputs: {},
    userApprovedEgress: true,
    promptText: 'Test',
  });
  assert.equal(retried.ok, true);
  assert.equal(mock.getCallCount(), 3);
});

test('provider config validation and secret redaction protect keys', () => {
  const localCfg = SEED_AI_PROVIDERS.find((p) => p.id === 'local-rule-based')!;
  assert.equal(validateProviderConfig(localCfg).valid, true);

  const geminiCfg = SEED_AI_PROVIDERS.find((p) => p.id === 'gemini')!;
  assert.equal(validateProviderConfig(geminiCfg).valid, true);
  assert.equal(validateProviderConfig({ ...geminiCfg, endpointUrl: 'http://insecure.example.com' }).valid, false);
  assert.equal(validateProviderConfig({ ...geminiCfg, keyStoragePolicy: 'none' }).valid, false);

  const cleaned = redactSecrets({
    apiKey: 'secret-value-123',
    note: 'Header Authorization: Bearer abcdefghijklmnopqrstuvwxyz123456',
    safe: 'keep-me',
  });
  assert.equal(cleaned.apiKey, '[REDACTED]');
  assert.ok(!cleaned.note.includes('abcdefghijklmnopqrstuvwxyz'));
  assert.equal(cleaned.safe, 'keep-me');
});

test('workflow bundle export/import round-trips and rejects cyclic imports', () => {
  const wf = SEED_WORKFLOWS[0];
  const wfSteps = SEED_WORKFLOW_STEPS.filter((s) => s.workflowId === wf.id);
  const json = buildWorkflowExportBundle(wf, wfSteps);
  const parsed = parseWorkflowImportJson(json);
  assert.equal(parsed.valid, true);
  assert.equal(parsed.workflow?.id, wf.id);
  assert.equal(parsed.steps?.length, wfSteps.length);

  // Corrupt with circular dependency
  const obj = JSON.parse(json) as { steps: WorkflowStepRecord[] };
  obj.steps[0].dependencies = [obj.steps[1].stepKey];
  const badParsed = parseWorkflowImportJson(JSON.stringify(obj));
  assert.equal(badParsed.valid, false);
  assert.ok(badParsed.errors.some((e) => e.toLowerCase().includes('circular')));
});

test('run history export formats Markdown, CSV, and JSON cleanly without secrets', () => {
  const run: WorkflowRunRecord = {
    id: 'run-test-1',
    workflowId: 'wf-islamic-verification',
    workflowName: 'Islamic History Verification',
    workflowVersion: 1,
    executionMode: 'local-rule-based',
    providerId: 'local-rule-based',
    providerModel: 'deterministic-rules-v1',
    status: 'completed',
    inputs: { claim: 'Sample claim', period: 'Abbasid' },
    exportReferences: [],
    startedAt: '2026-12-27T00:00:00.000Z',
    endedAt: '2026-12-27T00:00:01.000Z',
    updatedAt: '2026-12-27T00:00:01.000Z',
  };
  const stepResults: WorkflowStepResultRecord[] = [
    {
      id: 'res-1',
      runId: run.id,
      workflowId: run.workflowId,
      stepKey: 'claim_collect',
      stepName: 'Claim Collection',
      stepType: 'research',
      subtype: 'Claim validation',
      executionMode: 'local-rule-based',
      providerId: 'local-rule-based',
      providerModel: 'deterministic-rules-v1',
      status: 'completed',
      attempts: 1,
      inputSnapshotJson: '{}',
      outputSummary: 'Structured 1 claim item.',
      outputPayloadJson: '{}',
      warnings: [],
      durationMs: 4,
    },
  ];
  const md = formatRunAsMarkdown(run, stepResults, []);
  assert.ok(md.includes('Local Rule-Based'));
  const csv = formatRunAsCsv(stepResults);
  assert.ok(csv.includes('claim_collect'));
  const historyJson = buildRunHistoryExportJson([run], stepResults, []);
  assert.ok(historyJson.includes('Secrets and API keys are never included'));
});
