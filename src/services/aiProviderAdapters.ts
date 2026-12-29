/**
 * Modular AI Provider Adapter Architecture for HIWS Phase 10.
 *
 * SECURITY & HONESTY RULES:
 * - Zero hardcoded API keys.
 * - API keys are NEVER stored in ordinary IndexedDB or exported in JSON/logs/MCP.
 * - External providers run strictly through server-side proxy (/api/ai/execute)
 *   with explicit user approval before sending any data.
 * - Local Rule-Based Mode is always available offline and labeled transparently.
 */
import type { AiProviderConfigRecord, AiProviderId, ProviderConnectionStatus, WorkflowStepRecord } from '../types/models';
import { executeLocalRuleBasedStep, type LocalStepExecutionOutput } from './workflowEngine';

export interface ProviderExecutionRequest {
  workflowId: string;
  workflowName: string;
  step: WorkflowStepRecord;
  inputs: Record<string, string>;
  previousOutputs: Record<string, LocalStepExecutionOutput>;
  userApprovedEgress: boolean;
  promptText: string;
}

export interface ProviderExecutionResponse {
  ok: boolean;
  executionMode: 'local-rule-based' | 'external-ai';
  providerId: AiProviderId;
  modelName: string;
  summary: string;
  payload: Record<string, unknown>;
  warnings: string[];
  errorMessage?: string;
  statusCode?: number;
  retryable?: boolean;
}

export interface ProviderValidationResult {
  valid: boolean;
  errors: string[];
}

export interface AiProviderAdapter {
  readonly id: AiProviderId;
  readonly providerName: string;
  readonly modelName: string;
  readonly connectionStatus: ProviderConnectionStatus;
  readonly apiKeyStatus: 'not_required' | 'missing' | 'configured_server_env';
  readonly requestFormat: string;
  readonly responseFormat: string;
  readonly errorHandling: string;
  readonly rateLimitHandling: string;
  validateConfig(config: AiProviderConfigRecord): ProviderValidationResult;
  execute(req: ProviderExecutionRequest): Promise<ProviderExecutionResponse>;
}

const SENSITIVE_KEY_NAMES = new Set([
  'apikey',
  'api_key',
  'api-key',
  'authorization',
  'bearer',
  'token',
  'secret',
  'password',
  'gemini_api_key',
  'anthropic_api_key',
  'openai_api_key',
  'openai_compat_api_key',
  'mcp_auth_token',
]);

/**
 * Recursively strips secret-like fields and bearer/key tokens before logging,
 * exporting, or returning data across MCP/UI boundaries.
 */
export function redactSecrets<T>(value: T): T {
  if (typeof value === 'string') {
    return value
      .replace(/\b(sk-[a-zA-Z0-9_-]{12,}|AIza[a-zA-Z0-9_-]{20,}|ghp_[a-zA-Z0-9]{16,})\b/g, '[REDACTED_KEY]')
      .replace(/Bearer\s+[a-zA-Z0-9._-]{12,}/gi, 'Bearer [REDACTED_TOKEN]') as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => redactSecrets(item)) as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY_NAMES.has(k.toLowerCase())) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = redactSecrets(v);
      }
    }
    return out as T;
  }
  return value;
}

export function validateProviderConfig(config: AiProviderConfigRecord): ProviderValidationResult {
  const errors: string[] = [];
  if (!config.providerName.trim()) errors.push('Provider name is required.');
  if (!config.modelName.trim()) errors.push('Model name is required.');
  if (config.id !== 'local-rule-based') {
    if (config.keyStoragePolicy !== 'server_env_only') {
      errors.push('External providers must enforce server_env_only key storage policy.');
    }
    if (config.endpointUrl) {
      try {
        const parsed = new URL(config.endpointUrl);
        if (parsed.protocol !== 'https:') {
          errors.push('External AI provider endpoint must use HTTPS.');
        }
      } catch {
        errors.push('Provider endpoint URL is invalid.');
      }
    }
  }
  return { valid: errors.length === 0, errors };
}

export class LocalRuleBasedAdapter implements AiProviderAdapter {
  readonly id = 'local-rule-based' as const;
  readonly providerName = 'local-rule-based';
  readonly modelName = 'deterministic-rules-v1';
  readonly connectionStatus = 'local_ready' as const;
  readonly apiKeyStatus = 'not_required' as const;
  readonly requestFormat = 'Structured local workflow inputs & prior step outputs';
  readonly responseFormat = 'Structured JSON + warnings + Markdown/CSV export text';
  readonly errorHandling = 'Throws explicit error on missing inputs or safeguard blocks; never skips silently.';
  readonly rateLimitHandling = 'Offline local execution — no rate limits or network fees.';

  validateConfig(config: AiProviderConfigRecord): ProviderValidationResult {
    return validateProviderConfig(config);
  }

  async execute(req: ProviderExecutionRequest): Promise<ProviderExecutionResponse> {
    try {
      const output = executeLocalRuleBasedStep(req.step, req.inputs, req.previousOutputs);
      return {
        ok: true,
        executionMode: 'local-rule-based',
        providerId: this.id,
        modelName: this.modelName,
        summary: output.summary,
        payload: output.payload,
        warnings: output.warnings,
      };
    } catch (err) {
      return {
        ok: false,
        executionMode: 'local-rule-based',
        providerId: this.id,
        modelName: this.modelName,
        summary: 'Step failed local validation or safeguard check.',
        payload: {},
        warnings: [],
        errorMessage: err instanceof Error ? err.message : 'Unknown local execution error.',
        retryable: true,
      };
    }
  }
}

