import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildAudioMixSpecification,
  buildCinemaAudioPrompt,
  computeAudioTimelineSummary,
  detectModernInstrumentAnachronism,
  exportCinemaAudioPackageMarkdown,
  getCinemaAudioIntegrationWarnings,
} from './cinemaAudio';
import {
  SEED_AUDIO_MIX_PLANS,
  SEED_AUDIO_PLANS,
  SEED_CAMERA_PLANS,
  SEED_CINEMATIC_LOOKS,
  SEED_LENS_PRESETS,
  SEED_LIGHTING_PLANS,
  SEED_MUSIC_DIRECTIONS,
  SEED_SOUND_LIBRARY,
  SEED_VOICE_PROFILES,
} from '../db/cinemaAudioSeed';
import {
  SEED_PRODUCTION_PROJECTS,
  SEED_PRODUCTION_SCENES,
  SEED_SHOTS,
} from '../db/sceneBuilderSeed';
import { validateBackupJson } from './backupService';
import { soundLibraryAssetSchema } from '../validators/schemas';

test('seed includes all 6 lens presets and 8 cinematic looks', () => {
  assert.equal(SEED_LENS_PRESETS.length, 6);
  assert.deepEqual(
    SEED_LENS_PRESETS.map((l) => l.focalLengthMm),
    [14, 24, 35, 50, 85, 135]
  );
  assert.equal(SEED_CINEMATIC_LOOKS.length, 8);
});

test('detectModernInstrumentAnachronism flags modern instruments in pre-modern eras', () => {
  const warn = detectModernInstrumentAnachronism('Synthesizer pad and drum kit', 'Abbasid Caliphate', false);
  assert.ok(warn.flagged.includes('synthesizer'));
  assert.ok(warn.flagged.includes('drum kit'));
  assert.ok(warn.message.includes('Potential historical anachronism'));

  const artistic = detectModernInstrumentAnachronism('Piano underscore', 'Umayyad Caliphate', true);
  assert.ok(artistic.message.includes('Marked as artistic interpretation'));

  const periodSafe = detectModernInstrumentAnachronism('Solo acoustic oud', 'Abbasid Caliphate', true);
  assert.equal(periodSafe.flagged.length, 0);
});

test('computeAudioTimelineSummary computes span, silence total, and scene overruns', () => {
  const summary = computeAudioTimelineSummary(
    [
      ...SEED_AUDIO_PLANS,
      {
        ...SEED_AUDIO_PLANS[0],
        id: 'ap-silence',
        trackName: 'Reflective Silence',
        type: 'Silence',
        startPositionSec: 18,
        durationSec: 4,
      },
    ],
    { 'pscn-karkh-01': 20, 'pscn-karkh-02': 22 }
  );
  assert.equal(summary.silenceSec, 4);
  assert.equal(summary.totalSpanSec, 22);
  assert.ok(summary.overrunWarnings.some((w) => w.includes('Reflective Silence')));
});

test('getCinemaAudioIntegrationWarnings flags unlinked shots, missing audio/lighting, and unflagged anachronisms', () => {
  const warnings = getCinemaAudioIntegrationWarnings({
    scenes: SEED_PRODUCTION_SCENES,
    shots: SEED_SHOTS,
    cameraPlans: SEED_CAMERA_PLANS,
    lightingPlans: SEED_LIGHTING_PLANS,
    audioPlans: SEED_AUDIO_PLANS,
    voiceProfiles: SEED_VOICE_PROFILES,
    musicDirections: [
      {
        ...SEED_MUSIC_DIRECTIONS[0],
        id: 'mus-modern',
        title: 'Anachronistic Cue',
        instrumentation: 'Electric guitar solo',
        isArtisticInterpretation: false,
      },
    ],
    audioMixPlans: [],
  });
  assert.ok(warnings.some((w) => w.id.startsWith('missing-cam-')));
  assert.ok(warnings.some((w) => w.id === 'anachronism-music-mus-modern'));
  assert.ok(warnings.some((w) => w.id === 'missing-mix-plan'));
});

