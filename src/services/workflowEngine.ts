/**
 * Pure deterministic workflow orchestration engine for HIWS Phase 10.
 * Zero DOM or IndexedDB dependencies so it is 100% unit-testable via `node:test`.
 *
 * IMPORTANT:
 * - Local mode uses deterministic rules and templates — never claims LLM execution.
 * - Never silently skips failed steps.
 * - Detects and rejects missing, duplicate, self-referential, and circular dependencies.
 */
import type {
  AiProviderId,
  ApprovalGateType,
  ExecutionApprovalRecord,
  WorkflowRecord,
  WorkflowRunRecord,
  WorkflowStepRecord,
  WorkflowStepResultRecord,
} from '../types/models';
import { workflowExportBundleSchema } from '../validators/schemas';

export interface WorkflowGraphValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  orderedStepKeys: string[];
  cycleNodes: string[];
}

export interface StepInputValidationResult {
  valid: boolean;
  missingFields: string[];
  errors: string[];
}

export interface LocalStepExecutionOutput {
  summary: string;
  payload: Record<string, unknown>;
  warnings: string[];
  renderedText: string;
}

const MODERN_ANACHRONISM_TERMS = [
  'smartphone',
  'iphone',
  'laptop',
  'electricity',
  'power line',
  'asphalt',
  'plastic',
  'neon',
  'led light',
  'wristwatch',
  'helicopter',
  'airplane',
  'car ',
  'automobile',
];

const SACRED_DEPICTION_PATTERNS = [
  /face of (the )?prophet/i,
  /depict (the )?prophet muhammad/i,
  /draw (the )?prophet muhammad/i,
  /portrait of (the )?prophet muhammad/i,
  /physical appearance of (the )?prophet muhammad/i,
];

const MIXED_ERA_PAIRS: Array<[RegExp, RegExp, string]> = [
  [/abbasid|baghdad\s+9/i, /ottoman|mughal|taj mahal/i, 'Mixes early Abbasid context with later Ottoman/Mughal motifs.'],
  [/umayyad|cordoba|andalus/i, /safavid|isfahan|mughal/i, 'Mixes Umayyad/Andalusi context with later Safavid/Mughal architecture.'],
  [/rashidun|7th\s*c/i, /mamluk|ottoman|gunpowder/i, 'Mixes 7th-century context with later Mamluk/Ottoman elements.'],
];

export function renderPromptTemplate(template: string, inputs: Record<string, string>): string {
  return template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_match, key: string) => {
    const val = (inputs[key] ?? '').trim();
    return val.length > 0 ? val : `[unspecified ${key}]`;
  });
}

/**
 * Validates step keys, dependency references, and detects cycles via Kahn's algorithm.
 */
