/**
 * Pure, unit-testable domain logic for Phase 7:
 * Project Memory & Continuity System.
 *
 * Strictly local-first IndexedDB organization:
 * - Never claims automatic sync with external AI systems.
 * - Never silently modifies scenes or overwrites existing memory records.
 * - Enforces historical honesty and clear source/uncertainty disclosure.
 */

import type {
  AudioPlanRecord,
  CharacterBibleRecord,
  ContextPackageFormat,
  ContinuityRuleRecord,
  ContinuityWarningRecord,
  EnvironmentBibleRecord,
  GraphEntityType,
  HistoricalClaimRecord,
  HistoricalEventRecord,
  HistoricalPeriodRecord,
  HistoricalSourceRecord,
  LightingPlanRecord,
  MemoryRelationshipRecord,
  ProductionDecisionRecord,
  ProductionProjectRecord,
  ProductionSceneRecord,
  ProjectMemoryEntryRecord,
  ShotRecord,
  VoiceProfileRecord,
} from '../types/models';

export interface RunContinuityCheckParams {
  project: ProductionProjectRecord;
  scenes: ProductionSceneRecord[];
  shots: ShotRecord[];
  lightingPlans: LightingPlanRecord[];
  audioPlans: AudioPlanRecord[];
  voiceProfiles: VoiceProfileRecord[];
  characterBibles: CharacterBibleRecord[];
  environmentBibles: EnvironmentBibleRecord[];
  continuityRules: ContinuityRuleRecord[];
  productionDecisions: ProductionDecisionRecord[];
  existingWarnings: ContinuityWarningRecord[];
}

function makeWarning(
  existingByFingerprint: Map<string, ContinuityWarningRecord>,
  data: {
    projectId: string;
    sceneId?: string;
    relatedMemoryId?: string;
    category: string;
    warning: string;
    conflictDescription: string;
    suggestedCorrection: string;
    fingerprint: string;
  }
): ContinuityWarningRecord {
  const now = new Date().toISOString();
  const prev = existingByFingerprint.get(data.fingerprint);
  return {
    id: prev?.id ?? `cw-${data.fingerprint.replace(/[^a-z0-9_-]/gi, '').slice(0, 60)}`,
    projectId: data.projectId,
    sceneId: data.sceneId,
    relatedMemoryId: data.relatedMemoryId,
    category: data.category,
    warning: data.warning,
    conflictDescription: data.conflictDescription,
    suggestedCorrection: data.suggestedCorrection,
    status: prev?.status ?? 'unresolved',
    resolutionNote: prev?.resolutionNote ?? '',
    fingerprint: data.fingerprint,
    detectedAt: prev?.detectedAt ?? now,
    updatedAt: prev?.updatedAt ?? now,
  };
}

/**
 * Compares current scenes/shots/audio against stored project memory, bibles,
 * continuity rules, and decisions. Preserves existing approved/dismissed status.
 */