test('buildCinemaAudioPrompt generates all 8 prompt types without false-positive safeguard block', () => {
  const types = [
    'Cinematic camera shot',
    'Lighting setup',
    'Character movement',
    'Environmental movement',
    'Soundscape',
    'Voice direction',
    'Music direction',
    'Complete audiovisual scene',
  ] as const;

  for (const t of types) {
    const res = buildCinemaAudioPrompt(t, {
      project: SEED_PRODUCTION_PROJECTS[0],
      scene: SEED_PRODUCTION_SCENES[0],
      shot: SEED_SHOTS[0],
      cameraPlan: SEED_CAMERA_PLANS[0],
      lensPreset: SEED_LENS_PRESETS[1],
      lightingPlan: SEED_LIGHTING_PLANS[0],
      lookPreset: SEED_CINEMATIC_LOOKS[2],
      audioPlans: SEED_AUDIO_PLANS,
      voiceProfiles: SEED_VOICE_PROFILES,
      musicDirection: SEED_MUSIC_DIRECTIONS[0],
      audioMixPlan: SEED_AUDIO_MIX_PLANS[0],
    });
    assert.equal(res.safeguard.blocked, false, `Expected ${t} not to self-block`);
    assert.ok(res.prompt.includes(`Prompt Type: ${t}`));
    assert.ok(res.prompt.includes('No visual depiction of Prophet Muhammad ﷺ.'));
  }
});

test('buildAudioMixSpecification and exportCinemaAudioPackageMarkdown include required sections', () => {
  const spec = buildAudioMixSpecification(SEED_AUDIO_MIX_PLANS[0], SEED_AUDIO_PLANS, SEED_PRODUCTION_PROJECTS[0].title);
  assert.ok(spec.includes('Priority & Balance Targets'));
  assert.ok(spec.includes('Fades, Crossfades & Ducking'));

  const pkg = exportCinemaAudioPackageMarkdown({
    project: SEED_PRODUCTION_PROJECTS[0],
    scenes: SEED_PRODUCTION_SCENES,
    cameraPlans: SEED_CAMERA_PLANS,
    lensPresets: SEED_LENS_PRESETS,
    lightingPlans: SEED_LIGHTING_PLANS,
    cinematicLooks: SEED_CINEMATIC_LOOKS,
    audioPlans: SEED_AUDIO_PLANS,
    soundLibrary: SEED_SOUND_LIBRARY,
    voiceProfiles: SEED_VOICE_PROFILES,
    musicDirections: SEED_MUSIC_DIRECTIONS,
    audioMixPlans: SEED_AUDIO_MIX_PLANS,
  });
  assert.ok(pkg.includes('## Camera Plans'));
  assert.ok(pkg.includes('## Lens & Optical Presets'));
  assert.ok(pkg.includes('## Lighting Plans'));
  assert.ok(pkg.includes('## Audio Mix Plans'));
});

test('soundLibraryAssetSchema accepts local path or https URL and blocks javascript:/data:', () => {
  const base = SEED_SOUND_LIBRARY[0];
  assert.equal(soundLibraryAssetSchema.safeParse({ ...base, assetReference: 'audio/canal.wav' }).success, true);
  assert.equal(soundLibraryAssetSchema.safeParse({ ...base, assetReference: 'https://example.org/canal.ogg' }).success, true);
  assert.equal(soundLibraryAssetSchema.safeParse({ ...base, assetReference: 'javascript:alert(1)' }).success, false);
  assert.equal(soundLibraryAssetSchema.safeParse({ ...base, assetReference: 'data:audio/mp3;base64,AA==' }).success, false);
});

test('validateBackupJson remains backward-compatible with v1-v5 backups missing Phase 6 arrays', () => {
  const v5Backup = JSON.stringify({
    format: 'hiws-backup',
    schemaVersion: 5,
    exportedAt: '2026-12-27T00:00:00.000Z',
    data: {
      skills: [],
      skillVersions: [],
      periods: [],
      cities: [],
      historicalSources: [],
      claims: [],
      characters: [],
      environments: [],
      scenes: [],
      templates: [],
      assets: [],
      settings: [],
    },
  });
  const res = validateBackupJson(v5Backup);
  assert.equal(res.valid, true);
  assert.equal(res.summary?.cameraPlans, 0);
  assert.equal(res.summary?.lensPresets, 0);
});