export function validateWorkflowGraph(steps: WorkflowStepRecord[]): WorkflowGraphValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (steps.length === 0) {
    return {
      valid: false,
      errors: ['Workflow must contain at least one step.'],
      warnings: [],
      orderedStepKeys: [],
      cycleNodes: [],
    };
  }

  const keyCounts = new Map<string, number>();
  const stepMap = new Map<string, WorkflowStepRecord>();

  for (const step of steps) {
    const key = step.stepKey.trim();
    if (!key) {
      errors.push(`Step "${step.name || '(unnamed)'}" is missing a step key.`);
      continue;
    }
    keyCounts.set(key, (keyCounts.get(key) ?? 0) + 1);
    if (!stepMap.has(key)) {
      stepMap.set(key, step);
    }
  }

  for (const [key, count] of keyCounts.entries()) {
    if (count > 1) {
      errors.push(`Duplicate step key "${key}" appears ${count} times.`);
    }
  }

  const inDegree = new Map<string, number>();
  const adjacency = new Map<string, string[]>();

  for (const step of stepMap.values()) {
    inDegree.set(step.stepKey, 0);
    adjacency.set(step.stepKey, []);
  }

  for (const step of stepMap.values()) {
    const seenDeps = new Set<string>();
    for (const rawDep of step.dependencies) {
      const dep = rawDep.trim();
      if (!dep) continue;
      if (dep === step.stepKey) {
        errors.push(`Step "${step.stepKey}" cannot depend on itself.`);
        continue;
      }
      if (!stepMap.has(dep)) {
        errors.push(`Step "${step.stepKey}" depends on unknown step "${dep}".`);
        continue;
      }
      if (seenDeps.has(dep)) {
        warnings.push(`Step "${step.stepKey}" lists duplicate dependency "${dep}".`);
        continue;
      }
      seenDeps.add(dep);
      adjacency.get(dep)!.push(step.stepKey);
      inDegree.set(step.stepKey, (inDegree.get(step.stepKey) ?? 0) + 1);
    }
  }

  // Deterministic Kahn's topological sort using orderIndex tie-breaking
  const queue: string[] = Array.from(stepMap.keys())
    .filter((k) => (inDegree.get(k) ?? 0) === 0)
    .sort((a, b) => (stepMap.get(a)!.orderIndex - stepMap.get(b)!.orderIndex) || a.localeCompare(b));

  const orderedStepKeys: string[] = [];
  while (queue.length > 0) {
    const current = queue.shift()!;
    orderedStepKeys.push(current);
    const neighbors = adjacency.get(current) ?? [];
    for (const next of neighbors) {
      const updated = (inDegree.get(next) ?? 0) - 1;
      inDegree.set(next, updated);
      if (updated === 0) {
        queue.push(next);
      }
    }
    queue.sort((a, b) => (stepMap.get(a)!.orderIndex - stepMap.get(b)!.orderIndex) || a.localeCompare(b));
  }

  const cycleNodes = Array.from(stepMap.keys()).filter((k) => !orderedStepKeys.includes(k));
  if (cycleNodes.length > 0) {
    errors.push(`Circular dependency detected involving steps: ${cycleNodes.join(', ')}.`);
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    orderedStepKeys,
    cycleNodes,
  };
}

/**
 * Returns steps in strict deterministic dependency order.
 * Throws if the graph contains invalid or circular dependencies.
 */
export function topologicalSortSteps(steps: WorkflowStepRecord[]): WorkflowStepRecord[] {
  const result = validateWorkflowGraph(steps);
  if (!result.valid) {
    throw new Error(result.errors.join(' '));
  }
  const byKey = new Map(steps.map((s) => [s.stepKey, s]));
  return result.orderedStepKeys.map((k) => byKey.get(k)!);
}

/**
 * Validates required workflow and step inputs before executing a step.
 */
export function validateStepInput(
  step: WorkflowStepRecord,
  inputs: Record<string, string>,
  completedStepKeys: Set<string>
): StepInputValidationResult {
  const missingFields: string[] = [];
  const errors: string[] = [];

  for (const field of step.requiredInputs) {
    const value = (inputs[field] ?? '').trim();
    if (!value) {
      missingFields.push(field);
      errors.push(`Missing required input "${field}" for step "${step.name}".`);
    }
  }

  for (const dep of step.dependencies) {
    if (!completedStepKeys.has(dep)) {
      errors.push(`Dependency step "${dep}" has not completed yet.`);
    }
  }

  return {
    valid: errors.length === 0,
    missingFields,
    errors,
  };
}

export function validateWorkflowInputs(
  workflow: WorkflowRecord,
  inputs: Record<string, string>
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  for (const field of workflow.inputSchema) {
    const raw = (inputs[field.key] ?? '').trim();
    if (field.required && !raw) {
      errors.push(`Required input "${field.label}" (${field.key}) cannot be empty.`);
    }
    if (field.type === 'number' && raw) {
      const n = Number(raw);
      if (!Number.isFinite(n) || n <= 0) {
        errors.push(`Input "${field.label}" must be a positive number.`);
      }
    }
  }
  return { valid: errors.length === 0, errors };
}

function scanSafeguards(text: string): { warnings: string[]; blockedReason?: string } {
  const warnings: string[] = [];
  const lower = text.toLowerCase();

  for (const pattern of SACRED_DEPICTION_PATTERNS) {
    if (pattern.test(text)) {
      return {
        warnings,
        blockedReason:
          'Blocked by Islamic Visual Safeguard: visual depiction or invented physical description of Prophet Muhammad ﷺ is prohibited.',
      };
    }
  }

  const hits = MODERN_ANACHRONISM_TERMS.filter((term) => lower.includes(term));
  if (hits.length > 0) {
    warnings.push(`Potential anachronism terms detected: ${hits.join(', ')}.`);
  }

  for (const [p1, p2, msg] of MIXED_ERA_PAIRS) {
    if (p1.test(text) && p2.test(text)) {
      warnings.push(msg);
    }
  }

  return { warnings };
}