export function runContinuityCheck(params: RunContinuityCheckParams): ContinuityWarningRecord[] {
  const {
    project,
    scenes,
    shots,
    lightingPlans,
    audioPlans,
    voiceProfiles,
    characterBibles,
    environmentBibles,
    continuityRules,
    productionDecisions,
    existingWarnings,
  } = params;

  const existingByFp = new Map(existingWarnings.map((w) => [w.fingerprint, w]));
  const results: ContinuityWarningRecord[] = [];
  const sortedScenes = [...scenes].sort((a, b) => a.sceneNumber - b.sceneNumber);

  // 1. Duplicate/non-sequential scene numbering (Timeline contradiction)
  const seenNumbers = new Map<number, ProductionSceneRecord>();
  for (const sc of sortedScenes) {
    const dup = seenNumbers.get(sc.sceneNumber);
    if (dup) {
      results.push(
        makeWarning(existingByFp, {
          projectId: project.id,
          sceneId: sc.id,
          category: 'Timeline contradiction',
          warning: `Duplicate Scene #${sc.sceneNumber}`,
          conflictDescription: `Both "${dup.title}" and "${sc.title}" share Scene Number ${sc.sceneNumber}.`,
          suggestedCorrection: 'Reorder scenes or assign unique sequential scene numbers.',
          fingerprint: `timeline-dup-${sc.sceneNumber}-${sc.id}`,
        })
      );
    } else {
      seenNumbers.set(sc.sceneNumber, sc);
    }
  }

  // 2. Character Bible checks (forbidden changes & costume consistency)
  for (const cb of characterBibles) {
    const forbiddenTerms = cb.forbiddenChanges
      .split(/[,;\n]+/)
      .map((s) => s.trim().toLowerCase())
      .filter((s) => s.length >= 3);

    for (const sc of sortedScenes) {
      const assigned = cb.sceneIds.includes(sc.id) || sc.charactersText.toLowerCase().includes(cb.name.toLowerCase());
      if (!assigned) continue;

      const sceneText = `${sc.description} ${sc.action} ${sc.charactersText} ${sc.props} ${sc.continuityNotes}`.toLowerCase();
      for (const term of forbiddenTerms) {
        if (sceneText.includes(term)) {
          results.push(
            makeWarning(existingByFp, {
              projectId: project.id,
              sceneId: sc.id,
              relatedMemoryId: cb.id,
              category: 'Character appearance / costume',
              warning: `Character Bible constraint flagged for ${cb.name}`,
              conflictDescription: `Scene ${sc.sceneNumber} (${sc.sceneCode}) mentions "${term}", listed under forbidden changes for "${cb.name}".`,
              suggestedCorrection: `Review against Character Bible (${cb.stableCharacterId}) approved variations or revise scene description.`,
              fingerprint: `cb-${cb.id}-${sc.id}-${term.slice(0, 24)}`,
            })
          );
        }
      }
    }
  }

  // 3. Environment Bible checks (lighting / location / architecture consistency)
  for (const eb of environmentBibles) {
    for (const sc of sortedScenes) {
      if (!eb.linkedSceneIds.includes(sc.id)) continue;

      const scLight = lightingPlans.find((l) => l.sceneId === sc.id);
      if (
        eb.lighting &&
        sc.lightingSummary &&
        scLight &&
        eb.lighting.toLowerCase().includes('golden') &&
        scLight.lightingType === 'Moonlight'
      ) {
        results.push(
          makeWarning(existingByFp, {
            projectId: project.id,
            sceneId: sc.id,
            relatedMemoryId: eb.id,
            category: 'Lighting change',
            warning: `Lighting shift vs Environment Bible (${eb.location})`,
            conflictDescription: `Environment Bible expects "${eb.lighting}" while Scene ${sc.sceneNumber} uses "${scLight.lightingType}".`,
            suggestedCorrection: 'Confirm whether time-of-day intentionally changed or update the lighting plan.',
            fingerprint: `eb-light-${eb.id}-${sc.id}`,
          })
        );
      }

      if (eb.location && sc.location && !sc.location.toLowerCase().includes(eb.location.toLowerCase().split(' ')[0])) {
        results.push(
          makeWarning(existingByFp, {
            projectId: project.id,
            sceneId: sc.id,
            relatedMemoryId: eb.id,
            category: 'Location change',
            warning: `Location mismatch vs Environment Bible`,
            conflictDescription: `Scene ${sc.sceneNumber} lists "${sc.location}" while linked Environment Bible specifies "${eb.location}".`,
            suggestedCorrection: 'Verify whether scene moved to a new location or update its linked Environment Bible.',
            fingerprint: `eb-loc-${eb.id}-${sc.id}`,
          })
        );
      }
    }
  }

  // 4. Continuity Rules (Prohibited keywords & modern anachronisms)
  const activeRules = continuityRules.filter((r) => r.enabled);
  for (const rule of activeRules) {
    for (const sc of sortedScenes) {
      const scShotsText = shots
        .filter((sh) => sh.sceneId === sc.id)
        .map((sh) => `${sh.subject} ${sh.action} ${sh.lighting} ${sh.audioCues}`)
        .join(' ');
      const haystack = `${sc.title} ${sc.description} ${sc.environmentText} ${sc.props} ${sc.action} ${sc.charactersText} ${sc.soundEffects} ${scShotsText}`.toLowerCase();

      if (rule.level === 'Prohibited') {
        for (const kw of rule.checkKeywords) {
          const clean = kw.trim().toLowerCase();
          if (clean.length >= 2 && haystack.includes(clean)) {
            results.push(
              makeWarning(existingByFp, {
                projectId: project.id,
                sceneId: sc.id,
                relatedMemoryId: rule.id,
                category: 'Unexpected prop / rule violation',
                warning: `Prohibited rule hit: ${rule.title}`,
                conflictDescription: `Scene ${sc.sceneNumber} (${sc.sceneCode}) contains prohibited term "${clean}".`,
                suggestedCorrection: rule.suggestedCorrection || 'Remove or replace with historically attested material.',
                fingerprint: `rule-${rule.id}-${sc.id}-${clean.slice(0, 20)}`,
              })
            );
          }
        }
      }
    }
  }

  // 5. Voice Profile inconsistencies across scenes
  for (const vp of voiceProfiles) {
    for (const plan of audioPlans) {
      if (plan.voiceProfileId === vp.id && !vp.continuitySceneIds.includes(plan.sceneId)) {
        const sc = scenes.find((s) => s.id === plan.sceneId);
        results.push(
          makeWarning(existingByFp, {
            projectId: project.id,
            sceneId: plan.sceneId,
            relatedMemoryId: vp.id,
            category: 'Voice inconsistency',
            warning: `Voice "${vp.voiceIdentity}" used outside assigned scenes`,
            conflictDescription: `Audio track "${plan.trackName}" assigns voice "${vp.voiceIdentity}" in ${sc ? `Scene ${sc.sceneNumber}` : 'an unlinked scene'}, which is missing from its continuity list.`,
            suggestedCorrection: 'Add the scene to the Voice Profile continuity list or assign the matching character voice.',
            fingerprint: `voice-cont-${vp.id}-${plan.id}`,
          })
        );
      }
    }
  }

  // 6. Conflicting / Superseded Decision references
  const supersededIds = new Set(productionDecisions.filter((d) => d.status === 'Superseded').map((d) => d.id));
  for (const d of productionDecisions) {
    if (d.status === 'Active' && d.supersededById && supersededIds.has(d.supersededById)) {
      results.push(
        makeWarning(existingByFp, {
          projectId: project.id,
          relatedMemoryId: d.id,
          category: 'Conflicting production decision',
          warning: `Active decision references a superseded decision`,
          conflictDescription: `Decision "${d.decision}" links to superseded record "${d.supersededById}".`,
          suggestedCorrection: 'Update decision status or verify which creative rule is authoritative.',
          fingerprint: `dec-conflict-${d.id}`,
        })
      );
    }
  }

  return results;
}

