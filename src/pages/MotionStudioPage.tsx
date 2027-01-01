import { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Check,
  Clapperboard,
  Clock3,
  Copy,
  Download,
  Edit3,
  FileText,
  Film,
  Layers,
  PackageCheck,
  Radio,
  RotateCcw,
  Server,
  ShieldAlert,
  ShieldCheck,
  UserRound,
  X,
} from 'lucide-react';
import {
  ALLOWLISTED_RENDER_OPERATIONS,
  type AllowlistedRenderOperation,
  type ApprovalState,
  type MusicPolicy,
  type OutputFormat,
  type ProductionMode,
  type RenderJob,
  type Shot,
} from '../types/motionStudio';
import {
  buildParallaxLayerPlan,
  generateBlenderSceneSpec,
  type BlenderEngineTarget,
  type CrowdDensityTier,
  type ParallaxCameraMotion,
} from '../../mcp-server/src/utils/animationSpecs';
import {
  createPodcastEpisodePlan,
  generatePodcastVisualLayout,
  type WaveformStyle,
} from '../../mcp-server/src/utils/podcastProduction';
import {
  generateProductionBlueprint,
  type ProductionBlueprintResult,
  type StoryboardPanel,
} from '../../mcp-server/src/utils/productionIntelligence';
import {
  RENDER_HONEST_NOTICE,
  createOrReuseRenderJob,
  listDefaultRenderAdapters,
  resolveAdapterForOperation,
} from '../../mcp-server/src/utils/renderOrchestration';
import {
  POST_PRODUCTION_HONEST_NOTICE,
  assemblePostProductionPackage,
  type LoudnessTargetLufs,
  type UpstreamAssetRef,
} from '../../mcp-server/src/utils/postProduction';
import {
  QC_GATE_HONEST_NOTICE,
  runProductionQcGate,
  type QcGateStage,
} from '../../mcp-server/src/utils/qualityControl';
import {
  AGE_STAGES,
  AGE_STAGE_MATRIX,
  BUILD_TYPES,
  CHARACTER_HONEST_NOTICE,
  CHARACTER_STYLE_PRESETS,
  DEFAULT_POLISH_PASSES_BY_TIER,
  POLISH_PASS_DEFINITIONS,
  POLISH_PASS_IDS,
  POLISH_TIERS,
  ROLE_ARCHETYPES,
  buildAdaptiveCharacterSpec,
  extractCharacterCandidatesFromScript,
  formatCharacterSkillMarkdown,
  formatCharacterSpecMarkdown,
  type AdaptiveCharacterSpecResult,
  type AgeStage,
  type BuildType,
  type CharacterStylePreset,
  type ExtractedCharacterCandidate,
  type PolishPassId,
  type PolishTier,
  type RoleArchetype,
} from '../../mcp-server/src/utils/characterBuilder';
import { triggerFileDownload } from '../services/skillMarkdown';

const STORAGE_KEY = 'hiws-motion-studio-phase2-draft-v1';
const RENDER_JOBS_STORAGE_KEY = 'hiws-motion-studio-render-jobs-v1';
const CHARACTERS_STORAGE_KEY = 'hiws-motion-studio-characters-v1';

const SAMPLE_SCRIPT = `At dawn in 10th-century Cordoba, scholars gather inside a quiet limestone courtyard as sunlight spills across carved horseshoe arches. Water trickles through a shallow marble basin while a scribe prepares reed pens and iron-gall ink.

Inside the manuscript room, a host and historian discuss how translation workshops and paper mills preserved classical astronomy and medicine across Al-Andalus. Close-ups linger on brass astrolabes, stitched leather bindings, and handwritten margins.

As dusk settles over the Guadalquivir bridge, lanterns glow warmly along stone balustrades. The narration closes with a calm reflection on evidence, humility, and the enduring discipline of historical preservation.`;

interface PersistedDraft {
  title: string;
  script: string;
  period: string;
  region: string;
  targetAudience: string;
  productionMode: ProductionMode;
  outputFormat: OutputFormat;
  musicPolicy: MusicPolicy;
  blueprint: ProductionBlueprintResult;
}

const MODE_OPTIONS: Array<{ value: ProductionMode; label: string; hint: string }> = [
  { value: 'podcast', label: 'Podcast', hint: 'Host/guest studio framing + cutaways' },
  { value: '2.5d', label: '2.5D', hint: 'Depth-layered parallax plates' },
  { value: '3d', label: '3D', hint: 'Full Cycles/Eevee scene specs' },
  { value: 'hybrid', label: 'Hybrid', hint: 'Combined documentary pipeline' },
];

const FORMAT_OPTIONS: Array<{ value: OutputFormat; label: string }> = [
  { value: '16:9', label: '16:9 Landscape' },
  { value: '9:16', label: '9:16 Vertical' },
  { value: '1:1', label: '1:1 Square' },
];

const APPROVAL_LABELS: Record<ApprovalState, string> = {
  draft: 'Draft',
  needs_review: 'Needs review',
  approved: 'Approved',
  rejected: 'Rejected',
};

const APPROVAL_STYLES: Record<ApprovalState, string> = {
  draft: 'text-sand-muted',
  needs_review: 'text-gold',
  approved: 'text-teal-text',
  rejected: 'text-danger',
};

type WorkspaceTab = 'analysis' | 'storyboard' | 'characters' | 'podcast' | 'animation' | 'render' | 'delivery' | 'qc' | 'bibles' | 'timeline';

interface SavedCharacterRecord {
  savedAt: string;
  spec: AdaptiveCharacterSpecResult;
  skinTone: string;
  eyeColor: string;
  traits: string;
  costumeNote: string;
}