function createServerProxyAdapter(config: AiProviderConfigRecord): AiProviderAdapter {
  return {
    id: config.id,
    providerName: config.providerName,
    modelName: config.modelName,
    connectionStatus: config.connectionStatus,
    apiKeyStatus: config.apiKeyStatus,
    requestFormat: config.requestFormat,
    responseFormat: config.responseFormat,
    errorHandling: config.errorHandlingNotes,
    rateLimitHandling: config.rateLimitNotes,
    validateConfig: validateProviderConfig,
    async execute(req: ProviderExecutionRequest): Promise<ProviderExecutionResponse> {
      if (!req.userApprovedEgress) {
        return {
          ok: false,
          executionMode: 'external-ai',
          providerId: config.id,
          modelName: config.modelName,
          summary: 'Blocked before sending: explicit user approval is required.',
          payload: {},
          warnings: [],
          errorMessage: `Approval required before sending workflow input to ${config.displayLabel}.`,
          retryable: true,
        };
      }

      if (!req.step.allowExternalAi) {
        return {
          ok: false,
          executionMode: 'external-ai',
          providerId: config.id,
          modelName: config.modelName,
          summary: 'Step policy prohibits external AI calls.',
          payload: {},
          warnings: [],
          errorMessage: `Step "${req.step.name}" is marked local-only.`,
          retryable: false,
        };
      }

      try {
        const res = await fetch('/api/ai/execute', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            providerId: config.id,
            modelName: config.modelName,
            workflowId: req.workflowId,
            stepKey: req.step.stepKey,
            stepName: req.step.name,
            promptText: req.promptText,
            approvedInput: redactSecrets(req.inputs),
            userApproved: true,
          }),
        });

        const data = (await res.json()) as {
          ok?: boolean;
          summary?: string;
          text?: string;
          model?: string;
          error?: string;
          warnings?: string[];
        };

        if (!res.ok || !data.ok) {
          return {
            ok: false,
            executionMode: 'external-ai',
            providerId: config.id,
            modelName: config.modelName,
            summary: 'External AI provider call failed.',
            payload: {},
            warnings: data.warnings ?? [],
            errorMessage: redactSecrets(data.error ?? `Provider returned HTTP ${res.status}.`),
            statusCode: res.status,
            retryable: res.status === 429 || res.status >= 500,
          };
        }

        return {
          ok: true,
          executionMode: 'external-ai',
          providerId: config.id,
          modelName: data.model ?? config.modelName,
          summary: data.summary ?? `Response received from ${config.displayLabel} (review before saving).`,
          payload: {
            mode: 'external-ai',
            provider: config.id,
            model: data.model ?? config.modelName,
            originalInputPreserved: redactSecrets(req.inputs),
            responseText: data.text ?? '',
            requiresHumanReview: true,
          },
          warnings: [
            ...(data.warnings ?? []),
            'External AI output requires human verification before accepting as historical fact.',
          ],
          statusCode: res.status,
        };
      } catch (err) {
        return {
          ok: false,
          executionMode: 'external-ai',
          providerId: config.id,
          modelName: config.modelName,
          summary: 'Network error calling server-side AI proxy.',
          payload: {},
          warnings: [],
          errorMessage: err instanceof Error ? err.message : 'Unable to reach /api/ai/execute.',
          retryable: true,
        };
      }
    },
  };
}

export function getProviderAdapter(config: AiProviderConfigRecord): AiProviderAdapter {
  if (config.id === 'local-rule-based') {
    return new LocalRuleBasedAdapter();
  }
  return createServerProxyAdapter(config);
}

/**
 * Deterministic mock adapter strictly for automated unit tests (never calls paid APIs).
 */
export class MockTestProviderAdapter implements AiProviderAdapter {
  readonly id = 'gemini' as const;
  readonly providerName = 'mock-test-provider';
  readonly modelName = 'mock-deterministic-0';
  readonly connectionStatus = 'connected' as const;
  readonly apiKeyStatus = 'configured_server_env' as const;
  readonly requestFormat = 'Mock test payload';
  readonly responseFormat = 'Mock deterministic JSON';
  readonly errorHandling = 'Returns simulated failure when failOnce/shouldFail is set.';
  readonly rateLimitHandling = 'Simulated retryable flag for tests.';

  private calls = 0;
  private shouldFail: boolean;

  constructor(options?: { shouldFail?: boolean }) {
    this.shouldFail = Boolean(options?.shouldFail);
  }

  getCallCount(): number {
    return this.calls;
  }

  setShouldFail(flag: boolean): void {
    this.shouldFail = flag;
  }

  validateConfig(config: AiProviderConfigRecord): ProviderValidationResult {
    return validateProviderConfig(config);
  }

  async execute(req: ProviderExecutionRequest): Promise<ProviderExecutionResponse> {
    this.calls += 1;
    if (!req.userApprovedEgress) {
      return {
        ok: false,
        executionMode: 'external-ai',
        providerId: this.id,
        modelName: this.modelName,
        summary: 'Blocked without user approval',
        payload: {},
        warnings: [],
        errorMessage: 'User approval is required before calling external provider.',
        retryable: true,
      };
    }
    if (this.shouldFail) {
      return {
        ok: false,
        executionMode: 'external-ai',
        providerId: this.id,
        modelName: this.modelName,
        summary: 'Simulated mock failure',
        payload: {},
        warnings: [],
        errorMessage: 'Simulated upstream error (mock provider).',
        statusCode: 503,
        retryable: true,
      };
    }
    return {
      ok: true,
      executionMode: 'external-ai',
      providerId: this.id,
      modelName: this.modelName,
      summary: `Mock response for ${req.step.name}`,
      payload: { mock: true, stepKey: req.step.stepKey, preservedInputs: req.inputs },
      warnings: ['Mock test output only.'],
    };
  }
}
