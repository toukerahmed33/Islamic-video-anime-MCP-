import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  FileArchive,
  GitCompareArrows,
  History,
  Play,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { db } from '../db/database';
import {
  SKILL_STATUSES,
  type SkillCategoryRecord,
  type SkillDependencyRecord,
  type SkillRecord,
  type SkillSections,
  type SkillStatus,
  type SkillTestRunRecord,
  type SkillVersionRecord,
} from '../types/models';
import {
  buildSkillMarkdown,
  bumpPatchVersion,
  exportSkillsZip,
  extractMarkdownBody,
  parseSkillMarkdown,
  skillToExportFilename,
  slugifyId,
  triggerFileDownload,
} from '../services/skillMarkdown';
import {
  buildStructuredMarkdownBody,
  compareSemver,
  EMPTY_SKILL_SECTIONS,
  getEffectiveSkillStatus,
  inferCategoryFromTags,
  parseSectionsFromMarkdown,
} from '../services/skillsEngine';
import { skillRecordSchema } from '../validators/schemas';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { VersionDiffModal } from '../components/VersionDiffModal';
import { SkillsDashboardPanel } from '../components/skills/SkillsDashboardPanel';
import { SkillCategoriesPanel } from '../components/skills/SkillCategoriesPanel';
import { SkillDependenciesPanel } from '../components/skills/SkillDependenciesPanel';
import { SkillSimulatorPanel } from '../components/skills/SkillSimulatorPanel';
import {
  getBuiltInSkillCount,
  syncBuiltInMcpSkillsToDb,
} from '../services/mcpSkillSync';

interface SkillsPageProps {
  revision: number;
  initialAction?: 'create' | 'import' | null;
  onConsumeInitialAction?: () => void;
  onDataChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

type SkillsTab = 'dashboard' | 'library' | 'categories' | 'simulator';

const SECTION_FIELDS: Array<{ key: keyof SkillSections; label: string; placeholder: string; rows?: number }> = [
  { key: 'roleAndExpertise', label: 'Role and Expertise', placeholder: 'e.g. Senior Islamic architectural historian specializing in 10th-century Al-Andalus.', rows: 2 },
  { key: 'primaryObjective', label: 'Primary Objective', placeholder: 'State the clear outcome this Skill helps produce.', rows: 2 },
  { key: 'requiredInputs', label: 'Required Inputs', placeholder: '- Target Period: Exact Islamic era\n- Region / City: Location\n- Scene Draft (optional): Draft details', rows: 3 },
  { key: 'stepByStepWorkflow', label: 'Step-by-Step Workflow', placeholder: '1. Verify century and dynasty.\n2. Cross-check material culture.\n3. Classify evidence types.', rows: 4 },
  { key: 'rulesAndConstraints', label: 'Rules and Constraints', placeholder: 'Never mix distinct centuries. Never visually depict Prophet Muhammad ﷺ.', rows: 3 },
  { key: 'researchRequirements', label: 'Research Requirements', placeholder: 'Require primary chronicle, archaeological, or academic reference for High confidence.', rows: 2 },
  { key: 'outputFormat', label: 'Output Format', placeholder: 'Structured table or numbered section list expected in output.', rows: 2 },
  { key: 'qualityChecklist', label: 'Quality Checklist', placeholder: '- Confirm masonry & arch profile.\n- Confirm textile dyes and footwear.', rows: 3 },
  { key: 'failureHandling', label: 'Failure Handling Instructions', placeholder: 'If required period or region is missing, stop and ask for clarification.', rows: 2 },
];

const STATUS_LABELS: Record<SkillStatus, string> = {
  active: 'Active',
  draft: 'Draft',
  disabled: 'Disabled',
};

export function SkillsPage({
  revision,
  initialAction,
  onConsumeInitialAction,
  onDataChanged,
  notify,
}: SkillsPageProps) {
  const [activeTab, setActiveTab] = useState<SkillsTab>('library');
  const [skills, setSkills] = useState<SkillRecord[]>([]);
  const [versions, setVersions] = useState<SkillVersionRecord[]>([]);
  const [categories, setCategories] = useState<SkillCategoryRecord[]>([]);
  const [dependencies, setDependencies] = useState<SkillDependencyRecord[]>([]);
  const [testRuns, setTestRuns] = useState<SkillTestRunRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters & Sorting
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | SkillStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [tagFilter, setTagFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'updated' | 'name' | 'version'>('updated');

  // Editor state
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [instructionMode, setInstructionMode] = useState<'structured' | 'markdown'>('structured');
  const [editorMode, setEditorMode] = useState<'edit' | 'preview' | 'split'>('split');
  const [showHistory, setShowHistory] = useState(false);
  const [simulatorSkillId, setSimulatorSkillId] = useState<string | null>(null);

  // Form fields
  const [formId, setFormId] = useState('');
  const [formName, setFormName] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formCategoryId, setFormCategoryId] = useState('historical-research');
  const [formVersion, setFormVersion] = useState('1.0.0');
  const [formTags, setFormTags] = useState('');
  const [formStatus, setFormStatus] = useState<SkillStatus>('draft');
  const [formSections, setFormSections] = useState<SkillSections>({ ...EMPTY_SKILL_SECTIONS });
  const [formMarkdown, setFormMarkdown] = useState('');
  const [changeNote, setChangeNote] = useState('');
  const [formErrors, setFormErrors] = useState<string[]>([]);

  // Version compare state
  const [compareLeftId, setCompareLeftId] = useState<string>('');
  const [compareRightId, setCompareRightId] = useState<string>('');
  const [diffModal, setDiffModal] = useState<{
    title: string;
    previousLabel: string;
    currentLabel: string;
    previousText: string;
    currentText: string;
  } | null>(null);

  // Dialogs
  const [deleteTarget, setDeleteTarget] = useState<SkillRecord | null>(null);
  const [pendingImport, setPendingImport] = useState<{
    record: SkillRecord;
    existing: SkillRecord | null;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const autoSyncedRef = useRef(false);
  const [syncingBuiltIns, setSyncingBuiltIns] = useState(false);
  const builtInTotal = useMemo(() => getBuiltInSkillCount(), []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [allSkills, allVersions, allCats, allDeps, allRuns] = await Promise.all([
        db.skills.orderBy('updatedAt').reverse().toArray(),
        db.skillVersions.orderBy('savedAt').reverse().toArray(),
        db.skillCategories.orderBy('orderIndex').toArray(),
        db.skillDependencies.toArray(),
        db.skillTestRuns.orderBy('createdAt').reverse().toArray(),
      ]);
      setSkills(allSkills);
      setVersions(allVersions);
      setCategories(allCats);
      setDependencies(allDeps);
      setTestRuns(allRuns);
    } catch (err) {
      notify('error', `Failed to load skills engine data: ${err instanceof Error ? err.message : 'database error'}`);
    } finally {
      setLoading(false);
    }
  }, [notify]);