interface MotionStudioPageProps {
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

function loadSavedDraft(): PersistedDraft | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedDraft;
    if (!parsed || typeof parsed.script !== 'string' || !parsed.blueprint?.project) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function MotionStudioPage({ notify }: MotionStudioPageProps) {
  const initialDraft = useMemo(() => loadSavedDraft(), []);

  const [title, setTitle] = useState(initialDraft?.title ?? 'Cordoba Courtyard & Translation Workshop');
  const [script, setScript] = useState(initialDraft?.script ?? '');
  const [period, setPeriod] = useState(initialDraft?.period ?? '10th-century Al-Andalus');
  const [region, setRegion] = useState(initialDraft?.region ?? 'Cordoba, Al-Andalus');
  const [targetAudience, setTargetAudience] = useState(initialDraft?.targetAudience ?? 'Curious general documentary audience');
  const [productionMode, setProductionMode] = useState<ProductionMode>(initialDraft?.productionMode ?? 'hybrid');
  const [outputFormat, setOutputFormat] = useState<OutputFormat>(initialDraft?.outputFormat ?? '16:9');
  const [musicPolicy, setMusicPolicy] = useState<MusicPolicy>(initialDraft?.musicPolicy ?? 'minimal_acoustic');
  const [blueprint, setBlueprint] = useState<ProductionBlueprintResult | null>(initialDraft?.blueprint ?? null);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('analysis');
  const [hostName, setHostName] = useState('Host');
  const [guestName, setGuestName] = useState('Historical Guest');
  const [podcastSpeakerCount, setPodcastSpeakerCount] = useState<1 | 2>(2);
  const [waveformStyle, setWaveformStyle] = useState<WaveformStyle>('minimal_bars');
  const [animSubTab, setAnimSubTab] = useState<'2.5d' | '3d'>('2.5d');
  const [parallaxMotion, setParallaxMotion] = useState<ParallaxCameraMotion>('push_in');
  const [blenderEngine, setBlenderEngine] = useState<BlenderEngineTarget>('CYCLES');
  const [crowdDensity, setCrowdDensity] = useState<CrowdDensityTier>('sparse');
  const [renderJobs, setRenderJobs] = useState<RenderJob[]>(() => {
    try {
      const raw = window.localStorage.getItem(RENDER_JOBS_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as RenderJob[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [renderOp, setRenderOp] = useState<AllowlistedRenderOperation>('blender_render_cycles_mp4');
  const [renderIdempotencyKey, setRenderIdempotencyKey] = useState('');
  const [renderWebhookUrl, setRenderWebhookUrl] = useState('');
  const [paidAdapterApproved, setPaidAdapterApproved] = useState(false);
  const [deliveryFormats, setDeliveryFormats] = useState<OutputFormat[]>(['16:9', '9:16']);
  const [deliveryLufs, setDeliveryLufs] = useState<LoudnessTargetLufs>(-16);
  const [burnSubtitles, setBurnSubtitles] = useState(false);
  const [extractWaveform, setExtractWaveform] = useState(true);
  const [generateThumbnail, setGenerateThumbnail] = useState(true);
  const [gateCheckError, setGateCheckError] = useState<string | null>(null);
  const [qcStage, setQcStage] = useState<QcGateStage>('VALIDATING');
  const [qcIncludeAudioMetrics, setQcIncludeAudioMetrics] = useState(false);
  const [qcMeasuredLufs, setQcMeasuredLufs] = useState('-16.0');
  const [qcMeasuredPeak, setQcMeasuredPeak] = useState('-1.4');
  const [filterApproval, setFilterApproval] = useState<'all' | ApprovalState>('all');
  const [editingPanelId, setEditingPanelId] = useState<string | null>(null);
  const [editBuffer, setEditBuffer] = useState<{
    duration: string;
    narrative_purpose: string;
    visual_description: string;
    camera_angle: string;
    camera_movement: string;
    generation_prompt: string;
    reviewer_note: string;
  } | null>(null);
  const [charName, setCharName] = useState('Tariq ibn Ziyad (Scribe)');
  const [charAgeStage, setCharAgeStage] = useState<AgeStage>('adult');
  const [charBuild, setCharBuild] = useState<BuildType>('average');
  const [charRole, setCharRole] = useState<RoleArchetype>('scholar');
  const [charStyle, setCharStyle] = useState<CharacterStylePreset>('photorealistic_documentary');
  const [charPolishTier, setCharPolishTier] = useState<PolishTier>('refined');
  const [charPolishPasses, setCharPolishPasses] = useState<PolishPassId[]>(
    () => [...DEFAULT_POLISH_PASSES_BY_TIER.refined]
  );
  const [charSkinTone, setCharSkinTone] = useState('warm olive-bronze natural undertone');
  const [charEyeColor, setCharEyeColor] = useState('deep dark brown expressive eyes');
  const [charTraits, setCharTraits] = useState('subtle weathered crow-feet, calm gaze');
  const [charCostumeNote, setCharCostumeNote] = useState('');
  const [charAnchorId, setCharAnchorId] = useState('');
  const [charOutputTab, setCharOutputTab] = useState<'ai' | '2.5d' | 'threejs' | 'blender'>('ai');
  const [extractedCandidates, setExtractedCandidates] = useState<ExtractedCharacterCandidate[]>([]);
  const [savedCharacters, setSavedCharacters] = useState<SavedCharacterRecord[]>(() => {
    try {
      const raw = window.localStorage.getItem(CHARACTERS_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as SavedCharacterRecord[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (!blueprint) return;
    try {
      const draft: PersistedDraft = {
        title,
        script,
        period,
        region,
        targetAudience,
        productionMode,
        outputFormat,
        musicPolicy,
        blueprint,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [blueprint, title, script, period, region, targetAudience, productionMode, outputFormat, musicPolicy]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CHARACTERS_STORAGE_KEY, JSON.stringify(savedCharacters.slice(0, 30)));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [savedCharacters]);

  const charSpec = useMemo(
    () =>
      buildAdaptiveCharacterSpec({
        name: charName,
        script: script.trim() || undefined,
        age_stage: charAgeStage,
        build_type: charBuild,
        role_archetype: charRole,
        style_preset: charStyle,
        polish_tier: charPolishTier,
        enabled_polish_passes: charPolishPasses,
        historical_period: period.trim() || '10th-century Al-Andalus',
        region: region.trim() || 'Cordoba, Al-Andalus',
        skin_tone: charSkinTone,
        eye_color: charEyeColor,
        distinctive_traits: charTraits,
        custom_costume_note: charCostumeNote,
        output_format: outputFormat,
        existing_anchor_id: charAnchorId.trim() || undefined,
      }),
    [
      charName,
      script,
      charAgeStage,
      charBuild,
      charRole,
      charStyle,
      charPolishTier,
      charPolishPasses,
      period,
      region,
      charSkinTone,
      charEyeColor,
      charTraits,
      charCostumeNote,
      outputFormat,
      charAnchorId,
    ]
  );

  const handleSelectPolishTier = (tier: PolishTier) => {
    setCharPolishTier(tier);
    setCharPolishPasses([...DEFAULT_POLISH_PASSES_BY_TIER[tier]]);
  };

  const handleTogglePolishPass = (passId: PolishPassId) => {
    setCharPolishPasses((prev) =>
      prev.includes(passId) ? prev.filter((id) => id !== passId) : [...prev, passId]
    );
  };

  const handleAutoExtractCharacters = () => {
    const sourceText = script.trim() || SAMPLE_SCRIPT;
    const found = extractCharacterCandidatesFromScript(sourceText);
    setExtractedCandidates(found);
    if (found.length === 0) {
      notify('info', 'No specific age or role keywords detected in the script.');
      return;
    }
    const first = found[0];
    setCharName(first.suggested_name);
    setCharAgeStage(first.inferred_age_stage);
    setCharRole(first.inferred_role);
    notify('success', `Extracted ${found.length} character candidate(s) from script.`);
  };

  const handleSaveCharacter = () => {
    if (!charSpec.ok) {
      notify('error', charSpec.error_message ?? 'Cannot save a safeguard-blocked character.');
      return;
    }
    const record: SavedCharacterRecord = {
      savedAt: new Date().toISOString(),
      spec: charSpec,
      skinTone: charSkinTone,
      eyeColor: charEyeColor,
      traits: charTraits,
      costumeNote: charCostumeNote,
    };
    setSavedCharacters((prev) => {
      const rest = prev.filter((r) => r.spec.character_id !== charSpec.character_id);
      return [record, ...rest].slice(0, 30);
    });
    notify('success', `Saved "${charSpec.name}" (${charSpec.age_profile.label_en}) locally.`);
  };

  const handleLoadCharacter = (record: SavedCharacterRecord) => {
    setCharName(record.spec.name);
    setCharAgeStage(record.spec.age_profile.stage);
    setCharBuild(record.spec.build_type);
    setCharRole(record.spec.role_archetype);
    setCharStyle(record.spec.style_preset);
    setCharPolishTier(record.spec.polish_tier);
    setCharPolishPasses(record.spec.enabled_polish_passes.map((p) => p.id));
    setCharSkinTone(record.skinTone);
    setCharEyeColor(record.eyeColor);
    setCharTraits(record.traits);
    setCharCostumeNote(record.costumeNote);
    setCharAnchorId(record.spec.master_anchor_id);
    notify('info', `Loaded "${record.spec.name}" (${record.spec.master_anchor_id}).`);
  };

  const handleCopyCharacterPrompt = async () => {
    if (!charSpec.ok || !charSpec.ai_pack.master_anchor_prompt) return;
    try {
      await navigator.clipboard.writeText(charSpec.ai_pack.master_anchor_prompt);
      notify('success', 'Copied Master Anchor prompt to clipboard.');
    } catch {
      notify('info', 'Clipboard access unavailable — select and copy prompt manually.');
    }
  };

  const handleExportCharacter = (mode: 'json' | 'markdown' | 'skill-md') => {
    if (!charSpec.ok) {
      notify('error', 'Cannot export a safeguard-blocked character.');
      return;
    }
    const slug = (charSpec.name || 'character')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 32) || 'character';
    if (mode === 'json') {
      triggerFileDownload(JSON.stringify(charSpec, null, 2), `${slug}-${charSpec.age_profile.stage}.json`, 'application/json');
    } else if (mode === 'markdown') {
      triggerFileDownload(formatCharacterSpecMarkdown(charSpec), `${slug}-character-bible.md`, 'text/markdown');
    } else {
      triggerFileDownload(
        formatCharacterSkillMarkdown(charSpec),
        `adaptive-character-${charSpec.age_profile.stage.replace(/_/g, '-')}.SKILL.md`,
        'text/markdown'
      );
    }
    notify('success', `Exported ${mode.toUpperCase()} for ${charSpec.name}.`);
  };

  const approvalCounts = useMemo(() => {
    const counts: Record<ApprovalState, number> = {
      draft: 0,
      needs_review: 0,
      approved: 0,
      rejected: 0,
    };
    if (!blueprint) return counts;
    for (const panel of blueprint.storyboard.panels) {
      counts[panel.approval_state] += 1;
    }
    return counts;
  }, [blueprint]);

  const filteredPanels = useMemo(() => {
    if (!blueprint) return [];
    if (filterApproval === 'all') return blueprint.storyboard.panels;
    return blueprint.storyboard.panels.filter((p) => p.approval_state === filterApproval);
  }, [blueprint, filterApproval]);

  const podcastPlan = useMemo(() => {
    if (!blueprint || blueprint.blocked) return null;
    const effectiveScript = script.trim() || SAMPLE_SCRIPT;
    const guests = podcastSpeakerCount === 1 ? [] : [guestName.trim() || 'Historical Guest'];
    return createPodcastEpisodePlan({
      title: title.trim() || blueprint.project.title,
      script: effectiveScript,
      hostName: hostName.trim() || 'Host',
      guestNames: guests,
      historicalPeriod: period.trim() || undefined,
      outputFormat,
      musicPolicy,
    });
  }, [blueprint, script, title, period, outputFormat, musicPolicy, hostName, guestName, podcastSpeakerCount]);

  const podcastLayout = useMemo(() => {
    if (!blueprint || blueprint.blocked) return null;
    return generatePodcastVisualLayout({
      outputFormat,
      speakerCount: podcastSpeakerCount,
      enableWaveform: true,
      waveformStyle,
      enableLowerThirds: true,
      languageHint: script.trim().slice(0, 300) || undefined,
    });
  }, [blueprint, outputFormat, podcastSpeakerCount, waveformStyle, script]);

  const handleCopyYoutubeChapters = async () => {
    if (!podcastPlan?.youtube_chapters_text) return;
    try {
      await navigator.clipboard.writeText(podcastPlan.youtube_chapters_text);
      notify('success', 'Copied YouTube chapter timestamps to clipboard.');
    } catch {
      notify('info', 'Clipboard access unavailable — select and copy timestamps manually.');
    }
  };

  const parallaxPlan = useMemo(() => {
    if (!blueprint || blueprint.blocked) return null;
    return buildParallaxLayerPlan({
      sceneTitle: title.trim() || blueprint.project.title,
      script: script.trim() || SAMPLE_SCRIPT,
      historicalPeriod: period.trim() || undefined,
      outputFormat,
      cameraMotion: parallaxMotion,
    });
  }, [blueprint, title, script, period, outputFormat, parallaxMotion]);

  const blenderSpec = useMemo(() => {
    if (!blueprint || blueprint.blocked) return null;
    return generateBlenderSceneSpec({
      sceneTitle: title.trim() || blueprint.project.title,
      script: script.trim() || SAMPLE_SCRIPT,
      historicalPeriod: period.trim() || undefined,
      outputFormat,
      engine: blenderEngine,
      crowdDensity,
    });
  }, [blueprint, title, script, period, outputFormat, blenderEngine, crowdDensity]);

  const handleExportAnimationSpec = () => {
    const payload = animSubTab === '2.5d' ? parallaxPlan : blenderSpec;
    if (!payload) return;
    const slug = (title || 'hiws-scene')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 36);
    triggerFileDownload(
      JSON.stringify(payload, null, 2),
      `${slug || 'hiws-scene'}-${animSubTab === '2.5d' ? 'parallax-25d' : 'blender-3d'}-spec.json`,
      'application/json'
    );
    notify('success', `Exported ${animSubTab === '2.5d' ? '2.5D Parallax' : '3D Blender'} specification JSON.`);
  };

  useEffect(() => {
    try {
      window.localStorage.setItem(RENDER_JOBS_STORAGE_KEY, JSON.stringify(renderJobs.slice(0, 50)));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [renderJobs]);

  const renderAdapters = useMemo(() => listDefaultRenderAdapters(), []);
  const selectedAdapter = useMemo(() => resolveAdapterForOperation(renderOp), [renderOp]);

  const handleQueueRenderJob = () => {
    if (!blueprint || blueprint.blocked) {
      notify('error', 'Generate a safe, unblocked production blueprint before queuing a render job.');
      return;
    }
    const res = createOrReuseRenderJob({
      project_id: blueprint.project.project_id,
      scene_id: blueprint.scenes[0]?.scene_id,
      operation: renderOp,
      output_format: outputFormat,
      idempotency_key: renderIdempotencyKey.trim() || undefined,
      webhook_callback_url: renderWebhookUrl.trim() || undefined,
      user_approved_paid_adapter: paidAdapterApproved,
      payload: {
        scene_title: title.trim() || blueprint.project.title,
        output_format: outputFormat,
        samples: renderOp.startsWith('blender_') ? 128 : undefined,
      },
    });
    if (!res.ok || !res.job) {
      notify('error', res.error_message ?? 'Unable to queue render job.');
      return;
    }
    setRenderJobs((prev) => {
      if (prev.some((j) => j.job_id === res.job!.job_id)) return prev;
      return [res.job!, ...prev];
    });
    setRenderIdempotencyKey('');
    notify(
      res.deduplicated ? 'info' : 'success',
      res.deduplicated
        ? `Reused existing idempotent job ${res.job.job_id}.`
        : `Queued ${res.job.job_id} (${res.job.operation}) — awaiting external Render Agent.`
    );
  };

  const handleCancelLocalRenderJob = (jobId: string) => {
    setRenderJobs((prev) =>
      prev.map((j) =>
        j.job_id === jobId && j.status !== 'COMPLETED' && j.status !== 'CANCELLED'
          ? {
              ...j,
              status: 'CANCELLED',
              updated_at: new Date().toISOString(),
              progress: { ...j.progress, stage_label: 'Cancelled by user', updated_at: new Date().toISOString() },
            }
          : j
      )
    );
    notify('info', `Cancelled ${jobId}.`);
  };

  const deliveryUpstreamAssets = useMemo<UpstreamAssetRef[]>(() => {
    if (!blueprint || blueprint.blocked) return [];
    const clips: UpstreamAssetRef[] = blueprint.shots.map((shot) => ({
      asset_id: shot.shot_id,
      kind: 'video_clip',
      execution_state: shot.execution_state ?? 'prompt_only',
      duration_sec: shot.duration,
    }));
    clips.push({
      asset_id: `${blueprint.project.project_id}-AUDIO-MASTER`,
      kind: 'mixed_audio_master',
      execution_state: 'spec_only',
      duration_sec: blueprint.timeline.total_duration_sec,
    });
    if (burnSubtitles) {
      clips.push({
        asset_id: `${blueprint.project.project_id}-SUB-TRACK`,
        kind: 'subtitle_track',
        execution_state: 'spec_only',
      });
    }
    return clips;
  }, [blueprint, burnSubtitles]);

  const postPackage = useMemo(() => {
    if (!blueprint || blueprint.blocked) return null;
    const isRtl = /[\u0600-\u06FF\u0590-\u05FF]/.test(script);
    return assemblePostProductionPackage({
      project_id: blueprint.project.project_id,
      title: title.trim() || blueprint.project.title,
      upstream_assets: deliveryUpstreamAssets,
      delivery_formats: deliveryFormats,
      target_lufs: deliveryLufs,
      fps: blueprint.project.fps,
      burn_subtitles: burnSubtitles,
      extract_waveform: extractWaveform,
      generate_thumbnail: generateThumbnail,
      rtl_subtitles: isRtl,
      preview_spec_only: true,
    });
  }, [
    blueprint,
    title,
    script,
    deliveryUpstreamAssets,
    deliveryFormats,
    deliveryLufs,
    burnSubtitles,
    extractWaveform,
    generateThumbnail,
  ]);

  useEffect(() => {
    setGateCheckError(null);
  }, [blueprint?.project.project_id, burnSubtitles]);

  const handleToggleDeliveryFormat = (fmt: OutputFormat) => {
    setDeliveryFormats((prev) => {
      if (prev.includes(fmt)) {
        if (prev.length === 1) return prev;
        return prev.filter((item) => item !== fmt);
      }
      return [...prev, fmt];
    });
  };

  const handleTestUpstreamGate = () => {
    if (!blueprint || blueprint.blocked) {
      notify('error', 'Generate a production blueprint before testing the upstream gate.');
      return;
    }
    const check = assemblePostProductionPackage({
      project_id: blueprint.project.project_id,
      title: title.trim() || blueprint.project.title,
      upstream_assets: deliveryUpstreamAssets,
      delivery_formats: deliveryFormats,
      target_lufs: deliveryLufs,
      fps: blueprint.project.fps,
      burn_subtitles: burnSubtitles,
      extract_waveform: extractWaveform,
      generate_thumbnail: generateThumbnail,
      preview_spec_only: false,
    });
    if (!check.ok) {
      const msg = `${check.error_code}: ${check.error_message}`;
      setGateCheckError(msg);
      notify('error', `Upstream gate rejected assembly (${check.error_code}).`);
      return;
    }
    setGateCheckError(null);
    notify('success', 'All upstream assets passed rendered-bytes & SHA-256 verification.');
  };

  const handleExportAssemblyManifest = () => {
    if (!postPackage) return;
    const slug = (title || 'hiws-assembly')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 36);
    triggerFileDownload(
      JSON.stringify(postPackage, null, 2),
      `${slug || 'hiws-assembly'}-post-production-manifest.json`,
      'application/json'
    );
    notify('success', 'Exported Phase 06 Post-Production Assembly Manifest JSON.');
  };

  const qcReport = useMemo(() => {
    if (!blueprint || blueprint.blocked) return null;
    const parsedLufs = Number(qcMeasuredLufs);
    const parsedPeak = Number(qcMeasuredPeak);
    return runProductionQcGate({
      project_id: blueprint.project.project_id,
      title: title.trim() || blueprint.project.title,
      stage: qcStage,
      period: period.trim() || undefined,
      script: script.trim() || undefined,
      artistic_reconstruction_labeled: true,
      dramatized_dialogue_labeled: true,
      known_character_ids: blueprint.characters.map((c) => c.character_id),
      known_environment_ids: blueprint.environments.map((e) => e.environment_id),
      shots: blueprint.shots.map((s) => ({
        shot_id: s.shot_id,
        scene_id: s.scene_id,
        duration_sec: s.duration,
        character_ids: s.character_ids,
        environment_id: s.environment_id,
        visual_description: s.visual_description,
        generation_prompt: s.generation_prompt,
      })),
      assets: deliveryUpstreamAssets
        .filter((a) => a.kind !== 'subtitle_track')
        .map((a) => ({
          asset_id: a.asset_id,
          kind: a.kind,
          execution_state: a.execution_state,
        })),
      audio_metrics: qcIncludeAudioMetrics
        ? {
            target_lufs: deliveryLufs,
            integrated_lufs: Number.isFinite(parsedLufs) ? parsedLufs : deliveryLufs,
            true_peak_dbtp: Number.isFinite(parsedPeak) ? parsedPeak : -1.4,
          }
        : { target_lufs: deliveryLufs },
      expected_duration_sec: blueprint.timeline.total_duration_sec,
    });
  }, [
    blueprint,
    title,
    period,
    script,
    qcStage,
    deliveryUpstreamAssets,
    deliveryLufs,
    qcIncludeAudioMetrics,
    qcMeasuredLufs,
    qcMeasuredPeak,
  ]);

  const handleExportQcReport = () => {
    if (!qcReport) return;
    const slug = (title || 'hiws-qc')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 36);
    triggerFileDownload(
      JSON.stringify(qcReport, null, 2),
      `${slug || 'hiws-qc'}-${qcReport.stage.toLowerCase()}-report.json`,
      'application/json'
    );
    notify('success', `Exported Phase 07 QC Gate report (${qcReport.overall_status}).`);
  };

  const handleGenerate = () => {
    const trimmed = script.trim();
    if (trimmed.length < 10) {
      notify('error', 'Enter a script of at least 10 characters before analyzing.');
      return;
    }

    const result = generateProductionBlueprint({
      title: title.trim() || undefined,
      script: trimmed,
      targetAudience: targetAudience.trim() || undefined,
      productionMode,
      outputFormat,
      period: period.trim() || undefined,
      region: region.trim() || undefined,
      musicPolicy,
    });

    if (result.blocked) {
      setBlueprint(result);
      setActiveTab('analysis');
      notify('error', result.block_reason ?? 'Blocked by HIWS Islamic Visual Safeguard.');
      return;
    }

    setBlueprint(result);
    setEditingPanelId(null);
    setEditBuffer(null);
    if (result.project.production_mode === 'podcast') {
      setActiveTab('podcast');
    } else if (result.project.production_mode === '2.5d') {
      setAnimSubTab('2.5d');
      setActiveTab('animation');
    } else if (result.project.production_mode === '3d') {
      setAnimSubTab('3d');
      setActiveTab('animation');
    } else {
      setActiveTab('storyboard');
    }
    notify(
      'success',
      `Generated ${result.scenes.length} scene(s) and ${result.shots.length} adaptive shot(s) in ${result.project.production_mode.toUpperCase()} (${result.project.output_format}) mode.`
    );
  };

  const handleUpdatePanelApproval = (panelId: string, state: ApprovalState) => {
    setBlueprint((prev) => {
      if (!prev) return prev;
      const nextPanels = prev.storyboard.panels.map((p) =>
        p.panel_id === panelId
          ? {
              ...p,
              approval_state: state,
              shot: { ...p.shot, approval_state: state },
            }
          : p
      );
      const summary: Record<ApprovalState, number> = {
        draft: 0,
        needs_review: 0,
        approved: 0,
        rejected: 0,
      };
      nextPanels.forEach((p) => {
        summary[p.approval_state] += 1;
      });
      return {
        ...prev,
        storyboard: {
          ...prev.storyboard,
          panels: nextPanels,
          approval_summary: summary,
        },
        shots: nextPanels.map((p) => p.shot),
      };
    });
  };

  const handleApproveAll = () => {
    setBlueprint((prev) => {
      if (!prev || prev.blocked) return prev;
      const nextPanels = prev.storyboard.panels.map((p) => ({
        ...p,
        approval_state: 'approved' as ApprovalState,
        shot: { ...p.shot, approval_state: 'approved' as ApprovalState },
      }));
      return {
        ...prev,
        project: { ...prev.project, approval_state: 'approved', updated_at: new Date().toISOString() },
        storyboard: {
          ...prev.storyboard,
          panels: nextPanels,
          approval_summary: {
            draft: 0,
            needs_review: 0,
            approved: nextPanels.length,
            rejected: 0,
          },
        },
        shots: nextPanels.map((p) => p.shot),
      };
    });
    notify('success', 'All storyboard panels marked approved.');
  };

  const startEditingPanel = (panel: StoryboardPanel) => {
    setEditingPanelId(panel.panel_id);
    setEditBuffer({
      duration: String(panel.shot.duration),
      narrative_purpose: panel.shot.narrative_purpose,
      visual_description: panel.shot.visual_description,
      camera_angle: panel.shot.camera_angle,
      camera_movement: panel.shot.camera_movement,
      generation_prompt: panel.shot.generation_prompt,
      reviewer_note: panel.reviewer_note,
    });
  };

  const savePanelEdit = (panelId: string) => {
    if (!editBuffer) return;
    const parsedDuration = Math.max(1, Math.min(600, Number(editBuffer.duration) || 4));
    setBlueprint((prev) => {
      if (!prev) return prev;
      const nextPanels = prev.storyboard.panels.map((p) => {
        if (p.panel_id !== panelId) return p;
        const updatedShot: Shot = {
          ...p.shot,
          duration: parsedDuration,
          narrative_purpose: editBuffer.narrative_purpose.trim(),
          visual_description: editBuffer.visual_description.trim(),
          camera_angle: editBuffer.camera_angle.trim(),
          camera_movement: editBuffer.camera_movement.trim(),
          generation_prompt: editBuffer.generation_prompt.trim(),
        };
        return {
          ...p,
          shot: updatedShot,
          reviewer_note: editBuffer.reviewer_note.trim(),
        };
      });
      const totalDuration = nextPanels.reduce((sum, p) => sum + p.shot.duration, 0);
      return {
        ...prev,
        project: { ...prev.project, estimated_duration_sec: totalDuration, updated_at: new Date().toISOString() },
        storyboard: {
          ...prev.storyboard,
          estimated_total_duration_sec: totalDuration,
          panels: nextPanels,
        },
        shots: nextPanels.map((p) => p.shot),
      };
    });
    setEditingPanelId(null);
    setEditBuffer(null);
    notify('success', `Saved edits to ${panelId}.`);
  };

  const handleExportJson = () => {
    if (!blueprint) return;
    const slug = (blueprint.project.title || 'hiws-blueprint')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40);
    triggerFileDownload(
      JSON.stringify(blueprint, null, 2),
      `${slug || 'hiws-blueprint'}-phase2.json`,
      'application/json'
    );
    notify('success', 'Exported Phase 02 Production Blueprint JSON.');
  };

  const handleResetDraft = () => {
    window.localStorage.removeItem(STORAGE_KEY);
    setBlueprint(null);
    setScript('');
    setEditingPanelId(null);
    setEditBuffer(null);
    setFilterApproval('all');
    notify('info', 'Cleared saved Motion Studio draft.');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-border-subtle pb-5">
        <div className="space-y-1.5 min-w-0">
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold tracking-tight text-sand-primary">
            Motion Studio
          </h1>
          <p className="text-sm text-sand-secondary max-w-2xl leading-relaxed">
            Unified script-to-delivery studio covering analysis, editable storyboard, podcast, 2.5D/3D specs, render queue, post-production manifests, and QC gates.
            {` `}
            <span className="text-sand-muted">
              Specs and manifests remain non-rendered until verified external Render Agent bytes exist.
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setScript(SAMPLE_SCRIPT);
              notify('info', 'Loaded sample Cordoba script.');
            }}
            className="whitespace-nowrap shrink-0 rounded-md border border-border-strong bg-surface px-3.5 py-2 text-xs font-medium text-sand-secondary transition-colors hover:bg-surface-hover hover:text-sand-primary"
          >
            Load Sample Script
          </button>
          {blueprint && (
            <>
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md border border-border-strong bg-surface px-3.5 py-2 text-xs font-medium text-sand-primary transition-colors hover:bg-surface-hover"
              >
                <Download className="h-3.5 w-3.5" />
                Export JSON
              </button>
              <button
                type="button"
                onClick={handleResetDraft}
                aria-label="Reset draft"
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md border border-border-subtle px-3 py-2 text-xs font-medium text-sand-muted transition-colors hover:bg-surface-hover hover:text-sand-primary"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            </>
          )}
        </div>
      </div>

      {/* Controls & Script Input */}
      <section className="rounded-lg border border-border-subtle bg-surface p-5 space-y-5">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-2">
            <span className="block text-xs font-medium text-sand-secondary">Production mode</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 rounded-md bg-canvas p-1 border border-border-subtle">
              {MODE_OPTIONS.map((opt) => {
                const active = productionMode === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    title={opt.hint}
                    onClick={() => setProductionMode(opt.value)}
                    className={`whitespace-nowrap rounded px-2.5 py-2 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-gold text-[#14130f]'
                        : 'text-sand-secondary hover:text-sand-primary hover:bg-surface-hover'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-4 space-y-2">
            <span className="block text-xs font-medium text-sand-secondary">Output format</span>
            <div className="grid grid-cols-3 gap-1 rounded-md bg-canvas p-1 border border-border-subtle">
              {FORMAT_OPTIONS.map((fmt) => {
                const active = outputFormat === fmt.value;
                return (
                  <button
                    key={fmt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setOutputFormat(fmt.value)}
                    className={`whitespace-nowrap rounded px-2 py-2 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-surface-raised text-sand-primary border border-border-strong'
                        : 'text-sand-secondary hover:text-sand-primary'
                    }`}
                  >
                    {fmt.value}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-3 space-y-2">
            <label htmlFor="ms-music-policy" className="block text-xs font-medium text-sand-secondary">
              Music policy
            </label>
            <select
              id="ms-music-policy"
              value={musicPolicy}
              onChange={(e) => setMusicPolicy(e.target.value as MusicPolicy)}
              className="w-full rounded-md border border-border-subtle bg-canvas px-3 py-2 text-xs text-sand-primary focus:border-gold"
            >
              <option value="minimal_acoustic">Minimal acoustic</option>
              <option value="vocal_only_nasheed">Vocal only (nasheed)</option>
              <option value="ambient_drone">Ambient drone</option>
              <option value="no_music">No music</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-1.5 lg:col-span-2">
            <label htmlFor="ms-title" className="block text-xs font-medium text-sand-secondary">
              Project title
            </label>
            <input
              id="ms-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-md border border-border-subtle bg-canvas px-3 py-2 text-xs text-sand-primary placeholder:text-sand-muted focus:border-gold"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="ms-period" className="block text-xs font-medium text-sand-secondary">
              Historical period
            </label>
            <input
              id="ms-period"
              type="text"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="w-full rounded-md border border-border-subtle bg-canvas px-3 py-2 text-xs text-sand-primary placeholder:text-sand-muted focus:border-gold"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="ms-region" className="block text-xs font-medium text-sand-secondary">
              Region
            </label>
            <input
              id="ms-region"
              type="text"
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              className="w-full rounded-md border border-border-subtle bg-canvas px-3 py-2 text-xs text-sand-primary placeholder:text-sand-muted focus:border-gold"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="ms-audience" className="block text-xs font-medium text-sand-secondary">
              Target audience
            </label>
            <input
              id="ms-audience"
              type="text"
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              className="w-full rounded-md border border-border-subtle bg-canvas px-3 py-2 text-xs text-sand-primary placeholder:text-sand-muted focus:border-gold"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label htmlFor="ms-script" className="block text-xs font-medium text-sand-secondary">
            Script or episode outline (English, Bengali, Arabic, or bilingual)
          </label>
          <textarea
            id="ms-script"
            rows={5}
            value={script}
            onChange={(e) => setScript(e.target.value)}
            placeholder="Paste your documentary or podcast script here. Separate scenes with blank lines for adaptive shot planning."
            className="w-full rounded-md border border-border-subtle bg-canvas px-3.5 py-2.5 text-sm leading-relaxed text-sand-primary placeholder:text-sand-muted focus:border-gold"
          />
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-sand-muted">
            Deterministic local planner · Zero paid API required · Automatic language matching
          </p>
          <button
            type="button"
            onClick={handleGenerate}
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-md bg-gold px-5 py-2.5 text-xs font-semibold text-[#14130f] transition-colors hover:bg-gold-hover"
          >
            <Clapperboard className="h-3.5 w-3.5" />
            Analyze & Generate Blueprint
          </button>
        </div>
      </section>

      {/* Output Area */}
      {!blueprint ? (
        <div className="rounded-lg border border-border-subtle bg-surface px-6 py-12 text-center space-y-2">
          <Film className="mx-auto h-6 w-6 text-sand-muted" />
          <p className="text-sm font-medium text-sand-primary">No production blueprint generated yet</p>
          <p className="text-xs text-sand-muted max-w-md mx-auto">
            Choose a production mode and format above, enter your script (or click Load Sample Script), and generate an editable storyboard.
          </p>
        </div>
      ) : blueprint.blocked ? (
        <div className="rounded-lg border border-danger/50 bg-danger-soft p-5 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-sand-primary">
            <ShieldAlert className="h-4 w-4 text-danger" />
            Blocked by HIWS Islamic Visual Safeguard
          </div>
          <p className="text-xs text-sand-secondary">{blueprint.block_reason}</p>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-md border border-border-subtle bg-surface px-4 py-3">
              <div className="text-xs text-sand-muted">Scenes / Shots</div>
              <div className="mt-1 text-lg font-semibold text-sand-primary tabular-nums">
                {blueprint.scenes.length} / {blueprint.shots.length}
              </div>
              <div className="text-[11px] text-sand-muted">Adaptive variable counts</div>
            </div>
            <div className="rounded-md border border-border-subtle bg-surface px-4 py-3">
              <div className="text-xs text-sand-muted">Runtime & Format</div>
              <div className="mt-1 text-lg font-semibold text-sand-primary tabular-nums">
                {blueprint.timeline.total_duration_sec}s · {blueprint.project.output_format}
              </div>
              <div className="text-[11px] text-sand-muted">
                {blueprint.project.resolution.width}×{blueprint.project.resolution.height} · {blueprint.project.fps} fps
              </div>
            </div>
            <div className="rounded-md border border-border-subtle bg-surface px-4 py-3">
              <div className="text-xs text-sand-muted">Complexity</div>
              <div className="mt-1 text-lg font-semibold text-sand-primary tabular-nums">
                {blueprint.analysis.estimated_production_complexity.tier} ({blueprint.analysis.estimated_production_complexity.score_1_to_10}/10)
              </div>
              <div className="text-[11px] text-sand-muted">
                {blueprint.project.production_mode.toUpperCase()} mode · {blueprint.analysis.language_policy.primaryLanguageName}
              </div>
            </div>
            <div className="rounded-md border border-border-subtle bg-surface px-4 py-3">
              <div className="text-xs text-sand-muted">Storyboard Approval</div>
              <div className="mt-1 text-lg font-semibold text-teal-text tabular-nums">
                {approvalCounts.approved} / {blueprint.storyboard.total_panels}
              </div>
              <div className="text-[11px] text-sand-muted tabular-nums">
                {renderJobs.length} queued job(s) · {qcReport ? `QC: ${qcReport.overall_status}` : 'Planning only'}
              </div>
            </div>
          </div>

          {/* Workspace Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-3">
            <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Blueprint views">
              {(
                [
                  { id: 'analysis', label: 'Script Analysis', icon: FileText },
                  { id: 'storyboard', label: 'Editable Storyboard', icon: Film },
                  { id: 'characters', label: 'Character Builder', icon: UserRound },
                  { id: 'podcast', label: 'Podcast Studio', icon: Radio },
                  { id: 'animation', label: '2.5D & 3D Specs', icon: Box },
                  { id: 'render', label: 'Render Queue', icon: Server },
                  { id: 'delivery', label: 'Delivery & Post', icon: PackageCheck },
                  { id: 'qc', label: 'QC Gate', icon: ShieldCheck },
                  { id: 'bibles', label: 'Bibles & Audio', icon: Layers },
                  { id: 'timeline', label: 'Timeline', icon: Clock3 },
                ] as Array<{ id: WorkspaceTab; label: string; icon: typeof FileText }>
              ).map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-3.5 py-2 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-gold-soft text-gold'
                        : 'text-sand-secondary hover:bg-surface-hover hover:text-sand-primary'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="text-[11px] text-sand-muted whitespace-nowrap">
              Planning blueprint only · Not rendered video
            </div>
          </div>

          {/* Tab 1: Script Analysis */}
          {activeTab === 'analysis' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-3">
                <h2 className="font-editorial text-xl font-semibold text-sand-primary">Core Brief</h2>
                <dl className="space-y-2.5 text-xs">
                  <div>
                    <dt className="text-sand-muted">Main topic</dt>
                    <dd className="mt-0.5 text-sand-primary leading-relaxed">{blueprint.analysis.main_topic}</dd>
                  </div>
                  <div>
                    <dt className="text-sand-muted">Narrative purpose</dt>
                    <dd className="mt-0.5 text-sand-secondary leading-relaxed">{blueprint.analysis.narrative_purpose}</dd>
                  </div>
                  <div>
                    <dt className="text-sand-muted">Target audience</dt>
                    <dd className="mt-0.5 text-sand-secondary">{blueprint.analysis.target_audience}</dd>
                  </div>
                  <div>
                    <dt className="text-sand-muted">Emotional progression</dt>
                    <dd className="mt-0.5 text-sand-secondary">
                      {blueprint.analysis.emotional_progression.join(' · ') || 'Reflective'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sand-muted">Language policy</dt>
                    <dd className="mt-0.5 text-sand-secondary">
                      {blueprint.analysis.language_policy.sourceCue}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-3">
                <h2 className="font-editorial text-xl font-semibold text-sand-primary">Visual, Audio & Story Structure</h2>
                <div className="space-y-3 text-xs">
                  <div>
                    <div className="text-sand-muted mb-1">Visual opportunities</div>
                    <ul className="space-y-1 text-sand-secondary list-disc pl-4">
                      {blueprint.analysis.visual_opportunities.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div className="text-sand-muted mb-1">Audio tracks required</div>
                    <p className="text-sand-secondary">
                      {blueprint.analysis.audio_requirements.tracks_needed.join(' · ')}
                      {` · ${blueprint.analysis.audio_requirements.estimated_narration_wpm} WPM`}
                    </p>
                  </div>
                  <div>
                    <div className="text-sand-muted mb-1">Story acts ({blueprint.analysis.story_structure.framework})</div>
                    <ul className="space-y-1 text-sand-secondary">
                      {blueprint.analysis.story_structure.acts.map((act) => (
                        <li key={act.act_id} className="flex items-center justify-between gap-2 border-b border-border-subtle pb-1">
                          <span className="truncate">{act.title}</span>
                          <span className="text-sand-muted tabular-nums shrink-0">{act.duration_sec}s</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-3 lg:col-span-2">
                <h2 className="font-editorial text-xl font-semibold text-sand-primary">
                  Historical Claims & Safeguard Checks ({blueprint.analysis.historical_claims.length})
                </h2>
                {blueprint.analysis.historical_claims.length === 0 ? (
                  <p className="text-xs text-sand-muted">No explicit date or source claims detected in this draft.</p>
                ) : (
                  <div className="divide-y divide-border-subtle">
                    {blueprint.analysis.historical_claims.map((claim) => (
                      <div key={claim.claimId} className="py-2.5 flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                        <div className="text-xs text-sand-primary leading-relaxed">{claim.statement}</div>
                        <div className="text-[11px] text-sand-muted whitespace-nowrap shrink-0">
                          {claim.classification} · {claim.confidence}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tab 2: Editable Storyboard */}
          {activeTab === 'storyboard' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  {(['all', 'draft', 'needs_review', 'approved', 'rejected'] as const).map((state) => {
                    const active = filterApproval === state;
                    const count = state === 'all' ? blueprint.storyboard.total_panels : approvalCounts[state];
                    return (
                      <button
                        key={state}
                        type="button"
                        onClick={() => setFilterApproval(state)}
                        className={`whitespace-nowrap rounded px-2.5 py-1.5 transition-colors tabular-nums ${
                          active
                            ? 'bg-surface-raised text-sand-primary border border-border-strong'
                            : 'text-sand-muted hover:text-sand-primary'
                        }`}
                      >
                        {state === 'all' ? 'All' : APPROVAL_LABELS[state]} ({count})
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={handleApproveAll}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md border border-teal/50 bg-teal-soft px-3 py-1.5 text-xs font-medium text-teal-text transition-colors hover:bg-teal/30"
                >
                  <Check className="h-3.5 w-3.5" />
                  Approve All Shots
                </button>
              </div>

              {filteredPanels.length === 0 ? (
                <div className="rounded-lg border border-border-subtle bg-surface p-8 text-center text-xs text-sand-muted">
                  No storyboard panels match this approval filter.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredPanels.map((panel) => {
                    const isEditing = editingPanelId === panel.panel_id && editBuffer !== null;
                    return (
                      <article
                        key={panel.panel_id}
                        className="rounded-lg border border-border-subtle bg-surface p-4 space-y-3"
                      >
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-border-subtle pb-2.5">
                          <div className="min-w-0 flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-code text-gold tabular-nums">{panel.shot.shot_id}</span>
                            <span className="text-sand-muted" aria-hidden="true">·</span>
                            <span className="text-sand-primary font-medium truncate">{panel.scene_title}</span>
                            <span className="text-sand-muted" aria-hidden="true">·</span>
                            <span className="text-sand-muted tabular-nums">{panel.shot.duration}s</span>
                            <span className="text-sand-muted" aria-hidden="true">·</span>
                            <span className={`font-medium ${APPROVAL_STYLES[panel.approval_state]}`}>
                              {APPROVAL_LABELS[panel.approval_state]}
                            </span>
                            <span className="text-sand-muted" aria-hidden="true">·</span>
                            <span
                              className={`font-code text-[11px] ${
                                panel.shot.execution_state === 'rendered' || panel.shot.execution_state === 'verified_master'
                                  ? 'text-teal-text'
                                  : 'text-sand-muted'
                              }`}
                            >
                              {panel.shot.execution_state ?? 'prompt_only'}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              aria-label={`Edit ${panel.shot.shot_id}`}
                              onClick={() => (isEditing ? setEditingPanelId(null) : startEditingPanel(panel))}
                              className="inline-flex items-center gap-1 rounded border border-border-subtle px-2.5 py-1 text-[11px] text-sand-secondary hover:bg-surface-hover hover:text-sand-primary"
                            >
                              {isEditing ? <X className="h-3 w-3" /> : <Edit3 className="h-3 w-3" />}
                              {isEditing ? 'Cancel' : 'Edit'}
                            </button>
                            <button
                              type="button"
                              aria-label={`Approve ${panel.shot.shot_id}`}
                              onClick={() => handleUpdatePanelApproval(panel.panel_id, 'approved')}
                              className={`rounded border px-2.5 py-1 text-[11px] transition-colors ${
                                panel.approval_state === 'approved'
                                  ? 'border-teal bg-teal-soft text-teal-text'
                                  : 'border-border-subtle text-sand-secondary hover:text-teal-text'
                              }`}
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              aria-label={`Flag ${panel.shot.shot_id} for review`}
                              onClick={() => handleUpdatePanelApproval(panel.panel_id, 'needs_review')}
                              className={`rounded border px-2.5 py-1 text-[11px] transition-colors ${
                                panel.approval_state === 'needs_review'
                                  ? 'border-gold bg-gold-soft text-gold'
                                  : 'border-border-subtle text-sand-secondary hover:text-gold'
                              }`}
                            >
                              Review
                            </button>
                          </div>
                        </div>

                        {isEditing && editBuffer ? (
                          <div className="space-y-3 text-xs">
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                              <label className="space-y-1">
                                <span className="text-sand-muted">Duration (sec)</span>
                                <input
                                  type="number"
                                  min={1}
                                  max={600}
                                  value={editBuffer.duration}
                                  onChange={(e) => setEditBuffer({ ...editBuffer, duration: e.target.value })}
                                  className="w-full rounded border border-border-subtle bg-canvas px-2.5 py-1.5 text-sand-primary tabular-nums"
                                />
                              </label>
                              <label className="space-y-1">
                                <span className="text-sand-muted">Camera angle</span>
                                <input
                                  type="text"
                                  value={editBuffer.camera_angle}
                                  onChange={(e) => setEditBuffer({ ...editBuffer, camera_angle: e.target.value })}
                                  className="w-full rounded border border-border-subtle bg-canvas px-2.5 py-1.5 text-sand-primary"
                                />
                              </label>
                              <label className="space-y-1">
                                <span className="text-sand-muted">Camera movement</span>
                                <input
                                  type="text"
                                  value={editBuffer.camera_movement}
                                  onChange={(e) => setEditBuffer({ ...editBuffer, camera_movement: e.target.value })}
                                  className="w-full rounded border border-border-subtle bg-canvas px-2.5 py-1.5 text-sand-primary"
                                />
                              </label>
                            </div>
                            <label className="block space-y-1">
                              <span className="text-sand-muted">Visual description</span>
                              <textarea
                                rows={2}
                                value={editBuffer.visual_description}
                                onChange={(e) => setEditBuffer({ ...editBuffer, visual_description: e.target.value })}
                                className="w-full rounded border border-border-subtle bg-canvas px-2.5 py-1.5 text-sand-primary"
                              />
                            </label>
                            <label className="block space-y-1">
                              <span className="text-sand-muted">Generation prompt (planning only)</span>
                              <textarea
                                rows={2}
                                value={editBuffer.generation_prompt}
                                onChange={(e) => setEditBuffer({ ...editBuffer, generation_prompt: e.target.value })}
                                className="w-full rounded border border-border-subtle bg-canvas px-2.5 py-1.5 text-sand-primary font-code text-[11px]"
                              />
                            </label>
                            <label className="block space-y-1">
                              <span className="text-sand-muted">Reviewer note</span>
                              <input
                                type="text"
                                value={editBuffer.reviewer_note}
                                onChange={(e) => setEditBuffer({ ...editBuffer, reviewer_note: e.target.value })}
                                className="w-full rounded border border-border-subtle bg-canvas px-2.5 py-1.5 text-sand-primary"
                              />
                            </label>
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingPanelId(null)}
                                className="rounded border border-border-subtle px-3 py-1.5 text-sand-secondary hover:text-sand-primary"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => savePanelEdit(panel.panel_id)}
                                className="rounded bg-gold px-3.5 py-1.5 font-semibold text-[#14130f] hover:bg-gold-hover"
                              >
                                Save Shot
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-2 text-xs">
                            <p className="text-sand-primary leading-relaxed">{panel.shot.visual_description}</p>
                            <div className="text-sand-muted leading-relaxed">
                              <span>{panel.shot.camera_angle}</span>
                              <span aria-hidden="true"> · </span>
                              <span>{panel.shot.lens_guidance}</span>
                              <span aria-hidden="true"> · </span>
                              <span>{panel.shot.camera_movement}</span>
                              <span aria-hidden="true"> · </span>
                              <span>{panel.shot.lighting}</span>
                            </div>
                            <p className="font-code text-[11px] text-sand-secondary bg-canvas rounded border border-border-subtle px-3 py-2 leading-relaxed">
                              {panel.shot.generation_prompt}
                            </p>
                            {panel.reviewer_note && (
                              <p className="text-[11px] text-gold">Note: {panel.reviewer_note}</p>
                            )}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Tab 2.5: Adaptive Character Architect */}
          {activeTab === 'characters' && (
            <div className="space-y-4">
              {/* Honest Notice + Quick Actions */}
              <div className="rounded-lg border border-border-subtle bg-surface p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="space-y-1">
                  <div className="text-sm font-semibold text-sand-primary">
                    Adaptive Character Architect
                  </div>
                  <p className="text-xs text-sand-muted">{CHARACTER_HONEST_NOTICE}</p>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
                  <button
                    type="button"
                    onClick={handleAutoExtractCharacters}
                    className="inline-flex items-center justify-center gap-1.5 rounded-md border border-border-subtle bg-canvas px-3 py-2 text-xs font-medium text-teal-text hover:bg-surface-hover"
                  >
                    <UserRound className="h-3.5 w-3.5" />
                    Auto-Extract from Script
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveCharacter}
                    disabled={!charSpec.ok}
                    className="inline-flex items-center justify-center gap-1.5 rounded-md bg-gold px-3 py-2 text-xs font-semibold text-canvas hover:opacity-90 disabled:opacity-40"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Save Character
                  </button>
                </div>
              </div>

              {charSpec.safeguards.prophetDepictionBlocked && (
                <div
                  role="alert"
                  className="rounded-lg border border-danger/40 bg-danger/10 p-4 flex items-start gap-2.5 text-xs text-danger"
                >
                  <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold">Blocked by HIWS Islamic Visual Safeguard</div>
                    <p className="mt-0.5">{charSpec.error_message}</p>
                  </div>
                </div>
              )}

              {charSpec.safeguards.warnings.length > 0 && !charSpec.safeguards.prophetDepictionBlocked && (
                <div className="rounded-lg border border-gold/30 bg-gold-soft px-4 py-3 text-xs text-gold space-y-1">
                  {charSpec.safeguards.warnings.map((w, idx) => (
                    <div key={idx}>{w}</div>
                  ))}
                </div>
              )}

              {extractedCandidates.length > 0 && (
                <div className="rounded-lg border border-border-subtle bg-surface p-3 space-y-2">
                  <div className="text-[11px] uppercase tracking-wider text-sand-muted">
                    Detected Script Candidates
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {extractedCandidates.map((cand) => (
                      <button
                        key={`${cand.suggested_name}-${cand.inferred_age_stage}`}
                        type="button"
                        onClick={() => {
                          setCharName(cand.suggested_name);
                          setCharAgeStage(cand.inferred_age_stage);
                          setCharRole(cand.inferred_role);
                        }}
                        className="rounded-md border border-border-subtle bg-canvas px-2.5 py-1.5 text-left text-xs text-sand-secondary hover:border-gold hover:text-sand-primary"
                      >
                        <span className="font-medium text-sand-primary">{cand.suggested_name}</span>
                        <span className="ml-1.5 text-[11px] text-sand-muted">
                          {AGE_STAGE_MATRIX[cand.inferred_age_stage].label_bn} · {cand.inferred_role}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 7-Stage Proportional Silhouette Scale Comparison */}
              <div className="rounded-lg border border-border-subtle bg-surface p-4 space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h2 className="font-editorial text-xl font-semibold text-sand-primary">
                      7-Stage Proportional Scale Preview
                    </h2>
                    <p className="text-xs text-sand-muted">
                      Click any silhouette to switch life stage · ratios calibrated from 5.5H (child) to 7.5H (adult)
                    </p>
                  </div>
                  <div className="text-xs text-sand-secondary tabular-nums">
                    Active: <span className="font-semibold text-gold">{charSpec.age_profile.label_en} ({charSpec.age_profile.label_bn})</span> · {charSpec.threejs_pack.height_units_meters} m · {charSpec.age_profile.spine_curve_deg}° curve
                  </div>
                </div>

                <div className="w-full overflow-x-auto rounded-md border border-border-subtle bg-canvas p-2">
                  <svg
                    viewBox="0 0 700 220"
                    preserveAspectRatio="xMidYMid meet"
                    className="h-auto w-full min-w-[540px]"
                    role="img"
                    aria-label="7-stage character height and proportion comparison chart"
                  >
                    {/* Reference grid lines */}
                    <line x1="20" y1="34" x2="680" y2="34" stroke="rgba(232,220,192,0.08)" strokeDasharray="3 4" />
                    <line x1="20" y1="108" x2="680" y2="108" stroke="rgba(232,220,192,0.08)" strokeDasharray="3 4" />
                    <line x1="20" y1="182" x2="680" y2="182" stroke="rgba(232,220,192,0.22)" />

                    {AGE_STAGES.map((stage, idx) => {
                      const prof = AGE_STAGE_MATRIX[stage];
                      const active = charAgeStage === stage;
                      const cx = 50 + idx * 100;
                      const floorY = 182;
                      const totalH = 148 * prof.height_scale_relative;
                      const headR = 10 * prof.head_scale;
                      const headCY = -totalH + headR;
                      const torsoTopY = headCY + headR + 3;
                      const shoulderHalf = 16.5 * prof.shoulder_width_scale;
                      const waistHalf = shoulderHalf * 0.72;
                      const hipY = -totalH * 0.44;
                      const leanDeg = prof.spine_curve_deg * 0.45;
                      const fillColor = active ? '#c9a255' : 'rgba(232,220,192,0.26)';
                      const strokeColor = active ? '#f0d28b' : 'rgba(232,220,192,0.18)';

                      return (
                        <g
                          key={stage}
                          role="button"
                          tabIndex={0}
                          aria-label={`Select ${prof.label_en} stage`}
                          onClick={() => setCharAgeStage(stage)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setCharAgeStage(stage);
                            }
                          }}
                          className="cursor-pointer focus:outline-none"
                        >
                          <rect
                            x={cx - 44}
                            y={18}
                            width={88}
                            height={198}
                            rx={6}
                            fill={active ? 'rgba(201,162,85,0.09)' : 'transparent'}
                            stroke={active ? 'rgba(201,162,85,0.42)' : 'transparent'}
                          />
                          <ellipse cx={cx} cy={floorY + 2} rx={shoulderHalf * 0.9} ry={3.5} fill="rgba(0,0,0,0.45)" />
                          <g transform={`translate(${cx}, ${floorY}) rotate(${leanDeg})`}>
                            <circle cx={0} cy={headCY} r={headR} fill={fillColor} stroke={strokeColor} strokeWidth={1} />
                            <path
                              d={`M ${-shoulderHalf} ${torsoTopY} Q 0 ${torsoTopY - 4} ${shoulderHalf} ${torsoTopY} L ${waistHalf} ${hipY} L ${shoulderHalf * 0.78} 0 L ${3} 0 L ${2} ${hipY + 12} L ${-2} ${hipY + 12} L ${-3} 0 L ${-shoulderHalf * 0.78} 0 L ${-waistHalf} ${hipY} Z`}
                              fill={fillColor}
                              stroke={strokeColor}
                              strokeWidth={1}
                            />
                            {stage === 'very_elderly' && (
                              <line
                                x1={shoulderHalf + 6}
                                y1={torsoTopY + 12}
                                x2={shoulderHalf + 11}
                                y2={0}
                                stroke={strokeColor}
                                strokeWidth={2}
                                strokeLinecap="round"
                              />
                            )}
                          </g>
                          <text
                            x={cx}
                            y={197}
                            textAnchor="middle"
                            fill={active ? '#ece4d0' : '#b4aa93'}
                            fontSize={10}
                            fontWeight={active ? 700 : 500}
                          >
                            {prof.label_en.split(' ')[0]}
                          </text>
                          <text
                            x={cx}
                            y={210}
                            textAnchor="middle"
                            fill={active ? '#c9a255' : '#847b68'}
                            fontSize={9}
                          >
                            {prof.age_range} · {prof.head_to_body_ratio}H
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>

                {/* 7-Stage Quick Selector Buttons */}
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-7">
                  {AGE_STAGES.map((stage) => {
                    const prof = AGE_STAGE_MATRIX[stage];
                    const active = charAgeStage === stage;
                    return (
                      <button
                        key={stage}
                        type="button"
                        onClick={() => setCharAgeStage(stage)}
                        className={`rounded-md border px-2 py-2 text-left text-[11px] transition-colors ${
                          active
                            ? 'border-gold bg-gold-soft text-gold'
                            : 'border-border-subtle bg-canvas text-sand-secondary hover:text-sand-primary'
                        }`}
                      >
                        <div className="font-semibold truncate">{prof.label_en}</div>
                        <div className="text-[10px] text-sand-muted truncate">
                          {prof.label_bn} · {prof.age_range}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Character DNA Controls + 3-Tier Polish */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="lg:col-span-7 rounded-lg border border-border-subtle bg-surface p-4 space-y-3">
                  <div className="text-sm font-semibold text-sand-primary">Character Identity & DNA</div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="space-y-1 text-xs">
                      <span className="text-sand-muted">Character name</span>
                      <input
                        type="text"
                        value={charName}
                        onChange={(e) => setCharName(e.target.value)}
                        className="w-full rounded-md border border-border-subtle bg-canvas px-2.5 py-1.5 text-sand-primary focus:border-gold"
                      />
                    </label>
                    <label className="space-y-1 text-xs">
                      <span className="text-sand-muted">Locked Master Anchor ID (optional)</span>
                      <input
                        type="text"
                        placeholder={charSpec.master_anchor_id}
                        value={charAnchorId}
                        onChange={(e) => setCharAnchorId(e.target.value)}
                        className="w-full rounded-md border border-border-subtle bg-canvas px-2.5 py-1.5 font-code text-[11px] text-sand-primary focus:border-gold"
                      />
                    </label>
                    <label className="space-y-1 text-xs">
                      <span className="text-sand-muted">Body build</span>
                      <select
                        value={charBuild}
                        onChange={(e) => setCharBuild(e.target.value as BuildType)}
                        className="w-full rounded-md border border-border-subtle bg-canvas px-2.5 py-1.5 text-sand-primary focus:border-gold"
                      >
                        {BUILD_TYPES.map((b) => (
                          <option key={b} value={b}>
                            {b.charAt(0).toUpperCase() + b.slice(1)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-1 text-xs">
                      <span className="text-sand-muted">Historical role</span>
                      <select
                        value={charRole}
                        onChange={(e) => setCharRole(e.target.value as RoleArchetype)}
                        className="w-full rounded-md border border-border-subtle bg-canvas px-2.5 py-1.5 text-sand-primary focus:border-gold"
                      >
                        {ROLE_ARCHETYPES.map((r) => (
                          <option key={r} value={r}>
                            {r.charAt(0).toUpperCase() + r.slice(1)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-1 text-xs">
                      <span className="text-sand-muted">Visual style preset</span>
                      <select
                        value={charStyle}
                        onChange={(e) => setCharStyle(e.target.value as CharacterStylePreset)}
                        className="w-full rounded-md border border-border-subtle bg-canvas px-2.5 py-1.5 text-sand-primary focus:border-gold"
                      >
                        {CHARACTER_STYLE_PRESETS.map((st) => (
                          <option key={st} value={st}>
                            {st.replace(/_/g, ' ')}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-1 text-xs">
                      <span className="text-sand-muted">Skin tone</span>
                      <input
                        type="text"
                        value={charSkinTone}
                        onChange={(e) => setCharSkinTone(e.target.value)}
                        className="w-full rounded-md border border-border-subtle bg-canvas px-2.5 py-1.5 text-sand-primary focus:border-gold"
                      />
                    </label>
                    <label className="space-y-1 text-xs">
                      <span className="text-sand-muted">Eye color</span>
                      <input
                        type="text"
                        value={charEyeColor}
                        onChange={(e) => setCharEyeColor(e.target.value)}
                        className="w-full rounded-md border border-border-subtle bg-canvas px-2.5 py-1.5 text-sand-primary focus:border-gold"
                      />
                    </label>
                    <label className="space-y-1 text-xs">
                      <span className="text-sand-muted">Distinctive markers</span>
                      <input
                        type="text"
                        value={charTraits}
                        onChange={(e) => setCharTraits(e.target.value)}
                        className="w-full rounded-md border border-border-subtle bg-canvas px-2.5 py-1.5 text-sand-primary focus:border-gold"
                      />
                    </label>
                  </div>
                  <label className="block space-y-1 text-xs">
                    <span className="text-sand-muted">Custom costume note (optional)</span>
                    <input
                      type="text"
                      placeholder="e.g., worn indigo mantle with bronze clasp"
                      value={charCostumeNote}
                      onChange={(e) => setCharCostumeNote(e.target.value)}
                      className="w-full rounded-md border border-border-subtle bg-canvas px-2.5 py-1.5 text-sand-primary focus:border-gold"
                    />
                  </label>
                </div>

                {/* 3-Tier Polish System */}
                <div className="lg:col-span-5 rounded-lg border border-border-subtle bg-surface p-4 space-y-3">
                  <div className="text-sm font-semibold text-sand-primary">3-Tier Non-Destructive Polish</div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {POLISH_TIERS.map((tier) => {
                      const active = charPolishTier === tier;
                      return (
                        <button
                          key={tier}
                          type="button"
                          onClick={() => handleSelectPolishTier(tier)}
                          className={`rounded-md border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                            active
                              ? 'border-gold bg-gold-soft text-gold'
                              : 'border-border-subtle bg-canvas text-sand-secondary hover:text-sand-primary'
                          }`}
                        >
                          {tier === 'hero_cinema' ? 'Hero Cinema' : tier.charAt(0).toUpperCase() + tier.slice(1)}
                        </button>
                      );
                    })}
                  </div>

                  <div className="space-y-1.5 pt-1">
                    {POLISH_PASS_IDS.map((passId) => {
                      const def = POLISH_PASS_DEFINITIONS[passId];
                      const checked = charPolishPasses.includes(passId);
                      return (
                        <label
                          key={passId}
                          className="flex items-start gap-2 rounded-md border border-border-subtle bg-canvas px-2.5 py-2 text-xs cursor-pointer hover:border-gold/40"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => handleTogglePolishPass(passId)}
                            className="mt-0.5 accent-[#c9a255]"
                          />
                          <div className="min-w-0">
                            <div className="font-medium text-sand-primary">{def.label}</div>
                            <div className="text-[11px] text-sand-muted leading-snug">{def.description}</div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 4 Hybrid Output Sub-Tabs */}
              {charSpec.ok && (
                <div className="rounded-lg border border-border-subtle bg-surface p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-2.5">
                    <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Hybrid character outputs">
                      {(
                        [
                          { id: 'ai', label: 'AI Prompts' },
                          { id: '2.5d', label: '2.5D Layers' },
                          { id: 'threejs', label: 'Three.js Recipe' },
                          { id: 'blender', label: 'Blender Rig/PBR' },
                        ] as const
                      ).map((sub) => (
                        <button
                          key={sub.id}
                          type="button"
                          role="tab"
                          aria-selected={charOutputTab === sub.id}
                          onClick={() => setCharOutputTab(sub.id)}
                          className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                            charOutputTab === sub.id
                              ? 'bg-gold-soft text-gold'
                              : 'text-sand-secondary hover:bg-surface-hover hover:text-sand-primary'
                          }`}
                        >
                          {sub.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleCopyCharacterPrompt}
                        className="inline-flex items-center gap-1 rounded-md border border-border-subtle bg-canvas px-2.5 py-1.5 text-[11px] font-medium text-sand-secondary hover:text-sand-primary"
                      >
                        <Copy className="h-3 w-3" />
                        Copy Prompt
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExportCharacter('json')}
                        className="inline-flex items-center gap-1 rounded-md border border-border-subtle bg-canvas px-2.5 py-1.5 text-[11px] font-medium text-sand-secondary hover:text-sand-primary"
                      >
                        <Download className="h-3 w-3" />
                        JSON
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExportCharacter('markdown')}
                        className="inline-flex items-center gap-1 rounded-md border border-border-subtle bg-canvas px-2.5 py-1.5 text-[11px] font-medium text-sand-secondary hover:text-sand-primary"
                      >
                        <FileText className="h-3 w-3" />
                        Bible MD
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExportCharacter('skill-md')}
                        className="inline-flex items-center gap-1 rounded-md border border-gold/40 bg-gold-soft px-2.5 py-1.5 text-[11px] font-medium text-gold hover:opacity-90"
                      >
                        <Download className="h-3 w-3" />
                        SKILL.md
                      </button>
                    </div>
                  </div>

                  {charOutputTab === 'ai' && (
                    <div className="space-y-2.5 text-xs">
                      {[
                        { label: 'Master Anchor Prompt (Front Neutral)', value: charSpec.ai_pack.master_anchor_prompt },
                        { label: 'Side Profile Turnaround', value: charSpec.ai_pack.profile_turnaround_prompt },
                        { label: '3/4 Hero Plate', value: charSpec.ai_pack.three_quarter_prompt },
                        { label: 'I2V Motion Prompt (Wardrobe Rule)', value: charSpec.ai_pack.i2v_motion_prompt },
                        { label: 'Negative Prompt', value: charSpec.ai_pack.negative_prompt },
                      ].map((row) => (
                        <div key={row.label} className="space-y-1">
                          <div className="text-[11px] font-medium text-sand-muted">{row.label}</div>
                          <p className="rounded border border-border-subtle bg-canvas px-3 py-2 font-code text-[11px] text-sand-secondary leading-relaxed">
                            {row.value}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {charOutputTab === '2.5d' && (
                    <div className="space-y-2 text-xs">
                      <div className="text-[11px] text-sand-muted">
                        Source assumption: <span className="font-code text-sand-secondary">{charSpec.parallax_25d_pack.source_assumption}</span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="border-b border-border-subtle text-[11px] text-sand-muted">
                            <tr>
                              <th className="py-2 pr-3">Layer ID</th>
                              <th className="py-2 pr-3">Part</th>
                              <th className="py-2 pr-3">Z-Depth</th>
                              <th className="py-2 pr-3">Bleed</th>
                              <th className="py-2">Motion Note</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border-subtle">
                            {charSpec.parallax_25d_pack.layers.map((layer) => (
                              <tr key={layer.layer_id}>
                                <td className="py-2 pr-3 font-code text-[11px] text-gold whitespace-nowrap">{layer.layer_id}</td>
                                <td className="py-2 pr-3 text-sand-primary whitespace-nowrap">{layer.part}</td>
                                <td className="py-2 pr-3 tabular-nums text-sand-secondary">{layer.z_depth}</td>
                                <td className="py-2 pr-3 tabular-nums text-sand-secondary">{layer.bleed_px}px</td>
                                <td className="py-2 text-sand-muted">{layer.motion_note}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {charOutputTab === 'threejs' && (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
                      <div className="rounded border border-border-subtle bg-canvas p-3 space-y-1">
                        <div className="text-[11px] text-sand-muted">Scale & Proportions</div>
                        <div className="font-code text-sand-primary tabular-nums">Height: {charSpec.threejs_pack.height_units_meters} m</div>
                        <div className="font-code text-sand-secondary tabular-nums">Head scale: {charSpec.threejs_pack.head_scale_ratio}×</div>
                        <div className="font-code text-sand-secondary tabular-nums">Shoulder: {charSpec.threejs_pack.shoulder_width_scale}×</div>
                      </div>
                      <div className="rounded border border-border-subtle bg-canvas p-3 space-y-1">
                        <div className="text-[11px] text-sand-muted">LOD Triangle Budget</div>
                        <div className="font-code text-sand-primary tabular-nums">LOD0 Hero: {charSpec.threejs_pack.lod_triangle_budget.lod0_hero.toLocaleString()}</div>
                        <div className="font-code text-sand-secondary tabular-nums">LOD1 Mid: {charSpec.threejs_pack.lod_triangle_budget.lod1_mid.toLocaleString()}</div>
                        <div className="font-code text-sand-secondary tabular-nums">LOD2 Crowd: {charSpec.threejs_pack.lod_triangle_budget.lod2_crowd.toLocaleString()}</div>
                      </div>
                      <div className="rounded border border-border-subtle bg-canvas p-3 space-y-1">
                        <div className="text-[11px] text-sand-muted">Material & Motion</div>
                        <div className="font-code text-sand-primary tabular-nums">Roughness: {charSpec.threejs_pack.skin_material.roughness}</div>
                        <div className="font-code text-sand-secondary tabular-nums">SSS hint: {charSpec.threejs_pack.skin_material.subsurface_hint}</div>
                        <div className="font-code text-sand-secondary tabular-nums">Walk: {charSpec.threejs_pack.walk_speed_multiplier}× · Breathe: {charSpec.threejs_pack.idle_breathing_hz}Hz</div>
                      </div>
                    </div>
                  )}

                  {charOutputTab === 'blender' && (
                    <div className="space-y-2.5 text-xs">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="rounded border border-border-subtle bg-canvas p-3 space-y-1">
                          <div className="text-[11px] text-sand-muted">Armature & Safety</div>
                          <div className="font-code text-gold">{charSpec.blender_pack.armature_profile}</div>
                          <div className="text-sand-secondary tabular-nums">
                            Height: {charSpec.blender_pack.height_meters} m · Spine bend: {charSpec.blender_pack.spine_forward_bend_deg}°
                          </div>
                          <div className="font-code text-[11px] text-teal-text">
                            --disable-autoexec: {String(charSpec.blender_pack.disable_autoexec)}
                          </div>
                        </div>
                        <div className="rounded border border-border-subtle bg-canvas p-3 space-y-1">
                          <div className="text-[11px] text-sand-muted">Priority Blendshapes</div>
                          <div className="font-code text-[11px] text-sand-secondary leading-relaxed">
                            {charSpec.blender_pack.blendshapes_priority.join(' · ')}
                          </div>
                        </div>
                      </div>
                      <div className="rounded border border-border-subtle bg-canvas p-3 text-sand-secondary">
                        <span className="font-semibold text-sand-primary">Skin Shader:</span> {charSpec.blender_pack.skin_shader_note}
                      </div>
                      <div className="rounded border border-border-subtle bg-canvas p-3 text-sand-secondary">
                        <span className="font-semibold text-sand-primary">Cloth Sim:</span> {charSpec.blender_pack.cloth_sim_note}
                      </div>
                    </div>
                  )}

                  {/* Polish Checklist */}
                  <div className="border-t border-border-subtle pt-3 space-y-1.5">
                    <div className="text-[11px] uppercase tracking-wider text-sand-muted">Polish Checklist</div>
                    <ul className="space-y-1 text-xs text-sand-secondary list-disc pl-4">
                      {charSpec.polish_checklist.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {/* Saved Local Characters */}
              {savedCharacters.length > 0 && (
                <div className="rounded-lg border border-border-subtle bg-surface p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-semibold text-sand-primary">
                      Saved Local Characters ({savedCharacters.length})
                    </div>
                    <span className="text-[11px] text-sand-muted">Browser localStorage</span>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {savedCharacters.map((rec) => (
                      <div
                        key={rec.spec.character_id}
                        className="rounded-md border border-border-subtle bg-canvas p-3 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-medium text-sand-primary truncate">{rec.spec.name}</div>
                          <div className="text-[11px] text-sand-muted truncate">
                            {rec.spec.age_profile.label_bn} · {rec.spec.polish_tier} · {rec.spec.role_archetype}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleLoadCharacter(rec)}
                            className="rounded border border-border-subtle px-2 py-1 text-[11px] text-gold hover:bg-surface-hover"
                          >
                            Load
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setSavedCharacters((prev) =>
                                prev.filter((item) => item.spec.character_id !== rec.spec.character_id)
                              )
                            }
                            aria-label={`Delete ${rec.spec.name}`}
                            className="rounded border border-border-subtle p-1 text-sand-muted hover:text-danger"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Podcast Studio (Phase 03) */}
          {activeTab === 'podcast' && podcastPlan && podcastLayout && (
            <div className="space-y-4">
              {/* Studio Controls & Honest Notice */}
              <div className="rounded-lg border border-border-subtle bg-surface p-4 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 flex-1">
                  <label className="space-y-1 text-xs">
                    <span className="text-sand-muted">Host name</span>
                    <input
                      type="text"
                      value={hostName}
                      onChange={(e) => setHostName(e.target.value)}
                      className="w-full rounded-md border border-border-subtle bg-canvas px-2.5 py-1.5 text-sand-primary focus:border-gold"
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="text-sand-muted">Guest name</span>
                    <input
                      type="text"
                      value={guestName}
                      disabled={podcastSpeakerCount === 1}
                      onChange={(e) => setGuestName(e.target.value)}
                      className="w-full rounded-md border border-border-subtle bg-canvas px-2.5 py-1.5 text-sand-primary disabled:opacity-45 focus:border-gold"
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="text-sand-muted">Studio framing</span>
                    <select
                      value={podcastSpeakerCount}
                      onChange={(e) => setPodcastSpeakerCount(Number(e.target.value) === 1 ? 1 : 2)}
                      className="w-full rounded-md border border-border-subtle bg-canvas px-2.5 py-1.5 text-sand-primary focus:border-gold"
                    >
                      <option value={2}>Two-speaker desk</option>
                      <option value={1}>Solo host frame</option>
                    </select>
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="text-sand-muted">Waveform style</span>
                    <select
                      value={waveformStyle}
                      onChange={(e) => setWaveformStyle(e.target.value as WaveformStyle)}
                      className="w-full rounded-md border border-border-subtle bg-canvas px-2.5 py-1.5 text-sand-primary focus:border-gold"
                    >
                      <option value="minimal_bars">Minimal bars</option>
                      <option value="subtle_line">Subtle line</option>
                      <option value="centered_mirror">Centered mirror</option>
                    </select>
                  </label>
                </div>
                <p className="text-[11px] text-sand-muted shrink-0">
                  <span className="font-code text-gold">spec_only</span> · Audio, waveforms, and layouts are not rendered
                </p>
              </div>

              {/* Speakers & Safe-Zone Wireframe Preview */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="lg:col-span-5 space-y-3">
                  <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-editorial text-xl font-semibold text-sand-primary">
                        Speaker Profiles ({podcastPlan.speakers.length})
                      </h2>
                      <span className="font-code text-[11px] text-sand-muted tabular-nums">
                        {podcastPlan.audio_mastering_spec.integrated_lufs} LUFS
                      </span>
                    </div>
                    <div className="divide-y divide-border-subtle">
                      {podcastPlan.speakers.map((spk) => (
                        <div key={spk.speaker_id} className="py-3 first:pt-1 last:pb-0 space-y-1 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-sand-primary">{spk.name}</span>
                            <span className="font-code text-[11px] text-gold">{spk.camera_slot}</span>
                          </div>
                          <p className="text-sand-secondary">{spk.lens_spec} · {spk.screen_side} frame</p>
                          <p className="text-sand-muted">{spk.eye_line_direction}</p>
                          <p className="text-[11px] text-sand-muted font-code">
                            {spk.speaker_id} · {spk.target_lufs} LUFS · {spk.execution_state}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-2.5 text-xs">
                    <h2 className="font-editorial text-lg font-semibold text-sand-primary">
                      Studio Lighting & Audio Spec
                    </h2>
                    <div className="grid grid-cols-3 gap-2 pt-1 tabular-nums">
                      <div className="rounded border border-border-subtle bg-canvas px-2.5 py-2">
                        <div className="text-[11px] text-sand-muted">Key</div>
                        <div className="font-code text-sand-primary">{podcastLayout.lighting_plan.key_kelvin}K</div>
                      </div>
                      <div className="rounded border border-border-subtle bg-canvas px-2.5 py-2">
                        <div className="text-[11px] text-sand-muted">Fill</div>
                        <div className="font-code text-sand-primary">{podcastLayout.lighting_plan.fill_kelvin}K</div>
                      </div>
                      <div className="rounded border border-border-subtle bg-canvas px-2.5 py-2">
                        <div className="text-[11px] text-sand-muted">Back Rim</div>
                        <div className="font-code text-sand-primary">{podcastLayout.lighting_plan.back_rim_kelvin}K</div>
                      </div>
                    </div>
                    <p className="text-sand-secondary">
                      {podcastPlan.audio_mastering_spec.sample_rate_hz / 1000} kHz / {podcastPlan.audio_mastering_spec.bit_depth}-bit · {podcastPlan.audio_mastering_spec.integrated_lufs} LUFS · {podcastPlan.audio_mastering_spec.true_peak_dbtp} dBTP · HPF {podcastPlan.audio_mastering_spec.high_pass_hz} Hz
                    </p>
                    <p className="text-[11px] text-sand-muted">{podcastLayout.lighting_plan.notes}</p>
                  </div>
                </div>

                <div className="lg:col-span-7 rounded-lg border border-border-subtle bg-surface p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-editorial text-xl font-semibold text-sand-primary">
                      Layout & Safe-Zone Wireframe
                    </h2>
                    <span className="font-code text-[11px] text-sand-muted tabular-nums">
                      {podcastLayout.output_format} · {podcastLayout.layout_archetype.replace(/_/g, ' ')} · {podcastLayout.resolution.width}×{podcastLayout.resolution.height}
                    </span>
                  </div>

                  <div className="flex items-center justify-center rounded-md border border-border-subtle bg-canvas p-4">
                    {(() => {
                      const vbW = podcastLayout.output_format === '9:16' ? 90 : podcastLayout.output_format === '16:9' ? 160 : 100;
                      const vbH = podcastLayout.output_format === '9:16' ? 160 : podcastLayout.output_format === '16:9' ? 90 : 100;
                      const sx = (pct: number) => (pct * vbW) / 100;
                      const sy = (pct: number) => (pct * vbH) / 100;
                      return (
                        <svg
                          viewBox={`0 0 ${vbW} ${vbH}`}
                          preserveAspectRatio="xMidYMid meet"
                          role="img"
                          aria-label={`Podcast safe-zone layout wireframe for ${podcastLayout.output_format}`}
                          className={`w-full rounded border border-border-strong bg-[#11110f] ${
                            podcastLayout.output_format === '9:16'
                              ? 'max-w-[230px] aspect-[9/16]'
                              : podcastLayout.output_format === '1:1'
                                ? 'max-w-[300px] aspect-square'
                                : 'aspect-video'
                          }`}
                        >
                          {podcastLayout.speaker_zones.map((zone, idx) => (
                            <g key={idx}>
                              <rect
                                x={sx(zone.x_pct)}
                                y={sy(zone.y_pct)}
                                width={sx(zone.width_pct)}
                                height={sy(zone.height_pct)}
                                rx={2}
                                fill="#201f1a"
                                stroke="#c9a255"
                                strokeWidth={0.7}
                                strokeOpacity={0.75}
                              />
                              <text
                                x={sx(zone.x_pct + zone.width_pct / 2)}
                                y={sy(zone.y_pct + zone.height_pct / 2)}
                                textAnchor="middle"
                                dominantBaseline="middle"
                                fill="#ece4d0"
                                fontSize={podcastLayout.output_format === '9:16' ? 4.4 : 4.2}
                              >
                                {zone.label}
                              </text>
                            </g>
                          ))}

                          {podcastLayout.waveform_visualizer.enabled && (
                            <g>
                              <rect
                                x={sx(podcastLayout.waveform_visualizer.zone.x_pct)}
                                y={sy(podcastLayout.waveform_visualizer.zone.y_pct)}
                                width={sx(podcastLayout.waveform_visualizer.zone.width_pct)}
                                height={sy(podcastLayout.waveform_visualizer.zone.height_pct)}
                                rx={1.2}
                                fill="#181814"
                                stroke="#c9a255"
                                strokeWidth={0.55}
                                strokeDasharray="2 1.2"
                              />
                              <text
                                x={sx(podcastLayout.waveform_visualizer.zone.x_pct + podcastLayout.waveform_visualizer.zone.width_pct / 2)}
                                y={sy(podcastLayout.waveform_visualizer.zone.y_pct + podcastLayout.waveform_visualizer.zone.height_pct / 2)}
                                textAnchor="middle"
                                dominantBaseline="middle"
                                fill="#c9a255"
                                fontSize={3.1}
                              >
                                Waveform ({waveformStyle.replace('_', ' ')})
                              </text>
                            </g>
                          )}

                          {podcastLayout.lower_third_spec.enabled && (
                            <g>
                              <rect
                                x={sx(podcastLayout.lower_third_spec.zone.x_pct)}
                                y={sy(podcastLayout.lower_third_spec.zone.y_pct)}
                                width={sx(podcastLayout.lower_third_spec.zone.width_pct)}
                                height={sy(podcastLayout.lower_third_spec.zone.height_pct)}
                                rx={1.2}
                                fill="#2a6e69"
                                fillOpacity={0.28}
                                stroke="#65b5af"
                                strokeWidth={0.55}
                              />
                              <text
                                x={sx(podcastLayout.lower_third_spec.zone.x_pct + podcastLayout.lower_third_spec.zone.width_pct / 2)}
                                y={sy(podcastLayout.lower_third_spec.zone.y_pct + podcastLayout.lower_third_spec.zone.height_pct / 2)}
                                textAnchor="middle"
                                dominantBaseline="middle"
                                fill="#65b5af"
                                fontSize={3.2}
                              >
                                Lower-Third
                              </text>
                            </g>
                          )}

                          <g>
                            <rect
                              x={sx(podcastLayout.subtitle_zone.x_pct)}
                              y={sy(podcastLayout.subtitle_zone.y_pct)}
                              width={sx(podcastLayout.subtitle_zone.width_pct)}
                              height={sy(podcastLayout.subtitle_zone.height_pct)}
                              rx={1.2}
                              fill="#181814"
                              fillOpacity={0.8}
                              stroke="#847b68"
                              strokeWidth={0.55}
                              strokeDasharray="1.8 1.2"
                            />
                            <text
                              x={sx(podcastLayout.subtitle_zone.x_pct + podcastLayout.subtitle_zone.width_pct / 2)}
                              y={sy(podcastLayout.subtitle_zone.y_pct + podcastLayout.subtitle_zone.height_pct / 2)}
                              textAnchor="middle"
                              dominantBaseline="middle"
                              fill="#b4aa93"
                              fontSize={3.2}
                            >
                              {podcastLayout.subtitle_zone.rtl_aware ? 'RTL Caption Safe Zone' : 'Caption Safe Band'}
                            </text>
                          </g>
                        </svg>
                      );
                    })()}
                  </div>

                  <p className="text-[11px] text-sand-muted">
                    Schematic safe-zone blueprint only (not a rendered frame). Subtitle limit: {podcastLayout.subtitle_zone.max_chars_per_line} chars × {podcastLayout.subtitle_zone.max_lines} lines · RTL aware: {podcastLayout.subtitle_zone.rtl_aware ? 'yes' : 'no'}.
                  </p>
                </div>
              </div>

              {/* Chapter Markers */}
              <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-editorial text-xl font-semibold text-sand-primary">
                      Chapter Markers ({podcastPlan.chapter_markers.length})
                    </h2>
                    <p className="text-[11px] text-sand-muted tabular-nums">
                      Total estimated duration: {podcastPlan.total_timestamp} ({podcastPlan.total_duration_sec}s) · Language: {podcastPlan.language_policy.primaryLanguageName}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyYoutubeChapters}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md border border-border-strong bg-canvas px-3 py-1.5 text-xs font-medium text-sand-primary transition-colors hover:bg-surface-hover"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy YouTube Chapters
                  </button>
                </div>
                <pre className="rounded-md border border-border-subtle bg-canvas p-3 font-code text-xs text-sand-secondary overflow-x-auto leading-relaxed tabular-nums">
                  {podcastPlan.youtube_chapters_text}
                </pre>
              </div>

              {/* Dynamic Switching & B-Roll Cutaway Schedule */}
              <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-3">
                <h2 className="font-editorial text-xl font-semibold text-sand-primary">
                  Speaker Switching & B-Roll Cutaway Schedule ({podcastPlan.turns.length})
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-border-subtle text-sand-muted">
                        <th className="py-2 pr-3 font-medium">Turn</th>
                        <th className="py-2 pr-3 font-medium">Window</th>
                        <th className="py-2 pr-3 font-medium">Speaker</th>
                        <th className="py-2 pr-3 font-medium">Framing</th>
                        <th className="py-2 pr-3 font-medium">Camera</th>
                        <th className="py-2 pr-3 font-medium">B-Roll</th>
                        <th className="py-2 font-medium">State</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle">
                      {podcastPlan.turns.map((turn) => (
                        <tr key={turn.turn_id}>
                          <td className="py-2.5 pr-3 font-code text-gold tabular-nums whitespace-nowrap">{turn.turn_id}</td>
                          <td className="py-2.5 pr-3 font-code text-sand-primary tabular-nums whitespace-nowrap">
                            {turn.start_timestamp}–{turn.end_timestamp}
                          </td>
                          <td className="py-2.5 pr-3 text-sand-primary whitespace-nowrap">{turn.speaker_name}</td>
                          <td className="py-2.5 pr-3 text-sand-secondary whitespace-nowrap">{turn.framing_shot.replace(/_/g, ' ')}</td>
                          <td className="py-2.5 pr-3 font-code text-sand-secondary whitespace-nowrap">{turn.camera_slot}</td>
                          <td className="py-2.5 pr-3 font-code text-teal-text whitespace-nowrap">{turn.b_roll_mode}</td>
                          <td className="py-2.5 font-code text-sand-muted whitespace-nowrap">{turn.execution_state}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Tab 4: 2.5D & 3D Animation Specs (Phase 04) */}
          {activeTab === 'animation' && parallaxPlan && blenderSpec && (
            <div className="space-y-4">
              {/* Sub-mode Toggle & Controls */}
              <div className="rounded-lg border border-border-subtle bg-surface p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="inline-flex rounded-md bg-canvas p-1 border border-border-subtle">
                    <button
                      type="button"
                      aria-pressed={animSubTab === '2.5d'}
                      onClick={() => setAnimSubTab('2.5d')}
                      className={`whitespace-nowrap rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                        animSubTab === '2.5d'
                          ? 'bg-gold text-[#14130f]'
                          : 'text-sand-secondary hover:text-sand-primary'
                      }`}
                    >
                      2.5D Parallax
                    </button>
                    <button
                      type="button"
                      aria-pressed={animSubTab === '3d'}
                      onClick={() => setAnimSubTab('3d')}
                      className={`whitespace-nowrap rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                        animSubTab === '3d'
                          ? 'bg-gold text-[#14130f]'
                          : 'text-sand-secondary hover:text-sand-primary'
                      }`}
                    >
                      3D Blender Spec
                    </button>
                  </div>

                  {animSubTab === '2.5d' ? (
                    <label className="inline-flex items-center gap-2 text-xs">
                      <span className="text-sand-muted">Camera move</span>
                      <select
                        value={parallaxMotion}
                        onChange={(e) => setParallaxMotion(e.target.value as ParallaxCameraMotion)}
                        className="rounded-md border border-border-subtle bg-canvas px-2.5 py-1.5 text-sand-primary focus:border-gold"
                      >
                        <option value="push_in">Push in</option>
                        <option value="pull_out">Pull out</option>
                        <option value="pan_left">Pan left</option>
                        <option value="pan_right">Pan right</option>
                        <option value="crane_drift">Crane drift</option>
                        <option value="dolly_zoom_subtle">Subtle dolly zoom</option>
                      </select>
                    </label>
                  ) : (
                    <div className="flex flex-wrap items-center gap-3 text-xs">
                      <label className="inline-flex items-center gap-2">
                        <span className="text-sand-muted">Engine</span>
                        <select
                          value={blenderEngine}
                          onChange={(e) => setBlenderEngine(e.target.value as BlenderEngineTarget)}
                          className="rounded-md border border-border-subtle bg-canvas px-2.5 py-1.5 text-sand-primary focus:border-gold"
                        >
                          <option value="CYCLES">Cycles (Path-traced)</option>
                          <option value="EEVEE_NEXT">Eevee Next (Real-time)</option>
                        </select>
                      </label>
                      <label className="inline-flex items-center gap-2">
                        <span className="text-sand-muted">Crowd</span>
                        <select
                          value={crowdDensity}
                          onChange={(e) => setCrowdDensity(e.target.value as CrowdDensityTier)}
                          className="rounded-md border border-border-subtle bg-canvas px-2.5 py-1.5 text-sand-primary focus:border-gold"
                        >
                          <option value="none">None</option>
                          <option value="sparse">Sparse</option>
                          <option value="moderate">Moderate</option>
                          <option value="dense">Dense</option>
                        </select>
                      </label>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-[11px] text-sand-muted">
                    <span className="font-code text-gold">spec_only</span> · Not rendered media
                  </span>
                  <button
                    type="button"
                    onClick={handleExportAnimationSpec}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md border border-border-strong bg-canvas px-3 py-1.5 text-xs font-medium text-sand-primary transition-colors hover:bg-surface-hover"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export Spec JSON
                  </button>
                </div>
              </div>

              {animSubTab === '2.5d' ? (
                <div className="space-y-4">
                  {/* Flat-image honesty notice */}
                  <div className="rounded-lg border border-gold/30 bg-gold-soft/40 px-4 py-3 text-xs text-sand-primary leading-relaxed">
                    <span className="font-semibold text-gold">Source honesty:</span>{' '}
                    {parallaxPlan.source_warning}
                  </div>

                  {/* Depth Stack SVG Schematic + Projection */}
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                    <div className="lg:col-span-7 rounded-lg border border-border-subtle bg-surface p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="font-editorial text-xl font-semibold text-sand-primary">
                          2.5D Depth Stack ({parallaxPlan.layers.length} Planes)
                        </h2>
                        <span className="font-code text-[11px] text-sand-muted tabular-nums">
                          {parallaxPlan.camera_projection.motion_type.replace(/_/g, ' ')} · {parallaxPlan.camera_projection.focal_length_equiv_mm}mm · {parallaxPlan.camera_projection.motion_blur_shutter_deg}° shutter
                        </span>
                      </div>

                      <div className="rounded-md border border-border-subtle bg-canvas p-3">
                        <svg
                          viewBox="0 0 160 76"
                          preserveAspectRatio="xMidYMid meet"
                          role="img"
                          aria-label="2.5D Parallax Z-depth layer stack schematic"
                          className="w-full h-auto"
                        >
                          {parallaxPlan.layers.map((layer, idx) => {
                            const x = 6 + idx * 30;
                            const y = 10 + idx * 3;
                            const w = 26;
                            const h = 54 - idx * 6;
                            const stroke =
                              layer.depth_plane === 'foreground'
                                ? '#c9a255'
                                : layer.depth_plane === 'midground'
                                  ? '#65b5af'
                                  : layer.depth_plane === 'atmosphere'
                                    ? '#b4aa93'
                                    : '#847b68';
                            return (
                              <g key={layer.layer_id}>
                                <rect
                                  x={x}
                                  y={y}
                                  width={w}
                                  height={h}
                                  rx={1.5}
                                  fill="#181814"
                                  stroke={stroke}
                                  strokeWidth={0.65}
                                  strokeDasharray={layer.depth_plane === 'atmosphere' ? '1.8 1.2' : undefined}
                                />
                                <text
                                  x={x + w / 2}
                                  y={y + 8}
                                  textAnchor="middle"
                                  fill={stroke}
                                  fontSize={3.3}
                                >
                                  z={layer.z_depth_normalized.toFixed(2)}
                                </text>
                                <text
                                  x={x + w / 2}
                                  y={y + h / 2}
                                  textAnchor="middle"
                                  dominantBaseline="middle"
                                  fill="#ece4d0"
                                  fontSize={3.1}
                                >
                                  {layer.depth_plane}
                                </text>
                                <text
                                  x={x + w / 2}
                                  y={y + h - 6}
                                  textAnchor="middle"
                                  fill="#b4aa93"
                                  fontSize={3}
                                >
                                  {layer.parallax_speed_ratio.toFixed(2)}×
                                </text>
                              </g>
                            );
                          })}
                        </svg>
                      </div>

                      <div className="space-y-2 text-xs">
                        <div className="text-sand-muted">Wardrobe-Rule I2V motion prompt (planning only)</div>
                        <pre className="whitespace-pre-wrap rounded-md border border-border-subtle bg-canvas p-3 font-code text-[11px] text-sand-secondary leading-relaxed">
                          {parallaxPlan.i2v_motion_prompt}
                        </pre>
                      </div>
                    </div>

                    <div className="lg:col-span-5 rounded-lg border border-border-subtle bg-surface p-5 space-y-3">
                      <h2 className="font-editorial text-xl font-semibold text-sand-primary">
                        Static-Image Separation Workflow
                      </h2>
                      <ol className="space-y-2 text-xs text-sand-secondary leading-relaxed">
                        {parallaxPlan.separation_workflow.map((step, i) => (
                          <li key={i} className="border-b border-border-subtle pb-2 last:border-b-0 last:pb-0">
                            {step}
                          </li>
                        ))}
                      </ol>
                      <div className="pt-2 border-t border-border-subtle space-y-1 text-[11px] text-sand-muted">
                        <p>{parallaxPlan.lighting_and_shadow_integration.key_direction}</p>
                        <p>{parallaxPlan.lighting_and_shadow_integration.contact_shadow_rule}</p>
                      </div>
                    </div>
                  </div>

                  {/* Layer Spec Table */}
                  <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-3">
                    <h2 className="font-editorial text-xl font-semibold text-sand-primary">
                      Layer Inventory & Compositing Rules
                    </h2>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-border-subtle text-sand-muted">
                            <th className="py-2 pr-3 font-medium">Layer</th>
                            <th className="py-2 pr-3 font-medium">Plane</th>
                            <th className="py-2 pr-3 font-medium">Z / Speed</th>
                            <th className="py-2 pr-3 font-medium">Blur</th>
                            <th className="py-2 pr-3 font-medium">Masking / Occlusion</th>
                            <th className="py-2 font-medium">State</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border-subtle">
                          {parallaxPlan.layers.map((layer) => (
                            <tr key={layer.layer_id}>
                              <td className="py-2.5 pr-3 font-code text-gold whitespace-nowrap">{layer.layer_id}</td>
                              <td className="py-2.5 pr-3 text-sand-primary whitespace-nowrap">{layer.depth_plane}</td>
                              <td className="py-2.5 pr-3 font-code text-sand-secondary tabular-nums whitespace-nowrap">
                                {layer.z_depth_normalized.toFixed(2)} / {layer.parallax_speed_ratio.toFixed(2)}×
                              </td>
                              <td className="py-2.5 pr-3 font-code text-sand-secondary tabular-nums whitespace-nowrap">
                                {layer.blur_sigma_px}px
                              </td>
                              <td className="py-2.5 pr-3 text-sand-secondary min-w-[220px]">
                                {layer.masking_requirement}
                              </td>
                              <td className="py-2.5 font-code text-sand-muted whitespace-nowrap">{layer.execution_state}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Explicit 2.5D vs True 3D banner */}
                  <div className="rounded-lg border border-teal/40 bg-teal-soft/40 px-4 py-3 text-xs text-sand-primary leading-relaxed">
                    <span className="font-semibold text-teal-text">True 3D Manifest:</span>{' '}
                    {blenderSpec.explicit_25d_vs_3d_note}
                  </div>

                  {/* Render Settings & Lighting */}
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                    <div className="lg:col-span-6 rounded-lg border border-border-subtle bg-surface p-5 space-y-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="font-editorial text-xl font-semibold text-sand-primary">
                          Blender Render Settings
                        </h2>
                        <span className="font-code text-[11px] text-teal-text">
                          --disable-autoexec
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 tabular-nums">
                        <div className="rounded border border-border-subtle bg-canvas px-3 py-2">
                          <div className="text-[11px] text-sand-muted">Engine</div>
                          <div className="font-code text-sand-primary">{blenderSpec.render_settings.engine}</div>
                        </div>
                        <div className="rounded border border-border-subtle bg-canvas px-3 py-2">
                          <div className="text-[11px] text-sand-muted">Samples</div>
                          <div className="font-code text-sand-primary">{blenderSpec.render_settings.samples}</div>
                        </div>
                        <div className="rounded border border-border-subtle bg-canvas px-3 py-2">
                          <div className="text-[11px] text-sand-muted">Frames</div>
                          <div className="font-code text-sand-primary">{blenderSpec.frame_start}–{blenderSpec.frame_end}</div>
                        </div>
                        <div className="rounded border border-border-subtle bg-canvas px-3 py-2">
                          <div className="text-[11px] text-sand-muted">Color Mgmt</div>
                          <div className="font-code text-sand-primary">{blenderSpec.render_settings.color_management}</div>
                        </div>
                        <div className="rounded border border-border-subtle bg-canvas px-3 py-2">
                          <div className="text-[11px] text-sand-muted">Camera</div>
                          <div className="font-code text-sand-primary">{blenderSpec.camera_rig.focal_length_mm}mm · f/{blenderSpec.camera_rig.f_stop}</div>
                        </div>
                        <div className="rounded border border-border-subtle bg-canvas px-3 py-2">
                          <div className="text-[11px] text-sand-muted">Shutter</div>
                          <div className="font-code text-sand-primary">{blenderSpec.render_settings.shutter_angle_deg}°</div>
                        </div>
                      </div>
                      <p className="text-sand-secondary">{blenderSpec.camera_rig.movement_note}</p>
                      <p className="font-code text-[11px] text-sand-muted">
                        Operation: {blenderSpec.render_settings.allowlisted_operation} · {blenderSpec.resolution.width}×{blenderSpec.resolution.height} · {blenderSpec.fps} fps
                      </p>
                    </div>

                    <div className="lg:col-span-6 rounded-lg border border-border-subtle bg-surface p-5 space-y-3 text-xs">
                      <h2 className="font-editorial text-xl font-semibold text-sand-primary">
                        Kelvin Lighting & Crowd Spec
                      </h2>
                      <div className="grid grid-cols-3 gap-2 tabular-nums">
                        <div className="rounded border border-border-subtle bg-canvas px-3 py-2">
                          <div className="text-[11px] text-sand-muted">Key</div>
                          <div className="font-code text-sand-primary">{blenderSpec.lighting_plan.key_kelvin}K</div>
                        </div>
                        <div className="rounded border border-border-subtle bg-canvas px-3 py-2">
                          <div className="text-[11px] text-sand-muted">Fill</div>
                          <div className="font-code text-sand-primary">{blenderSpec.lighting_plan.fill_kelvin}K</div>
                        </div>
                        <div className="rounded border border-border-subtle bg-canvas px-3 py-2">
                          <div className="text-[11px] text-sand-muted">Rim</div>
                          <div className="font-code text-sand-primary">{blenderSpec.lighting_plan.rim_kelvin}K</div>
                        </div>
                      </div>
                      <p className="text-sand-secondary tabular-nums">
                        Time: {blenderSpec.lighting_plan.time_of_day.replace(/_/g, ' ')} · Sun elevation {blenderSpec.lighting_plan.sun_elevation_deg}° · Azimuth {blenderSpec.lighting_plan.sun_azimuth_deg}° · Volumetrics {blenderSpec.lighting_plan.volumetric_scatter_density}
                      </p>
                      <p className="text-sand-secondary">
                        Crowd: <span className="font-code text-gold">{blenderSpec.crowd_spec.density}</span> ({blenderSpec.crowd_spec.estimated_agents} agents) — {blenderSpec.crowd_spec.choreography_note}
                      </p>
                    </div>
                  </div>

                  {/* Materials & Bound Skills */}
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                    <div className="lg:col-span-7 rounded-lg border border-border-subtle bg-surface p-5 space-y-3">
                      <h2 className="font-editorial text-xl font-semibold text-sand-primary">
                        PBR Materials & Weathering ({blenderSpec.materials.length})
                      </h2>
                      <div className="divide-y divide-border-subtle text-xs">
                        {blenderSpec.materials.map((mat) => (
                          <div key={mat.material_id} className="py-2.5 first:pt-1 last:pb-0 space-y-0.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-medium text-sand-primary">{mat.surface}</span>
                              <span className="font-code text-[11px] text-sand-muted tabular-nums">
                                {mat.material_id} · Rough {mat.roughness_range[0]}–{mat.roughness_range[1]}
                              </span>
                            </div>
                            <p className="text-sand-secondary">{mat.weathering_notes}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="lg:col-span-5 rounded-lg border border-border-subtle bg-surface p-5 space-y-3 text-xs">
                      <h2 className="font-editorial text-xl font-semibold text-sand-primary">
                        Bound Skills (MovieLook & Realism)
                      </h2>
                      <div className="space-y-2">
                        <div className="text-sand-muted">MovieLook ({blenderSpec.bound_skill_ids.movielook.length})</div>
                        <p className="font-code text-[11px] text-gold leading-relaxed">
                          {blenderSpec.bound_skill_ids.movielook.join(' · ')}
                        </p>
                      </div>
                      <div className="space-y-2 pt-2 border-t border-border-subtle">
                        <div className="text-sand-muted">Advanced Realism ({blenderSpec.bound_skill_ids.realism.length})</div>
                        <p className="font-code text-[11px] text-teal-text leading-relaxed">
                          {blenderSpec.bound_skill_ids.realism.join(' · ')}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Tab 5: Render Queue & External Adapters (Phase 05) */}
          {activeTab === 'render' && (
            <div className="space-y-4">
              <div className="rounded-lg border border-gold/30 bg-gold-soft/40 px-4 py-3 text-xs text-sand-primary leading-relaxed">
                <span className="font-semibold text-gold">Control Plane honesty:</span>{' '}
                {RENDER_HONEST_NOTICE}
              </div>

              {/* Queue Job Form */}
              <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-editorial text-xl font-semibold text-sand-primary">
                    Queue Allowlisted Render Job
                  </h2>
                  <span className="font-code text-[11px] text-sand-muted">
                    shell: false · --disable-autoexec · HMAC-SHA256 webhooks
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
                  <label className="space-y-1">
                    <span className="text-sand-muted">Allowlisted operation</span>
                    <select
                      aria-label="Allowlisted render operation"
                      value={renderOp}
                      onChange={(e) => {
                        setRenderOp(e.target.value as AllowlistedRenderOperation);
                        setPaidAdapterApproved(false);
                      }}
                      className="w-full rounded-md border border-border-subtle bg-canvas px-2.5 py-2 text-sand-primary font-code focus:border-gold"
                    >
                      {ALLOWLISTED_RENDER_OPERATIONS.map((op) => (
                        <option key={op} value={op}>
                          {op}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="text-sand-muted">Idempotency key (optional)</span>
                    <input
                      type="text"
                      value={renderIdempotencyKey}
                      onChange={(e) => setRenderIdempotencyKey(e.target.value)}
                      placeholder="e.g. ep01-scene01-v1"
                      className="w-full rounded-md border border-border-subtle bg-canvas px-2.5 py-2 text-sand-primary placeholder:text-sand-muted focus:border-gold"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-sand-muted">Webhook callback URL (HTTPS only)</span>
                    <input
                      type="url"
                      value={renderWebhookUrl}
                      onChange={(e) => setRenderWebhookUrl(e.target.value)}
                      placeholder="https://agent.example.com/hook"
                      className="w-full rounded-md border border-border-subtle bg-canvas px-2.5 py-2 text-sand-primary placeholder:text-sand-muted focus:border-gold"
                    />
                  </label>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1 text-xs">
                    {selectedAdapter && (
                      <p className="text-sand-secondary">
                        Target adapter: <span className="font-code text-sand-primary">{selectedAdapter.adapter_id}</span>
                        {' · '}
                        {selectedAdapter.capabilities.requires_paid_api
                          ? 'Optional paid external API'
                          : 'Free open-source / local'}
                      </p>
                    )}
                    {selectedAdapter?.capabilities.requires_paid_api && (
                      <label className="inline-flex items-center gap-2 text-gold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={paidAdapterApproved}
                          onChange={(e) => setPaidAdapterApproved(e.target.checked)}
                          className="accent-gold"
                        />
                        Approve external paid API job submission
                      </label>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleQueueRenderJob}
                    className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 rounded-md bg-gold px-4 py-2 text-xs font-semibold text-[#14130f] transition-colors hover:bg-gold-hover"
                  >
                    <Server className="h-3.5 w-3.5" />
                    Queue Render Job
                  </button>
                </div>
              </div>

              {/* Queued Jobs Table */}
              <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-3">
                <h2 className="font-editorial text-xl font-semibold text-sand-primary">
                  Queued Jobs ({renderJobs.length})
                </h2>
                {renderJobs.length === 0 ? (
                  <p className="text-xs text-sand-muted">
                    No render jobs queued yet. Select an allowlisted operation above to test idempotent Control Plane queuing.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-border-subtle text-sand-muted">
                          <th className="py-2 pr-3 font-medium">Job ID</th>
                          <th className="py-2 pr-3 font-medium">Operation</th>
                          <th className="py-2 pr-3 font-medium">Adapter</th>
                          <th className="py-2 pr-3 font-medium">Status</th>
                          <th className="py-2 pr-3 font-medium">Format</th>
                          <th className="py-2 pr-3 font-medium">Output Bytes</th>
                          <th className="py-2 text-right font-medium">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-subtle">
                        {renderJobs.map((job) => (
                          <tr key={job.job_id}>
                            <td className="py-2.5 pr-3 font-code text-gold whitespace-nowrap">{job.job_id}</td>
                            <td className="py-2.5 pr-3 font-code text-sand-primary whitespace-nowrap">{job.operation}</td>
                            <td className="py-2.5 pr-3 font-code text-sand-secondary whitespace-nowrap">{job.adapter_id}</td>
                            <td className={`py-2.5 pr-3 font-code whitespace-nowrap ${
                              job.status === 'CANCELLED' ? 'text-danger' : 'text-teal-text'
                            }`}>
                              {job.status}
                            </td>
                            <td className="py-2.5 pr-3 text-sand-secondary tabular-nums whitespace-nowrap">{job.output_format}</td>
                            <td className="py-2.5 pr-3 text-sand-muted whitespace-nowrap">None (not rendered)</td>
                            <td className="py-2.5 text-right whitespace-nowrap">
                              {job.status !== 'CANCELLED' && job.status !== 'COMPLETED' ? (
                                <button
                                  type="button"
                                  onClick={() => handleCancelLocalRenderJob(job.job_id)}
                                  className="rounded border border-border-subtle px-2.5 py-1 text-[11px] text-sand-secondary hover:border-danger/60 hover:text-danger"
                                >
                                  Cancel
                                </button>
                              ) : (
                                <span className="text-[11px] text-sand-muted">—</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Adapter Registry */}
              <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-3">
                <h2 className="font-editorial text-xl font-semibold text-sand-primary">
                  External Render Adapters ({renderAdapters.length})
                </h2>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                  {renderAdapters.map((adapter) => (
                    <div
                      key={adapter.adapter_id}
                      className="rounded-md border border-border-subtle bg-canvas p-4 space-y-1.5 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-medium text-sand-primary leading-snug">{adapter.display_name}</span>
                        <span className="font-code text-[10px] text-sand-muted shrink-0">
                          {adapter.health.status}
                        </span>
                      </div>
                      <p className="font-code text-[11px] text-gold">{adapter.adapter_id}</p>
                      <p className="text-sand-secondary leading-relaxed">{adapter.health.message}</p>
                      <p className="text-[11px] text-sand-muted">
                        {adapter.capabilities.requires_paid_api ? 'Optional paid BYOK' : 'Free open-source'}
                        {adapter.capabilities.requires_local_gpu ? ' · Local GPU' : ''}
                        {' · '}
                        {adapter.capabilities.supported_operations.length} op(s)
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Tab 6: Post Production & Delivery Pipeline (Phase 06) */}
          {activeTab === 'delivery' && postPackage && (
            <div className="space-y-4">
              <div className="rounded-lg border border-gold/30 bg-gold-soft/40 px-4 py-3 text-xs text-sand-primary leading-relaxed">
                <span className="font-semibold text-gold">Post-production honesty:</span>{' '}
                {POST_PRODUCTION_HONEST_NOTICE}
              </div>

              {/* Assembly Controls */}
              <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-editorial text-xl font-semibold text-sand-primary">
                    Assembly & Delivery Settings
                  </h2>
                  <span className="font-code text-[11px] text-sand-muted">
                    {postPackage.package_id} · schema v{postPackage.schema_version} · {postPackage.preview_spec_only ? 'spec_only preview' : 'executable'}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-12 text-xs">
                  <div className="md:col-span-5 space-y-2">
                    <span className="block text-sand-muted">Target delivery formats</span>
                    <div className="flex flex-wrap items-center gap-2">
                      {(
                        [
                          { id: '16:9', label: '16:9 Master' },
                          { id: '9:16', label: '9:16 Reel' },
                          { id: '1:1', label: '1:1 Square' },
                        ] as Array<{ id: OutputFormat; label: string }>
                      ).map((opt) => {
                        const checked = deliveryFormats.includes(opt.id);
                        return (
                          <label
                            key={opt.id}
                            className={`inline-flex items-center gap-2 rounded-md border px-3 py-2 cursor-pointer transition-colors ${
                              checked
                                ? 'border-gold/60 bg-gold-soft/40 text-sand-primary'
                                : 'border-border-subtle bg-canvas text-sand-secondary hover:text-sand-primary'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => handleToggleDeliveryFormat(opt.id)}
                              className="accent-gold"
                            />
                            <span className="whitespace-nowrap">{opt.label}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <div className="md:col-span-3 space-y-2">
                    <label htmlFor="ms-delivery-lufs" className="block text-sand-muted">
                      Loudness target
                    </label>
                    <select
                      id="ms-delivery-lufs"
                      value={deliveryLufs}
                      onChange={(e) => setDeliveryLufs(Number(e.target.value) === -14 ? -14 : -16)}
                      className="w-full rounded-md border border-border-subtle bg-canvas px-3 py-2 text-sand-primary focus:border-gold tabular-nums"
                    >
                      <option value={-14}>-14 LUFS (Streaming)</option>
                      <option value={-16}>-16 LUFS (Podcast)</option>
                    </select>
                  </div>

                  <div className="md:col-span-4 space-y-2">
                    <span className="block text-sand-muted">Optional assembly steps</span>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1">
                      <label className="inline-flex items-center gap-1.5 text-sand-secondary cursor-pointer">
                        <input
                          type="checkbox"
                          checked={burnSubtitles}
                          onChange={(e) => setBurnSubtitles(e.target.checked)}
                          className="accent-gold"
                        />
                        Burn subtitles
                      </label>
                      <label className="inline-flex items-center gap-1.5 text-sand-secondary cursor-pointer">
                        <input
                          type="checkbox"
                          checked={extractWaveform}
                          onChange={(e) => setExtractWaveform(e.target.checked)}
                          className="accent-gold"
                        />
                        Extract waveform
                      </label>
                      <label className="inline-flex items-center gap-1.5 text-sand-secondary cursor-pointer">
                        <input
                          type="checkbox"
                          checked={generateThumbnail}
                          onChange={(e) => setGenerateThumbnail(e.target.checked)}
                          className="accent-gold"
                        />
                        Generate thumbnail
                      </label>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-border-subtle pt-4">
                  <p className="text-xs text-sand-muted tabular-nums">
                    Upstream refs: {postPackage.upstream_summary.video_clips_count} video clip(s) · {postPackage.upstream_summary.audio_assets_count} audio stem(s) · {postPackage.upstream_summary.rejected_asset_ids.length} unverified (prompt_only / spec_only)
                  </p>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleTestUpstreamGate}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-danger/50 bg-danger-soft px-3.5 py-2 text-xs font-medium text-sand-primary transition-colors hover:border-danger"
                    >
                      <ShieldAlert className="h-3.5 w-3.5 text-danger" />
                      Test Upstream Gate
                    </button>
                    <button
                      type="button"
                      onClick={handleExportAssemblyManifest}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-gold px-4 py-2 text-xs font-semibold text-[#14130f] transition-colors hover:bg-gold-hover"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Export Assembly JSON
                    </button>
                  </div>
                </div>

                {gateCheckError && (
                  <div
                    role="alert"
                    className="rounded-md border border-danger/60 bg-danger-soft px-4 py-3 text-xs text-sand-primary space-y-1"
                  >
                    <div className="font-semibold text-danger">
                      Executable Assembly Blocked (Honesty Gate Active)
                    </div>
                    <p className="text-sand-secondary font-code text-[11px] leading-relaxed break-words">
                      {gateCheckError}
                    </p>
                  </div>
                )}
              </div>

              {/* Ordered Allowlisted FFmpeg Assembly Pipeline */}
              <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-editorial text-xl font-semibold text-sand-primary">
                    Ordered FFmpeg Assembly Pipeline ({postPackage.assembly_steps.length} steps)
                  </h2>
                  <span className="font-code text-[11px] text-sand-muted">
                    allowlisted operations only · zero shell strings
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-border-subtle text-sand-muted">
                        <th className="py-2 pr-3 font-medium">Step</th>
                        <th className="py-2 pr-3 font-medium">Operation</th>
                        <th className="py-2 pr-3 font-medium">Adapter</th>
                        <th className="py-2 pr-3 font-medium">Summary</th>
                        <th className="py-2 font-medium">State</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle">
                      {postPackage.assembly_steps.map((step) => (
                        <tr key={step.step_id}>
                          <td className="py-2.5 pr-3 font-code text-gold whitespace-nowrap tabular-nums">
                            {step.step_id}
                          </td>
                          <td className="py-2.5 pr-3 font-code text-sand-primary whitespace-nowrap">
                            {step.operation}
                          </td>
                          <td className="py-2.5 pr-3 font-code text-sand-secondary whitespace-nowrap">
                            {step.adapter_id}
                          </td>
                          <td className="py-2.5 pr-3 text-sand-secondary min-w-[240px]">
                            {step.summary}
                          </td>
                          <td className="py-2.5 font-code text-sand-muted whitespace-nowrap">
                            {step.execution_state}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Multi-Aspect Delivery Matrix */}
              <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-3">
                <h2 className="font-editorial text-xl font-semibold text-sand-primary">
                  Multi-Aspect Delivery Matrix ({postPackage.delivery_matrix.length})
                </h2>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {postPackage.delivery_matrix.map((target) => (
                    <div
                      key={target.format}
                      className="rounded-md border border-border-subtle bg-canvas p-4 space-y-2 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-medium text-sand-primary leading-snug">{target.label}</span>
                        <span className="font-code text-[11px] text-gold tabular-nums shrink-0">
                          {target.format}
                        </span>
                      </div>
                      <dl className="space-y-1 text-[11px] tabular-nums">
                        <div className="flex items-center justify-between gap-2">
                          <dt className="text-sand-muted">Resolution</dt>
                          <dd className="font-code text-sand-primary">
                            {target.width_px}×{target.height_px} · {target.fps} fps
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <dt className="text-sand-muted">Video</dt>
                          <dd className="font-code text-sand-secondary">
                            H.264 · {target.target_video_bitrate_kbps} kbps
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <dt className="text-sand-muted">Audio</dt>
                          <dd className="font-code text-sand-secondary">
                            AAC {target.audio_bitrate_kbps} kbps · 48 kHz
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <dt className="text-sand-muted">Loudness</dt>
                          <dd className="font-code text-sand-primary">
                            {target.target_lufs} LUFS / {target.true_peak_dbtp.toFixed(1)} dBTP
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-1 border-t border-border-subtle">
                          <dt className="text-sand-muted">Status</dt>
                          <dd className="font-code text-sand-muted">{target.execution_state}</dd>
                        </div>
                      </dl>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Tab 7: End-to-End Quality Control Gates (Phase 07) */}
          {activeTab === 'qc' && qcReport && (
            <div className="space-y-4">
              <div className="rounded-lg border border-gold/30 bg-gold-soft/40 px-4 py-3 text-xs text-sand-primary leading-relaxed">
                <span className="font-semibold text-gold">QC Gate honesty:</span>{' '}
                {QC_GATE_HONEST_NOTICE}
              </div>

              {/* Gate Controls & Verdict */}
              <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-editorial text-xl font-semibold text-sand-primary">
                    Automated Quality Control Gate
                  </h2>
                  <span className="font-code text-[11px] text-sand-muted">
                    {qcReport.gate_id} · schema v{qcReport.schema_version}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-12 text-xs">
                  <div className="md:col-span-5 space-y-2">
                    <span className="block text-sand-muted">Gate lifecycle stage</span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 rounded-md bg-canvas p-1 border border-border-subtle">
                      {(
                        [
                          { id: 'VALIDATING', label: 'Pre-Render (VALIDATING)' },
                          { id: 'QUALITY_CHECK', label: 'Post-Render (QUALITY_CHECK)' },
                        ] as Array<{ id: QcGateStage; label: string }>
                      ).map((opt) => {
                        const active = qcStage === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setQcStage(opt.id)}
                            className={`whitespace-nowrap rounded px-2.5 py-2 text-[11px] font-medium transition-colors ${
                              active
                                ? 'bg-gold text-[#14130f]'
                                : 'text-sand-secondary hover:text-sand-primary hover:bg-surface-hover'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="md:col-span-4 space-y-2">
                    <label className="inline-flex items-center gap-2 text-sand-secondary cursor-pointer">
                      <input
                        type="checkbox"
                        checked={qcIncludeAudioMetrics}
                        onChange={(e) => setQcIncludeAudioMetrics(e.target.checked)}
                        className="accent-gold"
                      />
                      Supply measured FFmpeg loudnorm probe
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        step="0.1"
                        aria-label="Measured integrated LUFS"
                        disabled={!qcIncludeAudioMetrics}
                        value={qcMeasuredLufs}
                        onChange={(e) => setQcMeasuredLufs(e.target.value)}
                        placeholder="-16.0 LUFS"
                        className="w-full rounded-md border border-border-subtle bg-canvas px-2.5 py-1.5 text-sand-primary tabular-nums disabled:opacity-50"
                      />
                      <input
                        type="number"
                        step="0.1"
                        aria-label="Measured true peak dBTP"
                        disabled={!qcIncludeAudioMetrics}
                        value={qcMeasuredPeak}
                        onChange={(e) => setQcMeasuredPeak(e.target.value)}
                        placeholder="-1.4 dBTP"
                        className="w-full rounded-md border border-border-subtle bg-canvas px-2.5 py-1.5 text-sand-primary tabular-nums disabled:opacity-50"
                      />
                    </div>
                  </div>

                  <div className="md:col-span-3 flex items-end justify-start md:justify-end">
                    <button
                      type="button"
                      onClick={handleExportQcReport}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-gold px-4 py-2 text-xs font-semibold text-[#14130f] transition-colors hover:bg-gold-hover"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Export QC JSON
                    </button>
                  </div>
                </div>

                {/* Score Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-border-subtle">
                  <div className="rounded-md border border-border-subtle bg-canvas px-3.5 py-2.5">
                    <div className="text-[11px] text-sand-muted">Overall Verdict</div>
                    <div
                      className={`mt-0.5 text-sm font-semibold font-code ${
                        qcReport.overall_status === 'BLOCKED'
                          ? 'text-danger'
                          : qcReport.overall_status === 'PASS_WITH_WARNINGS'
                            ? 'text-gold'
                            : 'text-teal-text'
                      }`}
                    >
                      {qcReport.overall_status}
                    </div>
                  </div>
                  <div className="rounded-md border border-border-subtle bg-canvas px-3.5 py-2.5">
                    <div className="text-[11px] text-sand-muted">Readiness Score</div>
                    <div className="mt-0.5 text-sm font-semibold text-sand-primary tabular-nums">
                      {qcReport.score_0_to_100} / 100
                    </div>
                  </div>
                  <div className="rounded-md border border-border-subtle bg-canvas px-3.5 py-2.5">
                    <div className="text-[11px] text-sand-muted">Checks (Pass / Warn / Block)</div>
                    <div className="mt-0.5 text-sm font-semibold text-sand-primary tabular-nums">
                      {qcReport.summary.passed} / {qcReport.summary.warnings} / {qcReport.summary.failed + qcReport.summary.blocked}
                    </div>
                  </div>
                  <div className="rounded-md border border-border-subtle bg-canvas px-3.5 py-2.5">
                    <div className="text-[11px] text-sand-muted">Gate Advance</div>
                    <div className="mt-0.5 text-xs font-code text-sand-secondary">
                      {qcStage === 'VALIDATING'
                        ? qcReport.can_advance_to_render
                          ? 'RENDER: ALLOWED'
                          : 'RENDER: BLOCKED'
                        : qcReport.can_advance_to_completed
                          ? 'COMPLETED: ALLOWED'
                          : 'COMPLETED: BLOCKED'}
                    </div>
                  </div>
                </div>

                {qcReport.blocking_reasons.length > 0 && (
                  <div
                    role="alert"
                    className="rounded-md border border-danger/60 bg-danger-soft px-4 py-3 text-xs text-sand-primary space-y-1"
                  >
                    <div className="font-semibold text-danger">
                      Hard Block Active ({qcReport.blocking_reasons.length})
                    </div>
                    <ul className="list-disc pl-4 space-y-0.5 text-sand-secondary text-[11px] leading-relaxed">
                      {qcReport.blocking_reasons.map((reason, idx) => (
                        <li key={idx}>{reason}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Automated Check Matrix */}
              <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-3">
                <h2 className="font-editorial text-xl font-semibold text-sand-primary">
                  Gate Check Matrix ({qcReport.checks.length})
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-border-subtle text-sand-muted">
                        <th className="py-2 pr-3 font-medium">ID</th>
                        <th className="py-2 pr-3 font-medium">Category</th>
                        <th className="py-2 pr-3 font-medium">Check</th>
                        <th className="py-2 pr-3 font-medium">Status</th>
                        <th className="py-2 font-medium">Findings</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle">
                      {qcReport.checks.map((chk) => (
                        <tr key={chk.check_id}>
                          <td className="py-2.5 pr-3 font-code text-gold whitespace-nowrap tabular-nums">
                            {chk.check_id}
                          </td>
                          <td className="py-2.5 pr-3 font-code text-sand-muted whitespace-nowrap">
                            {chk.category}
                          </td>
                          <td className="py-2.5 pr-3 text-sand-primary whitespace-nowrap">
                            {chk.label}
                          </td>
                          <td
                            className={`py-2.5 pr-3 font-code whitespace-nowrap uppercase ${
                              chk.status === 'fail' || chk.status === 'blocked'
                                ? 'text-danger'
                                : chk.status === 'warn'
                                  ? 'text-gold'
                                  : 'text-teal-text'
                            }`}
                          >
                            {chk.status}
                          </td>
                          <td className="py-2.5 text-sand-secondary min-w-[260px]">
                            {chk.message}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {qcReport.recommended_fixes.length > 0 && (
                <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-2.5">
                  <h2 className="font-editorial text-xl font-semibold text-sand-primary">
                    Recommended Remediations ({qcReport.recommended_fixes.length})
                  </h2>
                  <ul className="list-disc pl-5 space-y-1 text-xs text-sand-secondary leading-relaxed">
                    {qcReport.recommended_fixes.map((fix, idx) => (
                      <li key={idx}>{fix}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Tab 8: Bibles & Audio */}
          {activeTab === 'bibles' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-3">
                <h2 className="font-editorial text-xl font-semibold text-sand-primary">
                  Character Bible ({blueprint.characters.length})
                </h2>
                <div className="divide-y divide-border-subtle">
                  {blueprint.characters.map((ch) => (
                    <div key={ch.character_id} className="py-3 space-y-1 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-sand-primary">{ch.name}</span>
                        <span className="text-sand-muted font-code">{ch.character_id}</span>
                      </div>
                      <p className="text-sand-secondary">{ch.appearance_summary}</p>
                      <p className="text-sand-muted">Costume: {ch.costume_rules.join('; ')}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-3">
                <h2 className="font-editorial text-xl font-semibold text-sand-primary">
                  Environment Bible ({blueprint.environments.length})
                </h2>
                <div className="divide-y divide-border-subtle">
                  {blueprint.environments.map((env) => (
                    <div key={env.environment_id} className="py-3 space-y-1 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-sand-primary">{env.location_label}</span>
                        <span className="text-sand-muted font-code">{env.environment_id}</span>
                      </div>
                      <p className="text-sand-secondary">{env.architecture_notes.join('; ')}</p>
                      <p className="text-sand-muted">Lighting: {env.default_lighting}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-3 lg:col-span-2">
                <h2 className="font-editorial text-xl font-semibold text-sand-primary">
                  Audio Asset Specifications ({blueprint.audio_assets.length})
                </h2>
                <p className="text-[11px] text-sand-muted">
                  All audio assets remain <span className="font-code">spec_only</span> until voiced or synthesized by a verified adapter.
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-border-subtle text-sand-muted">
                        <th className="py-2 pr-3 font-medium">ID</th>
                        <th className="py-2 pr-3 font-medium">Scene</th>
                        <th className="py-2 pr-3 font-medium">Track</th>
                        <th className="py-2 pr-3 font-medium">Status</th>
                        <th className="py-2 text-right font-medium">Duration</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle">
                      {blueprint.audio_assets.map((asset) => (
                        <tr key={asset.audio_asset_id}>
                          <td className="py-2 pr-3 font-code text-sand-primary">{asset.audio_asset_id}</td>
                          <td className="py-2 pr-3 text-sand-secondary">{asset.scene_id}</td>
                          <td className="py-2 pr-3 text-sand-secondary">{asset.track_type}</td>
                          <td className="py-2 pr-3 text-sand-muted font-code">{asset.execution_state}</td>
                          <td className="py-2 text-right text-sand-primary tabular-nums">{asset.duration_sec}s</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Tab 4: Timeline */}
          {activeTab === 'timeline' && (
            <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-4">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="font-editorial text-xl font-semibold text-sand-primary">
                  Production Timeline ({blueprint.timeline.total_timecode})
                </h2>
                <div className="text-xs text-sand-muted tabular-nums">
                  {blueprint.timeline.color_and_audio_mastering.target_lufs} LUFS · {blueprint.timeline.color_and_audio_mastering.true_peak_dbtp} dBTP · {blueprint.timeline.fps} fps
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border-subtle text-sand-muted">
                      <th className="py-2 pr-3 font-medium">Track</th>
                      <th className="py-2 pr-3 font-medium">Start</th>
                      <th className="py-2 pr-3 font-medium">End</th>
                      <th className="py-2 pr-3 font-medium">Label</th>
                      <th className="py-2 font-medium">Transition</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {blueprint.timeline.entries.map((entry) => (
                      <tr key={entry.entry_id}>
                        <td className="py-2 pr-3 font-code text-sand-secondary">{entry.track}</td>
                        <td className="py-2 pr-3 font-code text-sand-primary tabular-nums">{entry.start_timecode}</td>
                        <td className="py-2 pr-3 font-code text-sand-primary tabular-nums">{entry.end_timecode}</td>
                        <td className="py-2 pr-3 text-sand-primary">{entry.label}</td>
                        <td className="py-2 text-sand-muted">{entry.transition_out}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