export interface UnifiedMemorySearchItem {
  id: string;
  projectId: string;
  category: string;
  title: string;
  snippet: string;
  updatedAt: string;
}

export function searchProjectMemory(
  query: string,
  filters: { projectId?: string; category?: string; sinceDate?: string },
  data: {
    memoryEntries: ProjectMemoryEntryRecord[];
    characterBibles: CharacterBibleRecord[];
    environmentBibles: EnvironmentBibleRecord[];
    scenes: ProductionSceneRecord[];
    decisions: ProductionDecisionRecord[];
    rules: ContinuityRuleRecord[];
    sources: HistoricalSourceRecord[];
  }
): UnifiedMemorySearchItem[] {
  const q = query.trim().toLowerCase();
  const sinceMs = filters.sinceDate ? new Date(filters.sinceDate).getTime() : 0;

  const all: UnifiedMemorySearchItem[] = [
    ...data.memoryEntries.map((m) => ({
      id: m.id,
      projectId: m.projectId,
      category: m.category,
      title: m.title,
      snippet: m.content,
      updatedAt: m.updatedAt,
    })),
    ...data.characterBibles.map((c) => ({
      id: c.id,
      projectId: c.projectId,
      category: 'Character Bible',
      title: c.name,
      snippet: `${c.appearance} ${c.costumeRules} ${c.forbiddenChanges}`,
      updatedAt: c.updatedAt,
    })),
    ...data.environmentBibles.map((e) => ({
      id: e.id,
      projectId: e.projectId,
      category: 'Environment Bible',
      title: e.location,
      snippet: `${e.architecture} ${e.materials} ${e.continuityRules}`,
      updatedAt: e.updatedAt,
    })),
    ...data.scenes.map((s) => ({
      id: s.id,
      projectId: s.projectId,
      category: 'Scene',
      title: `Scene ${s.sceneNumber}: ${s.title}`,
      snippet: `${s.description} ${s.location} ${s.continuityNotes}`,
      updatedAt: s.updatedAt,
    })),
    ...data.decisions.map((d) => ({
      id: d.id,
      projectId: d.projectId,
      category: 'Decision',
      title: d.decision,
      snippet: `${d.reason} (${d.status})`,
      updatedAt: d.updatedAt,
    })),
    ...data.rules.map((r) => ({
      id: r.id,
      projectId: r.projectId,
      category: 'Continuity Rule',
      title: `[${r.level}] ${r.title}`,
      snippet: r.description,
      updatedAt: r.updatedAt,
    })),
    ...data.sources.map((src) => ({
      id: src.id,
      projectId: filters.projectId ?? '',
      category: 'Historical Source',
      title: src.title,
      snippet: `${src.period} · ${src.description}`,
      updatedAt: src.updatedAt,
    })),
  ];

  return all
    .filter((item) => {
      if (filters.projectId && item.category !== 'Historical Source' && item.projectId !== filters.projectId) return false;
      if (filters.category && filters.category !== 'All' && item.category !== filters.category) return false;
      if (sinceMs > 0 && new Date(item.updatedAt).getTime() < sinceMs) return false;
      if (!q) return true;
      return `${item.title} ${item.snippet} ${item.category}`.toLowerCase().includes(q);
    })
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export interface ExplorerEdge {
  id: string;
  sourceType: GraphEntityType;
  sourceLabel: string;
  relationLabel: string;
  targetType: GraphEntityType;
  targetLabel: string;
  isManual: boolean;
}

export function buildRelationshipExplorerEdges(params: {
  project: ProductionProjectRecord;
  periods: HistoricalPeriodRecord[];
  events: HistoricalEventRecord[];
  sources: HistoricalSourceRecord[];
  claims: HistoricalClaimRecord[];
  characterBibles: CharacterBibleRecord[];
  environmentBibles: EnvironmentBibleRecord[];
  scenes: ProductionSceneRecord[];
  shots: ShotRecord[];
  audioPlans: AudioPlanRecord[];
  decisions: ProductionDecisionRecord[];
  manualEdges: MemoryRelationshipRecord[];
}): ExplorerEdge[] {
  const { project, sources, characterBibles, environmentBibles, scenes, shots, audioPlans, decisions, manualEdges } = params;
  const edges: ExplorerEdge[] = manualEdges.map((m) => ({
    id: m.id,
    sourceType: m.sourceType,
    sourceLabel: m.sourceLabel,
    relationLabel: m.relationLabel,
    targetType: m.targetType,
    targetLabel: m.targetLabel,
    isManual: true,
  }));

  for (const sc of scenes) {
    edges.push({
      id: `auto-proj-sc-${sc.id}`,
      sourceType: 'project',
      sourceLabel: project.title,
      relationLabel: 'contains',
      targetType: 'scene',
      targetLabel: `Scene ${sc.sceneNumber}: ${sc.title}`,
      isManual: false,
    });
    for (const srcId of sc.linkedKnowledgeSourceIds) {
      const src = sources.find((s) => s.id === srcId);
      if (src) {
        edges.push({
          id: `auto-sc-src-${sc.id}-${src.id}`,
          sourceType: 'scene',
          sourceLabel: sc.sceneCode,
          relationLabel: 'grounded in',
          targetType: 'source',
          targetLabel: src.title,
          isManual: false,
        });
      }
    }
  }
  for (const cb of characterBibles) {
    for (const scId of cb.sceneIds) {
      const sc = scenes.find((s) => s.id === scId);
      if (sc) {
        edges.push({
          id: `auto-cb-sc-${cb.id}-${sc.id}`,
          sourceType: 'character',
          sourceLabel: cb.name,
          relationLabel: 'appears in',
          targetType: 'scene',
          targetLabel: sc.sceneCode,
          isManual: false,
        });
      }
    }
  }
  for (const eb of environmentBibles) {
    for (const scId of eb.linkedSceneIds) {
      const sc = scenes.find((s) => s.id === scId);
      if (sc) {
        edges.push({
          id: `auto-eb-sc-${eb.id}-${sc.id}`,
          sourceType: 'environment',
          sourceLabel: eb.location,
          relationLabel: 'sets stage for',
          targetType: 'scene',
          targetLabel: sc.sceneCode,
          isManual: false,
        });
      }
    }
  }
  for (const sh of shots) {
    const sc = scenes.find((s) => s.id === sh.sceneId);
    if (sc) {
      edges.push({
        id: `auto-sc-sh-${sh.id}`,
        sourceType: 'scene',
        sourceLabel: sc.sceneCode,
        relationLabel: 'has shot',
        targetType: 'shot',
        targetLabel: sh.shotCode,
        isManual: false,
      });
    }
  }
  for (const ap of audioPlans) {
    const sc = scenes.find((s) => s.id === ap.sceneId);
    if (sc) {
      edges.push({
        id: `auto-sc-ap-${ap.id}`,
        sourceType: 'scene',
        sourceLabel: sc.sceneCode,
        relationLabel: 'includes audio',
        targetType: 'audio',
        targetLabel: ap.trackName,
        isManual: false,
      });
    }
  }
  for (const d of decisions) {
    edges.push({
      id: `auto-proj-dec-${d.id}`,
      sourceType: 'project',
      sourceLabel: project.title,
      relationLabel: `decision (${d.status})`,
      targetType: 'decision',
      targetLabel: d.decision,
      isManual: false,
    });
  }
  return edges;
}

export interface ContextSectionSelection {
  projectOverview: boolean;
  historicalContext: boolean;
  researchSources: boolean;
  characterBibles: boolean;
  environmentBibles: boolean;
  sceneSummaries: boolean;
  continuityRules: boolean;
  productionStyle: boolean;
  decisions: boolean;
}

export function buildContextPackage(params: {
  format: ContextPackageFormat;
  project: ProductionProjectRecord;
  sections: ContextSectionSelection;
  memoryEntries: ProjectMemoryEntryRecord[];
  characterBibles: CharacterBibleRecord[];
  environmentBibles: EnvironmentBibleRecord[];
  scenes: ProductionSceneRecord[];
  rules: ContinuityRuleRecord[];
  decisions: ProductionDecisionRecord[];
  sources: HistoricalSourceRecord[];
}): { output: string; includedSections: string[]; recordCount: number } {
  const { format, project, sections, memoryEntries, characterBibles, environmentBibles, scenes, rules, decisions, sources } = params;
  const generatedAt = new Date().toISOString();
  const includedSections: string[] = [];
  let recordCount = 0;

  const payload: Record<string, unknown> = {
    notice: 'Exported manually from local browser IndexedDB. External AI assistants do NOT automatically read HIWS memory.',
    exportedAt: generatedAt,
    projectId: project.id,
    projectTitle: project.title,
    lastUpdated: project.updatedAt,
  };

  if (sections.projectOverview) {
    includedSections.push('Project Overview');
    recordCount += 1;
    payload.projectOverview = {
      id: project.id,
      title: project.title,
      period: project.historicalPeriod,
      region: project.region,
      language: project.language,
      audience: project.targetAudience,
      visualStyle: project.visualStyle,
      aspectRatio: project.aspectRatio,
      targetDurationSec: project.targetDurationSec,
      status: project.status,
      description: project.description,
    };
  }
  if (sections.historicalContext) {
    const entries = memoryEntries.filter((m) => m.category === 'Historical Memory' || m.category === 'Project Identity');
    includedSections.push('Historical Context');
    recordCount += entries.length;
    payload.historicalMemory = entries.map((m) => ({ id: m.id, title: m.title, content: m.content, sources: m.sourceReferences, uncertainty: m.uncertaintyNotes, updatedAt: m.updatedAt }));
  }
  if (sections.researchSources) {
    includedSections.push('Research Sources');
    recordCount += sources.length;
    payload.sources = sources.slice(0, 12).map((s) => ({ id: s.id, title: s.title, period: s.period, confidence: s.confidenceLevel, evidenceType: s.evidenceType }));
  }
  if (sections.characterBibles) {
    includedSections.push('Character Bibles');
    recordCount += characterBibles.length;
    payload.characterBibles = characterBibles.map((c) => ({
      stableCharacterId: c.stableCharacterId,
      name: c.name,
      appearance: c.appearance,
      costumeRules: c.costumeRules,
      voice: c.voice,
      forbiddenChanges: c.forbiddenChanges,
      approvedVariations: c.approvedVariations,
      updatedAt: c.updatedAt,
    }));
  }
  if (sections.environmentBibles) {
    includedSections.push('Environment Bibles');
    recordCount += environmentBibles.length;
    payload.environmentBibles = environmentBibles.map((e) => ({
      stableEnvironmentId: e.stableEnvironmentId,
      location: e.location,
      period: e.historicalPeriod,
      architecture: e.architecture,
      lighting: e.lighting,
      materials: e.materials,
      continuityRules: e.continuityRules,
      updatedAt: e.updatedAt,
    }));
  }
  if (sections.sceneSummaries) {
    includedSections.push('Scene Summaries');
    recordCount += scenes.length;
    payload.scenes = scenes.map((s) => ({ id: s.id, code: s.sceneCode, number: s.sceneNumber, title: s.title, location: s.location, timeOfDay: s.timeOfDay, continuityNotes: s.continuityNotes }));
  }
  if (sections.continuityRules) {
    const enabledRules = rules.filter((r) => r.enabled);
    includedSections.push('Continuity Rules');
    recordCount += enabledRules.length;
    payload.continuityRules = enabledRules.map((r) => ({ id: r.id, level: r.level, title: r.title, description: r.description }));
  }
  if (sections.productionStyle) {
    const prodMem = memoryEntries.filter((m) => m.category === 'Production Memory');
    includedSections.push('Production Style & Audio');
    recordCount += prodMem.length;
    payload.productionStyle = {
      aspectRatio: project.aspectRatio,
      frameRate: project.frameRate,
      visualStyle: project.visualStyle,
      notes: prodMem.map((m) => ({ id: m.id, title: m.title, content: m.content })),
    };
  }
  if (sections.decisions) {
    includedSections.push('Production Decisions');
    recordCount += decisions.length;
    payload.decisions = decisions.map((d) => ({ id: d.id, status: d.status, decision: d.decision, reason: d.reason, date: d.decisionDate }));
  }

  if (format === 'json') {
    return { output: JSON.stringify(payload, null, 2), includedSections, recordCount };
  }

  const lines: string[] = [
    format === 'markdown' ? `# HIWS Context Package — ${project.title}` : `HIWS CONTEXT PACKAGE — ${project.title}`,
    `Project ID: ${project.id} | Last Updated: ${project.updatedAt}`,
    `Generated: ${generatedAt}`,
    `DISCLOSURE: Exported manually from local IndexedDB. External AI assistants cannot access browser storage automatically.`,
    '',
  ];

  if (sections.projectOverview) {
    lines.push(format === 'markdown' ? '## Project Overview' : '--- PROJECT OVERVIEW ---');
    lines.push(`Era: ${project.historicalPeriod} | Region: ${project.region} | Format: ${project.aspectRatio} @ ${project.frameRate} | Visual Style: ${project.visualStyle}`);
    lines.push(project.description, '');
  }
  if (sections.historicalContext) {
    lines.push(format === 'markdown' ? '## Historical Context & Uncertainty Warnings' : '--- HISTORICAL CONTEXT ---');
    for (const m of memoryEntries.filter((e) => e.category === 'Historical Memory' || e.category === 'Project Identity')) {
      lines.push(`- [${m.id}] ${m.title}: ${m.content}${m.sourceReferences ? ` (Sources: ${m.sourceReferences})` : ''}${m.uncertaintyNotes ? ` [Uncertainty: ${m.uncertaintyNotes}]` : ''}`);
    }
    lines.push('');
  }
  if (sections.researchSources) {
    lines.push(format === 'markdown' ? '## Research Sources' : '--- RESEARCH SOURCES ---');
    for (const s of sources.slice(0, 12)) {
      lines.push(`- [${s.id}] ${s.title} (${s.period}, ${s.evidenceType}, confidence: ${s.confidenceLevel})`);
    }
    lines.push('');
  }
  if (sections.characterBibles) {
    lines.push(format === 'markdown' ? '## Character Bibles' : '--- CHARACTER BIBLES ---');
    for (const c of characterBibles) {
      lines.push(`- [${c.stableCharacterId}] ${c.name}: ${c.appearance} | Costume: ${c.costumeRules} | Voice: ${c.voice} | Forbidden: ${c.forbiddenChanges}`);
    }
    lines.push('');
  }
  if (sections.environmentBibles) {
    lines.push(format === 'markdown' ? '## Environment Bibles' : '--- ENVIRONMENT BIBLES ---');
    for (const e of environmentBibles) {
      lines.push(`- [${e.stableEnvironmentId}] ${e.location} (${e.historicalPeriod}): ${e.architecture} | Materials: ${e.materials} | Rules: ${e.continuityRules}`);
    }
    lines.push('');
  }
  if (sections.sceneSummaries) {
    lines.push(format === 'markdown' ? '## Scene Summaries' : '--- SCENE SUMMARIES ---');
    for (const s of scenes) {
      lines.push(`- [${s.sceneCode}] Scene ${s.sceneNumber}: ${s.title} — ${s.location} (${s.timeOfDay}). Continuity: ${s.continuityNotes}`);
    }
    lines.push('');
  }
  if (sections.continuityRules) {
    lines.push(format === 'markdown' ? '## Continuity Rules' : '--- CONTINUITY RULES ---');
    for (const r of rules.filter((x) => x.enabled)) {
      lines.push(`- [${r.level}] ${r.title}: ${r.description}`);
    }
    lines.push('');
  }
  if (sections.productionStyle) {
    lines.push(format === 'markdown' ? '## Production Style & Audio' : '--- PRODUCTION STYLE ---');
    lines.push(`Visual Style: ${project.visualStyle} | Aspect Ratio: ${project.aspectRatio} | Frame Rate: ${project.frameRate}`);
    for (const m of memoryEntries.filter((e) => e.category === 'Production Memory')) {
      lines.push(`- [${m.id}] ${m.title}: ${m.content}`);
    }
    lines.push('');
  }
  if (sections.decisions) {
    lines.push(format === 'markdown' ? '## Production Decisions' : '--- PRODUCTION DECISIONS ---');
    for (const d of decisions) {
      lines.push(`- [${d.status}] ${d.decision} (${d.decisionDate}) — Reason: ${d.reason}`);
    }
    lines.push('');
  }

  lines.push(format === 'markdown' ? '## Safeguards' : '--- SAFEGUARDS ---');
  lines.push('- No visual depiction of Prophet Muhammad ﷺ; never invent physical appearance or fictional quotes.');

  return { output: lines.join('\n'), includedSections, recordCount };
}

export interface MemoryImportConflictItem {
  table: 'projectMemory' | 'characterBibles' | 'environmentBibles' | 'continuityRules' | 'productionDecisions';
  id: string;
  title: string;
  changed: boolean;
}

export function detectMemoryImportConflicts(
  incoming: {
    projectMemory: ProjectMemoryEntryRecord[];
    characterBibles: CharacterBibleRecord[];
    environmentBibles: EnvironmentBibleRecord[];
    continuityRules: ContinuityRuleRecord[];
    productionDecisions: ProductionDecisionRecord[];
  },
  existing: {
    projectMemory: ProjectMemoryEntryRecord[];
    characterBibles: CharacterBibleRecord[];
    environmentBibles: EnvironmentBibleRecord[];
    continuityRules: ContinuityRuleRecord[];
    productionDecisions: ProductionDecisionRecord[];
  }
): MemoryImportConflictItem[] {
  const conflicts: MemoryImportConflictItem[] = [];

  const check = <T extends { id: string }>(
    table: MemoryImportConflictItem['table'],
    inRows: T[],
    exRows: T[],
    labelFn: (r: T) => string
  ) => {
    const exMap = new Map(exRows.map((r) => [r.id, r]));
    for (const row of inRows) {
      const prev = exMap.get(row.id);
      if (prev) {
        conflicts.push({
          table,
          id: row.id,
          title: labelFn(row),
          changed: JSON.stringify(prev) !== JSON.stringify(row),
        });
      }
    }
  };

  check('projectMemory', incoming.projectMemory, existing.projectMemory, (r) => r.title);
  check('characterBibles', incoming.characterBibles, existing.characterBibles, (r) => r.name);
  check('environmentBibles', incoming.environmentBibles, existing.environmentBibles, (r) => r.location);
  check('continuityRules', incoming.continuityRules, existing.continuityRules, (r) => r.title);
  check('productionDecisions', incoming.productionDecisions, existing.productionDecisions, (r) => r.decision);

  return conflicts;
}