  const handleSyncBuiltIns = useCallback(
    async (silentIfNoop = false) => {
      setSyncingBuiltIns(true);
      try {
        const res = await syncBuiltInMcpSkillsToDb({ repairCategories: !silentIfNoop });
        if (res.addedSkills > 0 || res.repairedCategories > 0) {
          await loadAll();
          onDataChanged();
          notify(
            'success',
            res.addedSkills > 0
              ? `Synced ${res.addedSkills} built-in skill(s) into local library (${res.totalBuiltIn} total available).`
              : `Repaired ${res.repairedCategories} built-in category assignment(s).`
          );
        } else if (!silentIfNoop) {
          notify('info', `All ${res.totalBuiltIn} built-in MCP skills are already synced locally.`);
        }
      } catch (err) {
        if (!silentIfNoop) {
          notify('error', `Failed to sync built-in skills: ${err instanceof Error ? err.message : 'database error'}`);
        }
      } finally {
        setSyncingBuiltIns(false);
      }
    },
    [loadAll, onDataChanged, notify]
  );

  useEffect(() => {
    void loadAll();
  }, [loadAll, revision]);

  useEffect(() => {
    if (autoSyncedRef.current) return;
    autoSyncedRef.current = true;
    void handleSyncBuiltIns(true);
  }, [handleSyncBuiltIns]);

  const startNewSkill = useCallback((defaultCategoryId?: string) => {
    const targetCat = defaultCategoryId || 'historical-research';
    const id = 'new-historical-skill';
    const starterSections: SkillSections = {
      roleAndExpertise: 'Islamic history research specialist.',
      primaryObjective: 'Describe the clear historical research or cinematic specification goal.',
      requiredInputs: '- Target Period: Exact Islamic era\n- Region / City: Geographic focus',
      stepByStepWorkflow: '1. Confirm historical period and region.\n2. Verify primary or archaeological sources.\n3. Draft specification.',
      rulesAndConstraints: '- Keep historical periods strictly separated.\n- Distinguish attested sources from Artistic Reconstruction.\n- Never visually depict Prophet Muhammad ﷺ.',
      researchRequirements: 'Cite real chronicles, monuments, or scholarly references; never fabricate sources.',
      outputFormat: '1. Period & Region\n2. Evidence Classification\n3. Production Specification',
      qualityChecklist: '- Period accuracy verified\n- Uncertain details flagged clearly',
      failureHandling: 'If required period or region is missing, stop and ask for clarification.',
    };
    const md = buildSkillMarkdown({
      id,
      description: 'Reusable historical research or cinematic specification skill.',
      version: '1.0.0',
      category: targetCat,
      status: 'draft',
      tags: ['research'],
      body: buildStructuredMarkdownBody(starterSections),
    });
    setActiveTab('library');
    setIsCreating(true);
    setSelectedId(null);
    setFormId('');
    setFormName('');
    setFormDescription('');
    setFormCategoryId(targetCat);
    setFormVersion('1.0.0');
    setFormTags('research');
    setFormStatus('draft');
    setFormSections(starterSections);
    setFormMarkdown(md);
    setChangeNote('Initial creation');
    setFormErrors([]);
    setShowHistory(false);
  }, []);

  const selectSkill = useCallback((skill: SkillRecord) => {
    const effectiveStatus = getEffectiveSkillStatus(skill);
    const derivedSections =
      skill.sections ?? parseSectionsFromMarkdown(extractMarkdownBody(skill.markdownContent));
    setIsCreating(false);
    setSelectedId(skill.id);
    setFormId(skill.id);
    setFormName(skill.name);
    setFormDescription(skill.description);
    setFormCategoryId(skill.categoryId ?? inferCategoryFromTags(skill.tags));
    setFormVersion(skill.version);
    setFormTags(skill.tags.join(', '));
    setFormStatus(effectiveStatus);
    setFormSections({ ...EMPTY_SKILL_SECTIONS, ...derivedSections });
    setFormMarkdown(skill.markdownContent);
    setChangeNote('');
    setFormErrors([]);
    setShowHistory(false);
    setCompareLeftId('');
    setCompareRightId('');
  }, []);

  useEffect(() => {
    if (!loading && !isCreating && !selectedId && skills.length > 0 && !initialAction) {
      selectSkill(skills[0]);
    }
  }, [loading, isCreating, selectedId, skills, initialAction, selectSkill]);

