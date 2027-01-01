/**
 * Non-destructive sync bridge between the 81 unified MCP skills registry
 * (`mcp-server/src/utils/skillRegistry.ts`) and the local browser IndexedDB
 * (`db.skills`, `db.skillVersions`, `db.skillDependencies`).
 *
 * Guarantees:
 * - Maps all 81 built-in skills accurately into the 13 predefined HIWS categories
 *   so zero categories appear empty after sync.
 * - Never overwrites or deletes user-edited skills or custom categories.
 */
import { db } from '../db/database';
import { PREDEFINED_SKILL_CATEGORIES } from '../db/skillCategories';
import type {
  SkillDependencyRecord,
  SkillRecord,
  SkillVersionRecord,
} from '../types/models';
import {
  getAllUnifiedSkills,
  type UnifiedSkillRecord,
} from '../../mcp-server/src/utils/skillRegistry';
import { extractMarkdownBody } from './skillMarkdown';
import { parseSectionsFromMarkdown } from './skillsEngine';

const VALID_CORE_CATEGORY_IDS = new Set(PREDEFINED_SKILL_CATEGORIES.map((c) => c.id));

const EXPLICIT_CATEGORY_MAP: Record<string, string> = {
  // Documentary (19)
  'script-intelligence': 'historical-storytelling',
  'documentary-story-architect': 'historical-storytelling',
  'emotional-journey-design': 'historical-storytelling',
  'storyboard-and-shot-planner': 'historical-storytelling',
  'historical-research-verification': 'historical-research',
  'historical-world-builder': 'cultural-reconstruction',
  'cultural-authenticity-design': 'cultural-reconstruction',
  'character-continuity-engine': 'character-design',
  'advanced-character-animation': 'character-design',
  'crowd-and-background-animation': 'cultural-reconstruction',
  'cinematic-scene-composition': 'cinematography',
  'advanced-camera-direction': 'cinematography',
  'cinematic-lighting-atmosphere': 'cinematography',
  'dialogue-and-voice-direction': 'audio-production',
  'bengali-voice-and-pronunciation-direction': 'audio-production',
  'immersive-soundscape-design': 'audio-production',
  'cinematic-music-direction': 'audio-production',
  'professional-video-editing': 'video-editing',
  'documentary-quality-control': 'historical-quality-control',

  // MovieLook Vocabulary (21)
  'movielook-vocabulary': 'visual-production-25d-3d',
  'movielook-terrain': 'historical-geography',
  'movielook-ocean': 'historical-geography',
  'movielook-sky-weather': 'historical-geography',
  'movielook-underwater': 'historical-geography',
  'movielook-vegetation': 'historical-geography',
  'movielook-snow': 'historical-geography',
  'movielook-desert': 'historical-geography',
  'movielook-storm': 'historical-geography',
  'movielook-space': 'historical-geography',
  'movielook-village': 'cultural-reconstruction',
  'movielook-city-night': 'cultural-reconstruction',
  'movielook-cozy-interior': 'architecture-design',
  'movielook-character': 'character-design',
  'movielook-camera': 'cinematography',
  'movielook-smooth-motion': 'visual-production-25d-3d',
  'movielook-materials': 'visual-production-25d-3d',
  'movielook-fire': 'visual-production-25d-3d',
  'movielook-magic-particles': 'visual-production-25d-3d',
  'movielook-color-post': 'video-editing',
  'movielook-sound': 'audio-production',

  // Realism Suite Phases 1–6 (30)
  'photoreal-skin-and-sss-lookdev': 'character-design',
  'expressive-eyes-and-micro-gaze': 'character-design',
  'micro-surface-weathering-and-decals': 'architecture-design',
  'optical-materials-and-caustics-lab': 'visual-production-25d-3d',
  'hair-beard-and-textile-fiber-realism': 'costume-design',
  'cloth-robe-and-banner-physics': 'costume-design',
  'fluid-splash-foam-and-ripple-dynamics': 'visual-production-25d-3d',
  'curl-smoke-steam-and-incense-volumetrics': 'visual-production-25d-3d',
  'living-ecology-and-ambient-fauna': 'historical-geography',
  'ground-contact-ik-and-surface-interaction': 'visual-production-25d-3d',
  'physical-lens-and-cinema-optics': 'cinematography',
  'handheld-gimbal-and-weight-motion': 'cinematography',
  'keyframe-i2v-chaining-and-frame-bridge': 'video-editing',
  'optical-flow-pacing-and-flicker-repair': 'video-editing',
  'spatial-180-rule-and-match-cut-continuity': 'video-editing',
  'multilingual-lip-sync-and-viseme-timing': 'character-design',
  'facial-action-micro-acting-system': 'character-design',
  'dramatic-subtext-and-silence-acting': 'character-design',
  'voice-performance-and-emotional-prosody': 'audio-production',
  'human-imperfection-and-life-signals': 'character-design',
  'islamic-geometric-architecture-craft': 'architecture-design',
  'historical-lighting-optics-and-flame-flicker': 'cinematography',
  'authentic-historical-crowd-choreography': 'cultural-reconstruction',
  'period-props-manuscripts-and-workshop-detail': 'cultural-reconstruction',
  'era-purity-and-anachronism-forensics': 'islamic-source-verification',
  'spatial-3d-audio-and-impulse-reverb': 'audio-production',
  'frame-accurate-foley-and-contact-sync': 'audio-production',
  'aces-color-pipeline-and-film-emulation': 'video-editing',
  'broadcast-loudness-and-audio-mastering': 'audio-production',
  'final-cinema-qa-and-delivery-matrix': 'historical-quality-control',
};