function splitList(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(/[;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Deterministic local rule-based step execution (zero LLM / zero external network).
 * Explicitly throws on safeguard violations or explicit test failure triggers.
 */
export function executeLocalRuleBasedStep(
  step: WorkflowStepRecord,
  inputs: Record<string, string>,
  previousOutputs: Record<string, LocalStepExecutionOutput>
): LocalStepExecutionOutput {
  const promptText = renderPromptTemplate(step.promptTemplate, inputs);
  const allInputText = Object.values(inputs).join('\n');
  const safeguard = scanSafeguards(`${allInputText}\n${promptText}`);

  if (safeguard.blockedReason) {
    throw new Error(safeguard.blockedReason);
  }

  const warnings = [...safeguard.warnings];
  const topic = inputs.topic || inputs.title || inputs.city || inputs.character_role || inputs.claim || 'Untitled HIWS Subject';
  const period = inputs.period || 'Unspecified single period';
  const region = inputs.region || inputs.city || 'Unspecified region';
  const durationSec = Math.max(15, Number(inputs.target_duration_sec) || 120);
  const suppliedSources = splitList(inputs.sources || inputs.historical_sources || inputs.evidence);

  let summary = '';
  let payload: Record<string, unknown> = {
    mode: 'local-rule-based',
    note: 'Executed deterministically using local HIWS rules and templates (no external AI model called).',
    stepKey: step.stepKey,
    stepType: step.stepType,
    subtype: step.subtype,
    assembledPrompt: promptText,
  };

  if (step.stepType === 'research') {
    if (suppliedSources.length === 0) {
      warnings.push('No sources supplied — claims remain Unverified until citations are provided.');
    }
    if (step.subtype === 'Source verification') {
      const mapping = suppliedSources.length > 0
        ? suppliedSources.map((src, idx) => ({
            refIndex: idx + 1,
            source: src,
            status: 'Supplied (requires manual scholarly check)',
          }))
        : [{ refIndex: 0, source: 'None supplied', status: 'Unverified — citation required' }];
      payload = {
        ...payload,
        period,
        sourceCount: suppliedSources.length,
        verificationMatrix: mapping,
      };
      summary = `Organized ${suppliedSources.length} supplied source(s) for ${period}.`;
    } else if (step.subtype === 'Timeline creation') {
      payload = {
        ...payload,
        period,
        region,
        datePolicy: 'Preserve approximate/century dates (e.g. c., BCE, CE) without forcing exact years.',
        milestones: [
          { phase: 'Context', dateText: period, label: `Establish baseline setting for ${topic}` },
          { phase: 'Core Focus', dateText: 'Approximate / source-dependent', label: 'Key attested event or development' },
          { phase: 'Aftermath', dateText: 'Follow-on generation', label: 'Documented continuity or institutional impact' },
        ],
      };
      summary = `Built approximate-date-safe timeline frame for ${period}.`;
    } else if (step.subtype === 'Claim validation') {
      const clauses = topic
        .split(/[.!?]+/)
        .map((c) => c.trim())
        .filter((c) => c.length >= 6)
        .slice(0, 6);
      payload = {
        ...payload,
        claims: (clauses.length > 0 ? clauses : [topic]).map((statement, i) => ({
          claimId: `CLM-${String(i + 1).padStart(2, '0')}`,
          statement,
          status: suppliedSources.length > 0 ? 'Needs Review' : 'Unverified',
          evidenceNote: suppliedSources.length > 0 ? 'Cross-check against supplied sources.' : 'No primary reference attached.',
        })),
      };
      summary = `Structured ${Math.max(1, clauses.length)} claim item(s) for evidence review.`;
    } else {
      payload = {
        ...payload,
        subject: topic,
        period,
        region,
        researchQuestions: [
          `What primary chronicles or material evidence attest to "${topic}" in ${period}?`,
          `Which regional differences separate ${region} from other Islamic-world centers?`,
          'Which details remain unknown and must be marked as artistic reconstruction?',
        ],
      };
      summary = `Created local research plan with 3 verification questions for "${topic}".`;
    }
  } else if (step.stepType === 'visual') {
    warnings.push('Visual planning spec only — HIWS does not generate or render images/3D models.');
    const negativeRules = [
      'No modern objects (plastics, neon, asphalt, power lines, smartphones).',
      'No blending distinct Islamic centuries or unrelated regional styles.',
      'No visual depiction of Prophet Muhammad ﷺ.',
    ];
    payload = {
      ...payload,
      period,
      region,
      reconstructionLabel: 'Planning specification — mark unattested details as artistic reconstruction',
      positivePrompt: `${period} ${region}: ${topic}. Period-locked materials, natural daylight/oil-lamp illumination, grounded human scale.`,
      negativeConstraints: negativeRules,
    };
    summary = `Assembled period-locked ${step.subtype.toLowerCase()} specification (${period}).`;
  } else if (step.stepType === 'production') {
    const rawScript = (inputs.script || '').trim();
    const paragraphs = rawScript
      ? rawScript.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean)
      : [`Opening establishing view: ${topic} in ${region}`, `Narrative explanation locked to ${period}`, 'Closing reflection noting evidence confidence'];
    const sceneCount = Math.min(12, Math.max(2, paragraphs.length));
    const perSceneSec = Math.max(4, Math.round(durationSec / sceneCount));
    const speakers = Array.from(
      new Set(
        Array.from(rawScript.matchAll(/^([A-Z][A-Za-z ]{2,28}):/gm)).map((m) => m[1].trim())
      )
    );

    if (step.subtype === 'Scene breakdown' || step.subtype === 'Script analysis' || step.subtype === 'Storyboard specification') {
      const scenes = paragraphs.slice(0, sceneCount).map((p, idx) => ({
        sceneCode: `SC-${String(idx + 1).padStart(2, '0')}`,
        estimatedDurationSec: perSceneSec,
        summary: p.slice(0, 180),
        evidenceStatus: 'Review required for dramatized details',
      }));
      payload = {
        ...payload,
        targetDurationSec: durationSec,
        calculatedTotalSec: scenes.reduce((acc, s) => acc + s.estimatedDurationSec, 0),
        sceneCount: scenes.length,
        detectedSpeakers: speakers,
        scenes,
      };
      summary = `Calculated ${scenes.length} scene block(s) (~${perSceneSec}s each, ${scenes.length * perSceneSec}s total).`;
    } else if (step.subtype === 'Camera planning') {
      payload = {
        ...payload,
        cameraRig: [
          { shot: 'Establishing', lens: '24mm wide', angle: 'Eye-level / slight high angle', motion: 'Slow restrained push-in' },
          { shot: 'Narrative Medium', lens: '35mm documentary', angle: 'Eye-level', motion: 'Static tripod or subtle lateral drift' },
          { shot: 'Detail Insert', lens: '50mm–85mm', angle: 'Overhead / macro', motion: 'Locked frame' },
        ],
        aspectRatio: '16:9',
      };
      summary = 'Assigned 3 restrained documentary camera/lens setups (24mm, 35mm, 50mm–85mm).';
    } else if (step.subtype === 'Lighting planning') {
      payload = {
        ...payload,
        primarySource: 'Natural daylight bounce or period-accurate oil lamp / firelight',
        forbiddenSources: ['Neon', 'Fluorescent LED', 'Modern streetlamp glare'],
        colorTemperature: 'Daylight 5200K exterior / warm oil lamp 2400K interior',
      };
      summary = 'Generated period-locked lighting plan (natural skylight & oil lamp baseline).';
    } else {
      payload = {
        ...payload,
        voicePriority: 'Primary (clear calm narration)',
        ambienceBed: `Subtle ${region} environmental ambience (wind, distant footsteps, period craft sounds)`,
        musicGuidance: 'Optional restrained motif; prefer silence over anachronistic orchestral swells.',
        note: 'Audio specification only — no audio synthesis or mixing performed.',
      };
      summary = 'Created voice-first audio plan prioritizing narration clarity and period ambience.';
    }
  } else if (step.stepType === 'quality') {
    const prevWarnings = Object.values(previousOutputs).flatMap((o) => o.warnings);
    const quranRefs = splitList(inputs.quran_refs);
    const hadithRefs = splitList(inputs.hadith_refs);

    if (step.subtype === 'Islamic source verification') {
      if (hadithRefs.length === 0) {
        warnings.push('No hadith citations supplied — do not assert sahih/hasan/da\'if authenticity without documented reference.');
      }
      if (quranRefs.length === 0) {
        warnings.push('No Qur\'an citations supplied — left blank rather than inventing verse references.');
      }
      warnings.push('Automatic ijma (consensus) declarations are disabled; scholarly disagreements require human review.');
      payload = {
        ...payload,
        quranReferencesSupplied: quranRefs,
        hadithReferencesSupplied: hadithRefs,
        ijmaDeclaredAutomatically: false,
        authenticityAutoAssigned: false,
        verificationStatus: 'Pending Qualified Human Review',
      };
      summary = `Checked Islamic source safeguards (${quranRefs.length} Qur'an, ${hadithRefs.length} hadith supplied; no auto-rulings).`;
    } else {
      const uniqueWarnings = Array.from(new Set([...warnings, ...prevWarnings]));
      payload = {
        ...payload,
        checksRun: [
          'Anachronism keyword scan',
          'Mixed-century era detection',
          'Islamic visual safeguard check',
          'Inherited warning propagation',
        ],
        warningCount: uniqueWarnings.length,
        findings: uniqueWarnings.length > 0 ? uniqueWarnings : ['No automated rule conflicts detected — manual scholarly review still advised.'],
      };
      summary = `Completed ${step.subtype}: ${uniqueWarnings.length} finding(s) flagged for review.`;
    }
  } else {
    // Export step
    const prevEntries = Object.entries(previousOutputs);
    payload = {
      ...payload,
      exportFormat: step.outputFormat,
      includedSteps: prevEntries.map(([k]) => k),
      totalPriorSteps: prevEntries.length,
      executionNotice: 'Pre-production planning package compiled locally (no external rendering or AI API call).',
    };
    summary = `Compiled ${step.outputFormat.toUpperCase()} package combining ${prevEntries.length} completed step(s).`;
  }

  const renderedText = [
    `## ${step.name} (${step.stepType} / ${step.subtype})`,
    `Mode: Local Rule-Based (deterministic — no external AI model)`,
    `Summary: ${summary}`,
    warnings.length > 0 ? `Warnings:\n${warnings.map((w) => `- ${w}`).join('\n')}` : '',
    '',
    '```json',
    JSON.stringify(payload, null, 2),
    '```',
  ]
    .filter(Boolean)
    .join('\n');

  return { summary, payload, warnings, renderedText };
}

export function formatGateLabel(gate: ApprovalGateType): string {
  switch (gate) {
    case 'disputed_claims':
      return 'Disputed historical claims';
    case 'fictionalized_dialogue':
      return 'Fictionalized / dramatized dialogue';
    case 'uncertain_visual':
      return 'Uncertain visual reconstruction';
    case 'external_provider_send':
      return 'Send data to external AI provider';
    case 'final_export':
      return 'Final package export';
    default:
      return 'None';
  }
}

export function buildWorkflowExportBundle(workflow: WorkflowRecord, steps: WorkflowStepRecord[]): string {
  return JSON.stringify(
    {
      format: 'hiws-workflow-bundle',
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      workflow,
      steps: [...steps].sort((a, b) => a.orderIndex - b.orderIndex),
    },
    null,
    2
  );
}

export function parseWorkflowImportJson(rawText: string): {
  valid: boolean;
  workflow?: WorkflowRecord;
  steps?: WorkflowStepRecord[];
  errors: string[];
} {
  let json: unknown;
  try {
    json = JSON.parse(rawText);
  } catch (err) {
    return { valid: false, errors: [`Invalid JSON: ${err instanceof Error ? err.message : 'parse error'}`] };
  }
  const parsed = workflowExportBundleSchema.safeParse(json);
  if (!parsed.success) {
    return {
      valid: false,
      errors: parsed.error.issues.slice(0, 6).map((i) => `${i.path.join('.') || 'root'}: ${i.message}`),
    };
  }
  const graph = validateWorkflowGraph(parsed.data.steps);
  if (!graph.valid) {
    return { valid: false, errors: graph.errors };
  }
  return { valid: true, workflow: parsed.data.workflow, steps: parsed.data.steps, errors: [] };
}

export function formatRunAsMarkdown(
  run: WorkflowRunRecord,
  stepResults: WorkflowStepResultRecord[],
  approvals: ExecutionApprovalRecord[]
): string {
  const lines: string[] = [
    `# ${run.workflowName} — Workflow Run Report`,
    '',
    `- **Run ID**: \`${run.id}\``,
    `- **Workflow Version**: v${run.workflowVersion}`,
    `- **Status**: ${run.status}`,
    `- **Execution Mode**: ${run.executionMode === 'local-rule-based' ? 'Local Rule-Based (no external LLM)' : `External AI (${run.providerId} / ${run.providerModel})`}`,
    `- **Started**: ${run.startedAt}`,
    run.endedAt ? `- **Ended**: ${run.endedAt}` : '',
    '',
    '> **Honesty Notice**: HIWS is a pre-production planning and workflow orchestration system. No video rendering, audio synthesis, or unverified scholarly rulings occurred.',
    '',
    '## Inputs',
    ...Object.entries(run.inputs).map(([k, v]) => `- **${k}**: ${v || '_(empty)_'}`),
    '',
    '## Step Results',
  ];

  for (const r of stepResults) {
    lines.push(
      `### ${r.stepName} (\`${r.stepKey}\`) — ${r.status.toUpperCase()}`,
      `- Type: ${r.stepType} / ${r.subtype} · Mode: ${r.executionMode} · Provider: ${r.providerId} (${r.providerModel}) · Duration: ${r.durationMs}ms · Attempts: ${r.attempts}`,
      r.outputSummary ? `- Summary: ${r.outputSummary}` : '',
      r.errorMessage ? `- **Error**: ${r.errorMessage}` : '',
      r.warnings.length > 0 ? `- Warnings: ${r.warnings.join(' | ')}` : '',
      ''
    );
  }

  if (approvals.length > 0) {
    lines.push('## Human Approvals');
    for (const a of approvals) {
      lines.push(
        `- **${a.stepName}** (${formatGateLabel(a.gateType)}): **${a.decision.toUpperCase()}** at ${a.decidedAt}${a.reviewerNote ? ` — "${a.reviewerNote}"` : ''}`
      );
    }
    lines.push('');
  }

  return lines.filter((l) => l !== undefined).join('\n');
}

export function formatRunAsCsv(stepResults: WorkflowStepResultRecord[]): string {
  const esc = (v: string | number | undefined) => {
    const str = String(v ?? '');
    return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const header = ['stepKey', 'stepName', 'stepType', 'subtype', 'executionMode', 'providerId', 'status', 'attempts', 'durationMs', 'summary', 'errorMessage', 'warnings'];
  const rows = stepResults.map((r) => [
    r.stepKey,
    r.stepName,
    r.stepType,
    r.subtype,
    r.executionMode,
    r.providerId,
    r.status,
    r.attempts,
    r.durationMs,
    r.outputSummary,
    r.errorMessage ?? '',
    r.warnings.join(' | '),
  ]);
  return [header.map(esc).join(','), ...rows.map((row) => row.map(esc).join(','))].join('\n');
}

export function buildRunHistoryExportJson(
  runs: WorkflowRunRecord[],
  results: WorkflowStepResultRecord[],
  approvals: ExecutionApprovalRecord[]
): string {
  return JSON.stringify(
    {
      format: 'hiws-workflow-run-history',
      exportedAt: new Date().toISOString(),
      notice: 'Secrets and API keys are never included in exported run history.',
      runCount: runs.length,
      runs: runs.map((run) => ({
        ...run,
        stepResults: results.filter((r) => r.runId === run.id),
        approvals: approvals.filter((a) => a.runId === run.id),
      })),
    },
    null,
    2
  );
}

export function computeDefaultProviderForMode(
  mode: 'local-rule-based' | 'external-ai',
  selectedProvider: AiProviderId
): AiProviderId {
  return mode === 'local-rule-based' ? 'local-rule-based' : selectedProvider;
}