  useEffect(() => {
    if (initialAction === 'create') {
      startNewSkill();
      onConsumeInitialAction?.();
    } else if (initialAction === 'import') {
      setActiveTab('library');
      fileInputRef.current?.click();
      onConsumeInitialAction?.();
    }
  }, [initialAction, startNewSkill, onConsumeInitialAction]);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    skills.forEach((s) => s.tags.forEach((t) => set.add(t)));
    return Array.from(set).sort();
  }, [skills]);

  const categoryNameMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  const filteredSkills = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = skills.filter((s) => {
      const status = getEffectiveSkillStatus(s);
      if (statusFilter !== 'all' && status !== statusFilter) return false;
      if (categoryFilter !== 'all' && (s.categoryId ?? 'historical-research') !== categoryFilter) {
        return false;
      }
      if (tagFilter !== 'all' && !s.tags.includes(tagFilter)) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.tags.some((t) => t.toLowerCase().includes(q))
      );
    });

    list.sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'version') return compareSemver(b.version, a.version);
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
    return list;
  }, [skills, search, statusFilter, categoryFilter, tagFilter, sortBy]);

  const frontmatterCheck = useMemo(() => parseSkillMarkdown(formMarkdown), [formMarkdown]);

  const selectedVersions = useMemo(
    () => (selectedId ? versions.filter((v) => v.skillId === selectedId) : []),
    [versions, selectedId]
  );

  // Sync default two-version comparison dropdowns when history opens
  useEffect(() => {
    if (showHistory && selectedVersions.length >= 2) {
      if (!compareLeftId) setCompareLeftId(selectedVersions[1].id);
      if (!compareRightId) setCompareRightId(selectedVersions[0].id);
    } else if (showHistory && selectedVersions.length === 1) {
      if (!compareLeftId) setCompareLeftId(selectedVersions[0].id);
    }
  }, [showHistory, selectedVersions, compareLeftId, compareRightId]);

  const syncSectionsToMarkdown = (quiet = false): string => {
    const id = formId.trim() ? slugifyId(formId) : slugifyId(formName);
    const tags = formTags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const structuredBody = buildStructuredMarkdownBody(formSections);
    const body = structuredBody || extractMarkdownBody(formMarkdown) || '# Objective\n\nDescribe the Skill goal.';
    const rebuilt = buildSkillMarkdown({
      id,
      description: formDescription.trim() || 'Reusable HIWS skill specification.',
      version: formVersion.trim() || '1.0.0',
      category: formCategoryId,
      status: formStatus,
      tags,
      body,
    });
    setFormId(id);
    setFormMarkdown(rebuilt);
    if (!quiet) {
      notify('info', 'Structured instructions and metadata synced to SKILL.md.');
    }
    return rebuilt;
  };

  const syncMarkdownToSections = () => {
    const body = extractMarkdownBody(formMarkdown);
    const parsed = parseSectionsFromMarkdown(body);
    setFormSections({ ...EMPTY_SKILL_SECTIONS, ...parsed });
    const fm = parseSkillMarkdown(formMarkdown);
    if (fm.valid) {
      if (fm.frontmatter.category && categories.some((c) => c.id === fm.frontmatter.category)) {
        setFormCategoryId(fm.frontmatter.category);
      }
      if (fm.frontmatter.status) {
        setFormStatus(fm.frontmatter.status);
      }
      if (fm.frontmatter.version) {
        setFormVersion(fm.frontmatter.version);
      }
    }
    notify('info', 'Parsed headings from SKILL.md into structured editor fields.');
  };

  const handleSave = async () => {
    const now = new Date().toISOString();
    const idToUse = isCreating ? slugifyId(formId.trim() || formName.trim()) : selectedId ?? '';
    const tagsArray = formTags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    // If authoring in Structured mode, rebuild SKILL.md from the structured fields before saving
    const markdownToSave =
      instructionMode === 'structured' ? syncSectionsToMarkdown(true) : formMarkdown;

    const parsedMd = parseSkillMarkdown(markdownToSave);
    if (!parsedMd.valid) {
      setFormErrors(parsedMd.errors);
      notify('error', 'Fix SKILL.md frontmatter validation errors before saving.');
      return;
    }

    const existing = skills.find((s) => s.id === idToUse);
    if (isCreating && existing) {
      setFormErrors([`A skill with ID "${idToUse}" already exists. Choose a unique ID instead of overwriting.`]);
      notify('error', `Skill ID "${idToUse}" already exists.`);
      return;
    }

    const candidate: SkillRecord = {
      id: idToUse,
      name: formName.trim(),
      description: formDescription.trim(),
      version: formVersion.trim(),
      categoryId: formCategoryId,
      status: formStatus,
      tags: tagsArray,
      markdownContent: markdownToSave,
      enabled: formStatus === 'active',
      sections:
        instructionMode === 'structured'
          ? { ...formSections }
          : parseSectionsFromMarkdown(extractMarkdownBody(markdownToSave)),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };

    const validation = skillRecordSchema.safeParse(candidate);
    if (!validation.success) {
      setFormErrors(validation.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`));
      notify('error', 'Please fix the highlighted skill fields.');
      return;
    }

    try {
      await db.transaction('rw', [db.skills, db.skillVersions], async () => {
        if (existing) {
          // Archive previous snapshot non-destructively before saving update
          await db.skillVersions.put({
            id: `${existing.id}@${existing.version}@${Date.now()}`,
            skillId: existing.id,
            version: existing.version,
            name: existing.name,
            description: existing.description,
            categoryId: existing.categoryId,
            status: getEffectiveSkillStatus(existing),
            tags: [...existing.tags],
            sections: existing.sections ? { ...existing.sections } : undefined,
            markdownContent: existing.markdownContent,
            savedAt: now,
            changeNote: changeNote.trim() || `Archived prior to updating to v${candidate.version}`,
          });
        } else {
          await db.skillVersions.put({
            id: `${candidate.id}@${candidate.version}@${Date.now()}`,
            skillId: candidate.id,
            version: candidate.version,
            name: candidate.name,
            description: candidate.description,
            categoryId: candidate.categoryId,
            status: candidate.status,
            tags: [...candidate.tags],
            sections: candidate.sections ? { ...candidate.sections } : undefined,
            markdownContent: candidate.markdownContent,
            savedAt: now,
            changeNote: changeNote.trim() || 'Initial created version',
          });
        }
        await db.skills.put(validation.data);
      });

      setFormErrors([]);
      setIsCreating(false);
      setSelectedId(validation.data.id);
      setChangeNote('');
      await loadAll();
      onDataChanged();
      notify(
        'success',
        existing
          ? `Updated "${validation.data.name}" (previous version archived).`
          : `Created skill "${validation.data.name}".`
      );
    } catch (err) {
      notify('error', `Save failed: ${err instanceof Error ? err.message : 'database error'}`);
    }
  };

  const handleDuplicateSkill = async (sourceSkill: SkillRecord) => {
    const now = new Date().toISOString();
    const copyId = slugifyId(`${sourceSkill.id}-copy-${Date.now().toString(36).slice(-4)}`);
    const copyName = `${sourceSkill.name} (Copy)`;
    const body = extractMarkdownBody(sourceSkill.markdownContent);
    const copyMd = buildSkillMarkdown({
      id: copyId,
      description: sourceSkill.description,
      version: '1.0.0',
      category: sourceSkill.categoryId ?? inferCategoryFromTags(sourceSkill.tags),
      status: 'draft',
      tags: sourceSkill.tags,
      body,
    });
    const record: SkillRecord = {
      id: copyId,
      name: copyName,
      description: sourceSkill.description,
      version: '1.0.0',
      categoryId: sourceSkill.categoryId ?? inferCategoryFromTags(sourceSkill.tags),
      status: 'draft',
      tags: [...sourceSkill.tags],
      markdownContent: copyMd,
      enabled: false,
      sections: sourceSkill.sections
        ? { ...sourceSkill.sections }
        : parseSectionsFromMarkdown(body),
      createdAt: now,
      updatedAt: now,
    };
    await db.transaction('rw', [db.skills, db.skillVersions], async () => {
      await db.skills.put(record);
      await db.skillVersions.put({
        id: `${record.id}@${record.version}@${Date.now()}`,
        skillId: record.id,
        version: record.version,
        name: record.name,
        description: record.description,
        categoryId: record.categoryId,
        status: record.status,
        tags: [...record.tags],
        sections: record.sections ? { ...record.sections } : undefined,
        markdownContent: record.markdownContent,
        savedAt: now,
        changeNote: `Duplicated from ${sourceSkill.id} (v${sourceSkill.version})`,
      });
    });
    await loadAll();
    selectSkill(record);
    onDataChanged();
    notify('success', `Duplicated "${sourceSkill.name}" as Draft.`);
  };

  const handleToggleEnabled = async (skill: SkillRecord) => {
    const currentStatus = getEffectiveSkillStatus(skill);
    const nextStatus: SkillStatus = currentStatus === 'active' ? 'disabled' : 'active';
    const nextEnabled = nextStatus === 'active';
    const now = new Date().toISOString();
    try {
      await db.skills.update(skill.id, { status: nextStatus, enabled: nextEnabled, updatedAt: now });
      if (selectedId === skill.id) {
        setFormStatus(nextStatus);
      }
      await loadAll();
      onDataChanged();
      notify('success', `${skill.name} marked ${STATUS_LABELS[nextStatus]}.`);
    } catch (err) {
      notify('error', `Toggle failed: ${err instanceof Error ? err.message : 'database error'}`);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await db.transaction(
        'rw',
        [db.skills, db.skillVersions, db.skillDependencies, db.skillTestRuns],
        async () => {
          await db.skills.delete(deleteTarget.id);
          await db.skillVersions.where('skillId').equals(deleteTarget.id).delete();
          await db.skillDependencies.where('skillId').equals(deleteTarget.id).delete();
          await db.skillDependencies.where('dependsOnSkillId').equals(deleteTarget.id).delete();
          await db.skillTestRuns.where('skillId').equals(deleteTarget.id).delete();
        }
      );
      if (selectedId === deleteTarget.id) {
        setSelectedId(null);
      }
      const deletedName = deleteTarget.name;
      setDeleteTarget(null);
      await loadAll();
      onDataChanged();
      notify('success', `Deleted skill "${deletedName}".`);
    } catch (err) {
      notify('error', `Delete failed: ${err instanceof Error ? err.message : 'database error'}`);
    }
  };

  const handleImportFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = parseSkillMarkdown(text);
      if (!parsed.valid || !parsed.frontmatter.name || !parsed.frontmatter.description) {
        notify('error', `Invalid SKILL.md: ${parsed.errors[0] ?? 'Missing required frontmatter fields.'}`);
        return;
      }

      const id = slugifyId(parsed.frontmatter.name);
      const now = new Date().toISOString();
      const existing = skills.find((s) => s.id === id) ?? null;
      const tags = parsed.frontmatter.tags ?? ['imported'];
      const importedStatus: SkillStatus =
        parsed.frontmatter.status ?? (existing ? getEffectiveSkillStatus(existing) : 'draft');

      const record: SkillRecord = {
        id,
        name: parsed.frontmatter.name
          .split('-')
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(' '),
        description: parsed.frontmatter.description,
        version: parsed.frontmatter.version ?? '1.0.0',
        categoryId: inferCategoryFromTags(tags, parsed.frontmatter.category),
        status: importedStatus,
        tags,
        sections: parseSectionsFromMarkdown(parsed.body),
        // Preserve original uploaded SKILL.md content verbatim
        markdownContent: text,
        enabled: importedStatus === 'active',
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };

      if (existing) {
        setPendingImport({ record, existing });
      } else {
        await commitSkillImport(record, null);
      }
    } catch (err) {
      notify('error', `Could not read SKILL.md: ${err instanceof Error ? err.message : 'read error'}`);
    }
  };

  const commitSkillImport = async (record: SkillRecord, existing: SkillRecord | null) => {
    const now = new Date().toISOString();
    try {
      await db.transaction('rw', [db.skills, db.skillVersions], async () => {
        if (existing) {
          await db.skillVersions.put({
            id: `${existing.id}@${existing.version}@${Date.now()}`,
            skillId: existing.id,
            version: existing.version,
            name: existing.name,
            description: existing.description,
            categoryId: existing.categoryId,
            status: getEffectiveSkillStatus(existing),
            tags: [...existing.tags],
            sections: existing.sections ? { ...existing.sections } : undefined,
            markdownContent: existing.markdownContent,
            savedAt: now,
            changeNote: 'Archived prior to SKILL.md import replacement',
          });
        }
        await db.skills.put(record);
      });
      setPendingImport(null);
      await loadAll();
      selectSkill(record);
      setActiveTab('library');
      onDataChanged();
      notify(
        'success',
        existing ? `Replaced "${record.name}" (previous version archived).` : `Imported skill "${record.name}".`
      );
    } catch (err) {
      notify('error', `Import failed: ${err instanceof Error ? err.message : 'database error'}`);
    }
  };

  const handleExportCurrentSkill = () => {
    if (!formId && !selectedId) return;
    const filename = skillToExportFilename({
      id: selectedId || formId,
      version: formVersion || '1.0.0',
    });
    const content =
      instructionMode === 'structured' ? syncSectionsToMarkdown(true) : formMarkdown;
    triggerFileDownload(content, filename, 'text/markdown;charset=utf-8');
    notify('success', `Exported ${filename}.`);
  };

  const handleExportAllZip = async () => {
    if (skills.length === 0) {
      notify('info', 'No skills available to export.');
      return;
    }
    try {
      const blob = await exportSkillsZip(skills);
      const stamp = new Date().toISOString().slice(0, 10);
      triggerFileDownload(blob, `hiws-skills-${stamp}.zip`, 'application/zip');
      notify('success', `Exported ${skills.length} skills as ZIP package.`);
    } catch (err) {
      notify('error', `ZIP export failed: ${err instanceof Error ? err.message : 'error'}`);
    }
  };

  const handleRestoreVersion = (ver: SkillVersionRecord) => {
    setFormName(ver.name);
    setFormDescription(ver.description);
    if (ver.categoryId) setFormCategoryId(ver.categoryId);
    if (ver.status) setFormStatus(ver.status);
    setFormVersion(bumpPatchVersion(formVersion));
    setFormTags(ver.tags.join(', '));
    setFormMarkdown(ver.markdownContent);
    setFormSections({
      ...EMPTY_SKILL_SECTIONS,
      ...(ver.sections ?? parseSectionsFromMarkdown(extractMarkdownBody(ver.markdownContent))),
    });
    setChangeNote(`Restored content from v${ver.version}`);
    setShowHistory(false);
    notify(
      'info',
      `Loaded v${ver.version} into editor with bumped patch version. Click Save Skill Update to commit without overwriting history.`
    );
  };

  const handleCompareSelectedVersions = () => {
    const left = selectedVersions.find((v) => v.id === compareLeftId);
    const right = selectedVersions.find((v) => v.id === compareRightId);
    if (!left || !right) {
      notify('info', 'Select two snapshots to compare.');
      return;
    }
    setDiffModal({
      title: `Compare Versions: ${formName || selectedId || 'Skill'}`,
      previousLabel: `v${left.version} (${new Date(left.savedAt).toLocaleDateString()})`,
      currentLabel: `v${right.version} (${new Date(right.savedAt).toLocaleDateString()})`,
      previousText: left.markdownContent,
      currentText: right.markdownContent,
    });
  };

  const TABS: Array<{ id: SkillsTab; label: string }> = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'library', label: `Library & Editor (${skills.length})` },
    { id: 'categories', label: `Categories (${categories.length})` },
    { id: 'simulator', label: 'Simulator' },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Global Toolbar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold text-sand-primary">Advanced Skills Engine</h1>
          <p className="mt-1 text-sm text-sand-secondary">
            Modular, categorized, version-controlled Agent Skills with dependency checking and local simulation.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".md,text/markdown,text/plain"
            onChange={handleImportFile}
            className="hidden"
            aria-label="Import SKILL.md file"
          />
          <button
            type="button"
            disabled={syncingBuiltIns}
            onClick={() => void handleSyncBuiltIns(false)}
            className="whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 rounded-md border border-gold/40 bg-gold-soft px-3.5 py-2 text-xs font-medium text-gold transition-colors hover:opacity-90 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncingBuiltIns ? 'animate-spin' : ''}`} />
            {syncingBuiltIns ? 'Syncing…' : `Sync ${builtInTotal} Built-in`}
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3.5 py-2 text-xs font-medium text-sand-primary transition-colors hover:bg-surface-hover"
          >
            <Upload className="h-3.5 w-3.5" />
            Import SKILL.md
          </button>
          <button
            type="button"
            onClick={handleExportAllZip}
            className="whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3.5 py-2 text-xs font-medium text-sand-primary transition-colors hover:bg-surface-hover"
          >
            <FileArchive className="h-3.5 w-3.5" />
            Export ZIP
          </button>
          <button
            type="button"
            onClick={() => startNewSkill()}
            className="whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 rounded-md bg-gold px-4 py-2 text-xs font-semibold text-[#14130f] transition-colors hover:bg-gold-hover"
          >
            <Plus className="h-3.5 w-3.5" />
            New Skill
          </button>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div
        className="grid grid-cols-2 gap-1 rounded-md border border-border-subtle bg-surface p-1 w-full sm:inline-flex sm:w-fit"
        role="tablist"
        aria-label="Skills Engine sections"
      >
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`whitespace-nowrap rounded px-3.5 py-1.5 text-xs font-medium transition-colors ${
              activeTab === tab.id
                ? 'bg-gold-soft text-gold'
                : 'text-sand-secondary hover:text-sand-primary'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Dashboard Tab */}
      {activeTab === 'dashboard' && (
        <SkillsDashboardPanel
          skills={skills}
          categories={categories}
          dependencyCount={dependencies.length}
          testRunCount={testRuns.length}
          onSelectCategory={(categoryId) => {
            setCategoryFilter(categoryId);
            setActiveTab('library');
          }}
          onSelectStatus={(status) => {
            setStatusFilter(status);
            setActiveTab('library');
          }}
          onOpenSkill={(skill) => {
            selectSkill(skill);
            setActiveTab('library');
          }}
        />
      )}

      {/* Categories Tab */}
      {activeTab === 'categories' && (
        <SkillCategoriesPanel
          categories={categories}
          skills={skills}
          onSelectCategory={(categoryId) => {
            setCategoryFilter(categoryId);
            setActiveTab('library');
          }}
          onCreateInCategory={(categoryId) => {
            startNewSkill(categoryId);
          }}
          onDataChanged={() => {
            void loadAll();
            onDataChanged();
          }}
          notify={notify}
        />
      )}

      {/* Simulator Tab */}
      {activeTab === 'simulator' && (
        <SkillSimulatorPanel
          skills={skills}
          dependencies={dependencies}
          testRuns={testRuns}
          initialSkillId={simulatorSkillId || selectedId}
          onDataChanged={() => {
            void loadAll();
            onDataChanged();
          }}
          notify={notify}
        />
      )}

      {/* Library & Editor Tab */}
      {activeTab === 'library' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Left List Column */}
          <div className="xl:col-span-4 space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-sand-muted" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, description, ID, or tag"
                aria-label="Search skills"
                className="w-full rounded-md border border-border-subtle bg-surface py-2 pl-9 pr-3 text-sm text-sand-primary placeholder:text-sand-muted focus:border-gold focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter skills by category"
                className="rounded-md border border-border-subtle bg-surface px-2.5 py-1.5 text-xs text-sand-secondary focus:border-gold focus:outline-none"
              >
                <option value="all">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'updated' | 'name' | 'version')}
                aria-label="Sort skills"
                className="rounded-md border border-border-subtle bg-surface px-2.5 py-1.5 text-xs text-sand-secondary focus:border-gold focus:outline-none"
              >
                <option value="updated">Sort: Recently Updated</option>
                <option value="name">Sort: Name (A–Z)</option>
                <option value="version">Sort: Version</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                className="flex rounded-md border border-border-subtle bg-surface p-0.5"
                role="group"
                aria-label="Filter by status"
              >
                {(['all', ...SKILL_STATUSES] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={`whitespace-nowrap rounded px-2 py-1 text-[11px] font-medium capitalize transition-colors ${
                      statusFilter === status
                        ? 'bg-gold-soft text-gold'
                        : 'text-sand-muted hover:text-sand-primary'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
              <select
                value={tagFilter}
                onChange={(e) => setTagFilter(e.target.value)}
                aria-label="Filter skills by tag"
                className="rounded-md border border-border-subtle bg-surface px-2.5 py-1 text-xs text-sand-secondary focus:border-gold focus:outline-none"
              >
                <option value="all">All Tags</option>
                {allTags.map((tag) => (
                  <option key={tag} value={tag}>
                    {tag}
                  </option>
                ))}
              </select>
            </div>

            <div className="overflow-hidden rounded-lg border border-border-subtle bg-surface">
              {loading ? (
                <div className="p-6 text-center text-sm text-sand-muted">Loading local skills…</div>
              ) : filteredSkills.length === 0 ? (
                <div className="p-6 text-center">
                  <p className="text-sm text-sand-secondary">No skills match your filters.</p>
                  <button
                    type="button"
                    onClick={() => startNewSkill()}
                    className="mt-3 rounded-md border border-border-strong px-3 py-1.5 text-xs font-medium text-gold hover:bg-surface-hover"
                  >
                    Create a Skill
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-border-subtle">
                  {filteredSkills.map((skill) => {
                    const active = !isCreating && selectedId === skill.id;
                    const status = getEffectiveSkillStatus(skill);
                    const catName =
                      categoryNameMap.get(skill.categoryId ?? 'historical-research') ??
                      'Historical Research';
                    return (
                      <li key={skill.id} className={active ? 'bg-surface-raised' : ''}>
                        <div className="flex items-start justify-between gap-2 px-4 py-3">
                          <button
                            type="button"
                            onClick={() => selectSkill(skill)}
                            className="min-w-0 flex-1 text-left"
                          >
                            <div
                              className={`truncate text-sm font-medium ${
                                active ? 'text-gold' : 'text-sand-primary'
                              }`}
                            >
                              {skill.name}
                            </div>
                            <div className="mt-0.5 text-[11px] text-sand-muted tabular-nums">
                              <span>v{skill.version}</span>
                              <span aria-hidden="true"> · </span>
                              <span
                                className={
                                  status === 'active'
                                    ? 'text-teal-text'
                                    : status === 'draft'
                                      ? 'text-gold'
                                      : 'text-sand-muted'
                                }
                              >
                                {STATUS_LABELS[status]}
                              </span>
                              <span aria-hidden="true"> · </span>
                              <span className="truncate">{catName}</span>
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleToggleEnabled(skill)}
                            aria-label={`${status === 'active' ? 'Disable' : 'Enable'} ${skill.name}`}
                            className={`mt-0.5 whitespace-nowrap shrink-0 rounded border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                              status === 'active'
                                ? 'border-teal/50 text-teal-text hover:bg-teal-soft'
                                : 'border-border-strong text-sand-muted hover:text-sand-primary'
                            }`}
                          >
                            {status === 'active' ? 'On' : 'Off'}
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>

          {/* Right Editor Column */}
          <div className="xl:col-span-8">
            <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
                <div>
                  <h2 className="text-xl font-semibold text-sand-primary">
                    {isCreating ? 'Create New Skill' : formName || 'Select a Skill'}
                  </h2>
                  <p className="mt-0.5 font-mono text-xs text-sand-muted tabular-nums">
                    {isCreating
                      ? 'New SKILL.md record'
                      : `ID: ${selectedId ?? '—'} · v${formVersion} · ${STATUS_LABELS[formStatus]}`}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {!isCreating && selectedId && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setSimulatorSkillId(selectedId);
                          setActiveTab('simulator');
                        }}
                        className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-md border border-teal/50 px-3 py-1.5 text-xs font-medium text-teal-text hover:bg-teal-soft"
                      >
                        <Play className="h-3.5 w-3.5" />
                        Simulate
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const target = skills.find((s) => s.id === selectedId);
                          if (target) void handleDuplicateSkill(target);
                        }}
                        className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-md border border-border-strong px-3 py-1.5 text-xs font-medium text-sand-secondary hover:bg-surface-hover hover:text-sand-primary"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        Duplicate
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowHistory((h) => !h)}
                        className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-md border border-border-strong px-3 py-1.5 text-xs font-medium text-sand-secondary hover:bg-surface-hover hover:text-sand-primary"
                      >
                        <History className="h-3.5 w-3.5" />
                        History ({selectedVersions.length})
                      </button>
                      <button
                        type="button"
                        onClick={handleExportCurrentSkill}
                        className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-md border border-border-strong px-3 py-1.5 text-xs font-medium text-sand-secondary hover:bg-surface-hover hover:text-sand-primary"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Export .md
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const target = skills.find((s) => s.id === selectedId);
                          if (target) setDeleteTarget(target);
                        }}
                        aria-label={`Delete skill ${formName}`}
                        className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-md border border-danger/40 px-3 py-1.5 text-xs font-medium text-danger hover:bg-danger-soft"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Version Control & Two-Version Comparison Panel */}
              {showHistory && !isCreating && (
                <div className="rounded-md border border-border-subtle bg-[#141411] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-semibold text-sand-primary">
                      Saved Version History (Non-Destructive)
                    </div>
                    {selectedVersions.length >= 2 && (
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <select
                          aria-label="Select base version for comparison"
                          value={compareLeftId}
                          onChange={(e) => setCompareLeftId(e.target.value)}
                          className="rounded border border-border-subtle bg-surface px-2 py-1 text-sand-primary"
                        >
                          {selectedVersions.map((v) => (
                            <option key={v.id} value={v.id}>
                              v{v.version} ({new Date(v.savedAt).toLocaleDateString()})
                            </option>
                          ))}
                        </select>
                        <span className="text-sand-muted">vs</span>
                        <select
                          aria-label="Select target version for comparison"
                          value={compareRightId}
                          onChange={(e) => setCompareRightId(e.target.value)}
                          className="rounded border border-border-subtle bg-surface px-2 py-1 text-sand-primary"
                        >
                          {selectedVersions.map((v) => (
                            <option key={v.id} value={v.id}>
                              v{v.version} ({new Date(v.savedAt).toLocaleDateString()})
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={handleCompareSelectedVersions}
                          className="inline-flex items-center gap-1 rounded border border-teal/50 px-2.5 py-1 text-teal-text hover:bg-teal-soft"
                        >
                          <GitCompareArrows className="h-3 w-3" />
                          Compare Pair
                        </button>
                      </div>
                    )}
                  </div>
                  {selectedVersions.length === 0 ? (
                    <p className="text-xs text-sand-muted">No previous snapshots recorded yet.</p>
                  ) : (
                    <ul className="divide-y divide-border-subtle">
                      {selectedVersions.map((ver) => (
                        <li
                          key={ver.id}
                          className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs"
                        >
                          <div>
                            <span className="font-mono text-gold">v{ver.version}</span>
                            <span className="text-sand-muted"> · {ver.changeNote} · </span>
                            <span className="font-mono text-sand-muted tabular-nums">
                              {new Date(ver.savedAt).toLocaleString()}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setDiffModal({
                                  title: `Diff: ${formName || selectedId || 'Skill'}`,
                                  previousLabel: `v${ver.version}`,
                                  currentLabel: 'Current Editor Draft',
                                  previousText: ver.markdownContent,
                                  currentText: formMarkdown,
                                })
                              }
                              className="inline-flex items-center gap-1 rounded border border-border-strong px-2.5 py-1 text-[11px] text-teal-text hover:bg-teal-soft"
                            >
                              <GitCompareArrows className="h-3 w-3" />
                              Compare Diff
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRestoreVersion(ver)}
                              className="rounded border border-border-strong px-2.5 py-1 text-[11px] text-sand-primary hover:bg-surface-hover"
                            >
                              Restore
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {/* Basic Metadata Form */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="skill-name" className="block text-xs font-medium text-sand-secondary">
                    Skill Name
                  </label>
                  <input
                    id="skill-name"
                    type="text"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="e.g. Ottoman vs Umayyad Masonry Audit"
                    className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-sm text-sand-primary focus:border-gold focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="skill-id" className="block text-xs font-medium text-sand-secondary">
                    Unique Skill ID / Slug
                  </label>
                  <input
                    id="skill-id"
                    type="text"
                    value={formId}
                    disabled={!isCreating}
                    onChange={(e) => setFormId(e.target.value)}
                    placeholder="auto-generated-from-name"
                    className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 font-mono text-xs text-sand-primary disabled:opacity-60 focus:border-gold focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="skill-desc" className="block text-xs font-medium text-sand-secondary">
                    Description
                  </label>
                  <input
                    id="skill-desc"
                    type="text"
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="Describe when an external AI client should apply this skill (min 10 chars)"
                    className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-sm text-sand-primary focus:border-gold focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="skill-category" className="block text-xs font-medium text-sand-secondary">
                    Category
                  </label>
                  <select
                    id="skill-category"
                    value={formCategoryId}
                    onChange={(e) => setFormCategoryId(e.target.value)}
                    className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-sm text-sand-primary focus:border-gold focus:outline-none"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="skill-status" className="block text-xs font-medium text-sand-secondary">
                    Status
                  </label>
                  <select
                    id="skill-status"
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as SkillStatus)}
                    className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-sm text-sand-primary focus:border-gold focus:outline-none"
                  >
                    {SKILL_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {STATUS_LABELS[st]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="skill-version" className="block text-xs font-medium text-sand-secondary">
                    Version (semver)
                  </label>
                  <div className="mt-1 flex gap-2">
                    <input
                      id="skill-version"
                      type="text"
                      value={formVersion}
                      onChange={(e) => setFormVersion(e.target.value)}
                      className="w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 font-mono text-xs tabular-nums text-sand-primary focus:border-gold focus:outline-none"
                    />
                    {!isCreating && (
                      <button
                        type="button"
                        onClick={() => setFormVersion(bumpPatchVersion(formVersion))}
                        className="whitespace-nowrap shrink-0 rounded-md border border-border-strong px-2.5 text-xs text-sand-secondary hover:bg-surface-hover"
                      >
                        + Patch
                      </button>
                    )}
                  </div>
                </div>
                <div>
                  <label htmlFor="skill-tags" className="block text-xs font-medium text-sand-secondary">
                    Tags (comma-separated)
                  </label>
                  <input
                    id="skill-tags"
                    type="text"
                    value={formTags}
                    onChange={(e) => setFormTags(e.target.value)}
                    placeholder="research, architecture, abbasid"
                    className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-sm text-sand-primary focus:border-gold focus:outline-none"
                  />
                </div>
              </div>

              {/* Dependencies Panel (for saved skills) */}
              {!isCreating && selectedId && (
                <SkillDependenciesPanel
                  skillId={selectedId}
                  allSkills={skills}
                  allDependencies={dependencies}
                  onDataChanged={() => {
                    void loadAll();
                    onDataChanged();
                  }}
                  notify={notify}
                />
              )}

              {/* Instruction Authoring Mode Toggle */}
              <div className="space-y-3 border-t border-border-subtle pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex rounded-md border border-border-subtle bg-[#12120f] p-0.5">
                    <button
                      type="button"
                      onClick={() => setInstructionMode('structured')}
                      className={`rounded px-3 py-1 text-xs font-medium transition-colors ${
                        instructionMode === 'structured'
                          ? 'bg-gold-soft text-gold'
                          : 'text-sand-muted hover:text-sand-primary'
                      }`}
                    >
                      Structured Instructions (9 Sections)
                    </button>
                    <button
                      type="button"
                      onClick={() => setInstructionMode('markdown')}
                      className={`rounded px-3 py-1 text-xs font-medium transition-colors ${
                        instructionMode === 'markdown'
                          ? 'bg-gold-soft text-gold'
                          : 'text-sand-muted hover:text-sand-primary'
                      }`}
                    >
                      SKILL.md & Preview
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {instructionMode === 'structured' ? (
                      <button
                        type="button"
                        onClick={() => syncSectionsToMarkdown(false)}
                        className="rounded-md border border-border-strong px-3 py-1.5 text-xs text-sand-secondary hover:bg-surface-hover hover:text-sand-primary"
                      >
                        Sync → SKILL.md
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={syncMarkdownToSections}
                        className="rounded-md border border-border-strong px-3 py-1.5 text-xs text-sand-secondary hover:bg-surface-hover hover:text-sand-primary"
                      >
                        Parse SKILL.md → Sections
                      </button>
                    )}
                  </div>
                </div>

                {instructionMode === 'structured' ? (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {SECTION_FIELDS.map((field) => (
                      <div
                        key={field.key}
                        className={field.key === 'stepByStepWorkflow' || field.key === 'rulesAndConstraints' ? 'sm:col-span-2' : ''}
                      >
                        <label
                          htmlFor={`sec-${field.key}`}
                          className="block text-xs font-medium text-sand-secondary"
                        >
                          {field.label}
                        </label>
                        <textarea
                          id={`sec-${field.key}`}
                          rows={field.rows ?? 2}
                          value={formSections[field.key]}
                          onChange={(e) =>
                            setFormSections((prev) => ({
                              ...prev,
                              [field.key]: e.target.value,
                            }))
                          }
                          placeholder={field.placeholder}
                          className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs leading-relaxed text-sand-primary placeholder:text-sand-muted/70 focus:border-gold focus:outline-none"
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label htmlFor="skill-markdown" className="text-xs font-medium text-sand-secondary">
                        SKILL.md Content (YAML Frontmatter + Markdown)
                      </label>
                      <div className="flex rounded-md border border-border-subtle bg-[#12120f] p-0.5">
                        {(['edit', 'split', 'preview'] as const).map((mode) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => setEditorMode(mode)}
                            className={`rounded px-2.5 py-1 text-[11px] font-medium capitalize transition-colors ${
                              editorMode === mode
                                ? 'bg-gold-soft text-gold'
                                : 'text-sand-muted hover:text-sand-primary'
                            }`}
                          >
                            {mode}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div
                      className={`grid gap-4 ${
                        editorMode === 'split' ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'
                      }`}
                    >
                      {editorMode !== 'preview' && (
                        <textarea
                          id="skill-markdown"
                          value={formMarkdown}
                          onChange={(e) => setFormMarkdown(e.target.value)}
                          spellCheck={false}
                          className="studio-scroll h-[380px] w-full resize-none rounded-md border border-border-subtle bg-[#0d0d0b] p-3 font-mono text-xs leading-relaxed text-sand-primary focus:border-gold focus:outline-none"
                        />
                      )}
                      {editorMode !== 'edit' && (
                        <div className="studio-scroll markdown-preview h-[380px] overflow-y-auto rounded-md border border-border-subtle bg-[#12120f] p-4">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {extractMarkdownBody(formMarkdown) || '*No Markdown body yet.*'}
                          </ReactMarkdown>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Frontmatter Validation Banner */}
              <div
                className={`flex items-start gap-2.5 rounded-md border px-3.5 py-2.5 text-xs ${
                  frontmatterCheck.valid
                    ? 'border-teal/40 bg-teal-soft text-teal-text'
                    : 'border-danger/40 bg-danger-soft text-sand-primary'
                }`}
                role="status"
              >
                {frontmatterCheck.valid ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
                )}
                <div>
                  {frontmatterCheck.valid ? (
                    <span>Valid Agent Skills SKILL.md frontmatter structure.</span>
                  ) : (
                    <ul className="space-y-0.5">
                      {frontmatterCheck.errors.map((err, idx) => (
                        <li key={idx}>{err}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              {formErrors.length > 0 && (
                <div className="rounded-md border border-danger/50 bg-danger-soft px-3.5 py-2.5 text-xs text-sand-primary">
                  <ul className="list-disc pl-4 space-y-0.5">
                    {formErrors.map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Save Bar */}
              <div className="flex flex-col gap-3 border-t border-border-subtle pt-4 sm:flex-row sm:items-center sm:justify-between">
                <input
                  type="text"
                  value={changeNote}
                  onChange={(e) => setChangeNote(e.target.value)}
                  placeholder="Optional version note for history"
                  aria-label="Version change note"
                  className="flex-1 rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary placeholder:text-sand-muted focus:border-gold focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => void handleSave()}
                  className="whitespace-nowrap shrink-0 rounded-md bg-gold px-5 py-2 text-xs font-semibold text-[#14130f] transition-colors hover:bg-gold-hover"
                >
                  {isCreating ? 'Save New Skill' : 'Save Skill Update'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.name ?? ''}"?`}
        description="This permanently removes the skill, its version history, linked dependencies, and saved test runs from your browser IndexedDB database."
        confirmLabel="Delete Skill"
        destructive
        onConfirm={() => void handleDeleteConfirm()}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Import Overwrite Protection */}
      <ConfirmDialog
        open={Boolean(pendingImport)}
        title="Existing Skill ID Detected"
        description={`A skill with ID "${pendingImport?.existing?.id ?? ''}" (v${pendingImport?.existing?.version ?? ''}) already exists. Replacing it will archive the existing version into Version History before saving the imported SKILL.md.`}
        confirmLabel="Archive & Replace"
        onConfirm={() => {
          if (pendingImport) {
            void commitSkillImport(pendingImport.record, pendingImport.existing);
          }
        }}
        onCancel={() => setPendingImport(null)}
      />

      {/* Version Diff Viewer (Supports both Snapshot-vs-Draft and Snapshot-vs-Snapshot) */}
      <VersionDiffModal
        open={Boolean(diffModal)}
        title={diffModal?.title ?? 'Diff'}
        previousLabel={diffModal?.previousLabel ?? ''}
        currentLabel={diffModal?.currentLabel ?? ''}
        previousText={diffModal?.previousText ?? ''}
        currentText={diffModal?.currentText ?? ''}
        onClose={() => setDiffModal(null)}
      />
    </div>
  );
}