export function mapUnifiedSkillToLocalCategory(skill: Pick<UnifiedSkillRecord, 'id' | 'categoryId'>): string {
  if (EXPLICIT_CATEGORY_MAP[skill.id]) {
    return EXPLICIT_CATEGORY_MAP[skill.id];
  }
  if (VALID_CORE_CATEGORY_IDS.has(skill.categoryId)) {
    return skill.categoryId;
  }
  return 'historical-research';
}

export function buildSkillRecordFromUnified(
  skill: UnifiedSkillRecord,
  nowIso: string
): SkillRecord {
  const categoryId = mapUnifiedSkillToLocalCategory(skill);
  const body = extractMarkdownBody(skill.markdown);
  const sections = parseSectionsFromMarkdown(body);
  const scopeTag = skill.scope === 'core' ? 'core-skill' : `scope-${skill.scope}`;
  const tags = Array.from(new Set([...skill.tags, scopeTag])).slice(0, 12);

  return {
    id: skill.id,
    name: skill.name,
    description: skill.description,
    version: skill.version,
    tags,
    markdownContent: skill.markdown,
    enabled: skill.status === 'active',
    status: skill.status,
    categoryId,
    sections,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export interface BuiltInSyncResult {
  totalBuiltIn: number;
  addedSkills: number;
  repairedCategories: number;
  addedVersions: number;
  addedDependencies: number;
}

export function getBuiltInSkillCount(): number {
  return getAllUnifiedSkills().length;
}

/**
 * Inserts any missing built-in MCP skills (currently 81) into IndexedDB without
 * overwriting existing user-edited skill records.
 */
export async function syncBuiltInMcpSkillsToDb(options?: {
  repairCategories?: boolean;
}): Promise<BuiltInSyncResult> {
  const unified = getAllUnifiedSkills();
  const nowIso = new Date().toISOString();

  const [existingSkills, existingCats, existingVerIds, existingDepIds] = await Promise.all([
    db.skills.toArray(),
    db.skillCategories.toArray(),
    db.skillVersions.toCollection().primaryKeys(),
    db.skillDependencies.toCollection().primaryKeys(),
  ]);

  const existingSkillMap = new Map(existingSkills.map((s) => [s.id, s]));
  const validCatIds = new Set(existingCats.map((c) => c.id));
  for (const cat of PREDEFINED_SKILL_CATEGORIES) {
    validCatIds.add(cat.id);
  }
  const verIdSet = new Set(existingVerIds.map(String));
  const depIdSet = new Set(existingDepIds.map(String));

  const missingCats = PREDEFINED_SKILL_CATEGORIES.filter(
    (c) => !existingCats.some((existing) => existing.id === c.id)
  );
  if (missingCats.length > 0) {
    await db.skillCategories.bulkPut(missingCats);
  }

  const skillsToAdd: SkillRecord[] = [];
  const skillsToRepair: SkillRecord[] = [];
  const versionsToAdd: SkillVersionRecord[] = [];
  const depsToAdd: SkillDependencyRecord[] = [];

  const allKnownIds = new Set<string>([
    ...existingSkills.map((s) => s.id),
    ...unified.map((u) => u.id),
  ]);

  for (const u of unified) {
    const existing = existingSkillMap.get(u.id);
    const targetCategory = mapUnifiedSkillToLocalCategory(u);

    if (!existing) {
      const record = buildSkillRecordFromUnified(u, nowIso);
      skillsToAdd.push(record);

      const verId = `ver-${record.id}-${record.version}`;
      if (!verIdSet.has(verId)) {
        verIdSet.add(verId);
        versionsToAdd.push({
          id: verId,
          skillId: record.id,
          version: record.version,
          name: record.name,
          description: record.description,
          tags: record.tags,
          markdownContent: record.markdownContent,
          savedAt: nowIso,
          changeNote: 'Synced from HIWS built-in MCP skill registry',
          categoryId: record.categoryId,
          status: record.status,
          sections: record.sections,
        });
      }
    } else if (
      options?.repairCategories &&
      (!existing.categoryId || !validCatIds.has(existing.categoryId))
    ) {
      skillsToRepair.push({
        ...existing,
        categoryId: targetCategory,
        updatedAt: nowIso,
      });
    }

    for (const depId of u.dependencies) {
      if (!depId || depId === u.id || !allKnownIds.has(depId)) continue;
      const edgeId = `dep-${u.id}__${depId}`;
      if (!depIdSet.has(edgeId)) {
        depIdSet.add(edgeId);
        depsToAdd.push({
          id: edgeId,
          skillId: u.id,
          dependsOnSkillId: depId,
          note: 'Built-in prerequisite from HIWS skill registry',
          createdAt: nowIso,
        });
      }
    }
  }

  await db.transaction(
    'rw',
    [db.skills, db.skillVersions, db.skillDependencies],
    async () => {
      if (skillsToAdd.length > 0) await db.skills.bulkPut(skillsToAdd);
      if (skillsToRepair.length > 0) await db.skills.bulkPut(skillsToRepair);
      if (versionsToAdd.length > 0) await db.skillVersions.bulkPut(versionsToAdd);
      if (depsToAdd.length > 0) await db.skillDependencies.bulkPut(depsToAdd);
    }
  );

  return {
    totalBuiltIn: unified.length,
    addedSkills: skillsToAdd.length,
    repairedCategories: skillsToRepair.length,
    addedVersions: versionsToAdd.length,
    addedDependencies: depsToAdd.length,
  };
}
