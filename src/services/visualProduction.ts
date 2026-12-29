/**
 * Pure, unit-testable domain helpers for Phase 4:
 * Historical Visual Production Studio.
 *
 * Strictly a planning & prompt-engineering engine:
 * - Does NOT generate images, 3D models, or finished videos.
 * - Enforces Islamic historical visual safeguards (never depict Prophet Muhammad ﷺ).
 * - Flags unsupported details and potential anachronisms honestly.
 * - Clearly distinguishes Visual Style from Historical Evidence Level.
 */

import type {
  ArchitectureProfileRecord,
  CharacterConsistencySheetRecord,
  CostumeProfileRecord,
  VisualCharacterProfileRecord,
  VisualEnvironmentProfileRecord,
  VisualEvidenceLevel,
  VisualPromptSections,
  VisualPromptType,
  VisualStylePresetRecord,
} from '../types/models';

export interface SafeguardCheckResult {
  blocked: boolean;
  level: 'ok' | 'warning' | 'blocked';
  message: string;
}

const PROPHETIC_PATTERNS: RegExp[] = [
  /\bprophet\s+muhamm?ad\b/i,
  /\bmuhamm?ad\s*ﷺ/i,
  /\b(?:pbuh|saw|s\.a\.w\.?)\b.{0,24}\b(?:face|portrait|depict|draw|appearance|body|eyes|beard|look like)\b/i,
  /\b(?:face|portrait|depict|draw|appearance|body|paint|render|illustration|turnaround|visuali[sz]e|concept art)\b.{0,40}\b(?:prophet\s+muhamm?ad|muhamm?ad|rasul\s*allah|rasulullah|holy\s+prophet|messenger\s+of\s+allah|nabi)\b/i,
  /\b(?:prophet\s+muhamm?ad|rasulullah|rasul\s*allah|holy\s+prophet|messenger\s+of\s+allah)\b.{0,40}\b(?:quote|said|face|portrait|depict|appearance|height|skin|beard|hair|eyes)\b/i,
  /\b(মুহাম্মদ\s*ﷺ|মহানবী|রাসূলুল্লাহ|নবী\s*মুহাম্মদ).{0,25}(ছবি|চেহারা|প্রতিকৃতি|অঙ্কন|উক্তি)/i,
];

const BUILT_IN_PROHIBITION_LINES: RegExp[] = [
  /\bno\s+visual\s+depiction\s+of\s+prophet\s+muhamm?ad\s*ﷺ?\.?/gi,
  /\bnever\s+visually\s+depict\s+prophet\s+muhamm?ad\s*ﷺ?\.?/gi,
  /\bdo\s+not\s+depict\s+prophet\s+muhamm?ad\s*ﷺ?\.?/gi,
  /\bdo\s+not\s+invent\s+(?:the\s+)?physical\s+appearance\s+or\s+fictional\s+quotes\s+of\s+prophet\s+muhamm?ad\s*ﷺ?\.?/gi,
];

/**
 * Checks user text against HIWS Islamic Historical Visual Safeguards.
 * Blocks requests attempting to visually depict, invent physical appearance for,
 * or attribute fictional quotations to Prophet Muhammad ﷺ.
 */
export function checkIslamicVisualSafeguard(text: string | undefined | null): SafeguardCheckResult {
  let input = (text ?? '').trim();
  if (!input) {
    return { blocked: false, level: 'ok', message: '' };
  }

  for (const safeLine of BUILT_IN_PROHIBITION_LINES) {
    input = input.replace(safeLine, '');
  }
  input = input.trim();
  if (!input) {
    return { blocked: false, level: 'ok', message: '' };
  }

  for (const pattern of PROPHETIC_PATTERNS) {
    if (pattern.test(input)) {
      return {
        blocked: true,
        level: 'blocked',
        message:
          'Islamic Visual Safeguard: HIWS never creates a visual depiction, invented physical appearance, or fictional quotation attributed to Prophet Muhammad ﷺ. Use architectural, landscape, atmospheric, or anonymous contemporary background perspectives instead.',
      };
    }
  }

  if (/\b(?:sahaba|companion|caliph|imam|scholar|prophet|historical figure)\b/i.test(input)) {
    return {
      blocked: false,
      level: 'warning',
      message:
        'Historical Representation Note: Distinguish verified portrait evidence from imagined appearance. Clearly label visual reconstructions as Artistic interpretation.',
    };
  }

  return { blocked: false, level: 'ok', message: '' };
}

const MODERN_ANACHRONISM_TERMS = [
  'zipper',
  'denim',
  'jeans',
  'plastic',
  'polyester',
  'nylon',
  'sneaker',
  'sunglasses',
  'skyscraper',
  'reinforced concrete',
  'neon',
  'led light',
  'electric bulb',
  'asphalt',
  'power line',
  'steel frame',
  'glass curtain wall',
  'digital screen',
  'modern suit',
  'wristwatch',
];

/**
 * Evaluates a visual profile for unsupported details, missing source links,
 * and common modern anachronism keywords.
 */
export function getVisualAccuracyWarnings(input: {
  evidenceLevel: VisualEvidenceLevel;
  periodLabel?: string;
  regionOrGeography?: string;
  sourceIds?: string[];
  textToScan?: string;
  hasUncitedPortrait?: boolean;
}): string[] {
  const warnings: string[] = [];

  if (input.evidenceLevel === 'Unknown') {
    warnings.push('Evidence Level is Unknown — verify period details before using in production.');
  }
  if (input.evidenceLevel === 'Artistic interpretation') {
    warnings.push('Labeled as Artistic interpretation — do not present visual choices as established historical fact.');
  }
  if (!input.periodLabel?.trim()) {
    warnings.push('Historical period is missing — anachronism checks cannot be anchored.');
  }
  if (!input.regionOrGeography?.trim()) {
    warnings.push('Region / geography is missing — material and architectural conventions vary sharply by region.');
  }
  if ((input.evidenceLevel === 'Directly documented' || input.evidenceLevel === 'Supported by multiple sources') && (!input.sourceIds || input.sourceIds.length === 0)) {
    warnings.push('High evidence level selected without any linked Phase 3 Historical Source — link at least one source.');
  }
  if (input.hasUncitedPortrait) {
    warnings.push('Historical figure appearance must separate verified portrait evidence from imagined reconstruction.');
  }

  const scan = (input.textToScan ?? '').toLowerCase();
  const hits = MODERN_ANACHRONISM_TERMS.filter((term) => scan.includes(term));
  if (hits.length > 0) {
    warnings.push(`Potential modern anachronism keyword(s) detected: ${hits.join(', ')}. Clearly label as Artistic interpretation or remove.`);
  }

  return warnings;
}

export interface BuildPromptParams {
  promptType: VisualPromptType;
  character?: VisualCharacterProfileRecord;
  costume?: CostumeProfileRecord;
  architecture?: ArchitectureProfileRecord;
  environment?: VisualEnvironmentProfileRecord;
  style?: VisualStylePresetRecord;
  evidenceLevel: VisualEvidenceLevel;
  customSubject?: string;
}

/**
 * Generates structured 11-section visual prompt specs tailored to the chosen prompt type,
 * linked profiles, and visual style preset while keeping Visual Style strictly separate
 * from Historical Evidence Level.
 */
export function buildStructuredVisualPrompt(params: BuildPromptParams): {
  sections: VisualPromptSections;
  compiledText: string;
  safeguard: SafeguardCheckResult;
} {
  const { promptType, character, costume, architecture, environment, style, evidenceLevel, customSubject } = params;

  const subjectParts: string[] = [];
  if (customSubject?.trim()) subjectParts.push(customSubject.trim());
  if (character) subjectParts.push(`${character.name} (${character.role}, ${character.ageRange || 'unspecified age'})`);
  if (costume && !character) subjectParts.push(`${costume.name} (${costume.socialContext || 'historical dress'})`);
  if (architecture) subjectParts.push(`${architecture.name} (${architecture.buildingType})`);
  if (environment && !architecture) subjectParts.push(`${environment.name} (${environment.environmentKind})`);
  const subject = subjectParts.length > 0 ? subjectParts.join(' — ') : `${promptType} specification (add linked profile or custom subject)`;

  const periodStr = character?.periodLabel || costume?.periodLabel || architecture?.periodLabel || environment?.periodLabel || 'Period not yet specified';
  const regionStr = character?.region || costume?.region || architecture?.region || environment?.geography || 'Region not yet specified';
  const historicalContext = `Historical Era: ${periodStr}. Region: ${regionStr}. Evidence Level: ${evidenceLevel} (distinct from chosen visual rendering style: ${style?.name ?? 'Default'}).`;

  const physicalParts: string[] = [];
  if (character) {
    if (promptType === 'Character turnaround') {
      physicalParts.push(
        `Front view: ${character.frontView || character.generalAppearance}`,
        `Side view: ${character.sideView || 'Consistent profile silhouette'}`,
        `Back view: ${character.backView || 'Consistent rear drapery and gear'}`,
        `Full body: ${character.fullBody || character.bodyProportions}`
      );
    } else {
      if (character.generalAppearance) physicalParts.push(character.generalAppearance);
      if (character.facialStructure) physicalParts.push(`Facial structure: ${character.facialStructure}`);
      if (character.hairAndBeard) physicalParts.push(`Hair/Beard: ${character.hairAndBeard}`);
      if (character.posture) physicalParts.push(`Posture: ${character.posture}`);
      if (character.expressions) physicalParts.push(`Expression: ${character.expressions}`);
      if (character.accessories) physicalParts.push(`Accessories: ${character.accessories}`);
    }
  }
  if (architecture) {
    if (architecture.structuralFeatures) physicalParts.push(`Structure: ${architecture.structuralFeatures}`);
    if (architecture.roofDesign) physicalParts.push(`Roof: ${architecture.roofDesign}`);
    if (architecture.doorsAndWindows) physicalParts.push(`Openings: ${architecture.doorsAndWindows}`);
    if (architecture.decorativeElements) physicalParts.push(`Decoration: ${architecture.decorativeElements}`);
  }
  const physicalDetails = physicalParts.filter(Boolean).join('. ') || 'Specify period-accurate silhouette, proportions, and human-scale details.';

  const materialParts: string[] = [];
  if (costume) {
    materialParts.push(`Costume: ${[costume.material, costume.fabric, costume.color, costume.garmentLayers, costume.headwear, costume.footwear].filter(Boolean).join(', ')}`);
  }
  if (architecture?.materials) materialParts.push(`Architecture: ${architecture.materials}`);
  if (character?.colorPalette) materialParts.push(`Palette: ${character.colorPalette}`);
  const materials = materialParts.filter(Boolean).join('. ') || 'Use matte, period-authentic natural materials (linen, wool, cotton, timber, mud-brick, cut stone, gypsum plaster).';

  const lighting =
    environment?.timeOfDay || architecture?.lighting || style?.lightingBias
      ? [environment?.timeOfDay, environment?.weather, architecture?.lighting, style?.lightingBias].filter(Boolean).join('; ')
      : 'Natural diffused daylight or warm oil-lamp/firelight appropriate to the era.';

  const cameraByType: Record<VisualPromptType, string> = {
    'Character concept art': 'Medium full-body shot, 50mm equivalent lens, eye-level respectful framing.',
    'Character turnaround': 'Orthographic neutral studio turnaround (front, side, back), flat even lighting, consistent scale.',
    'Costume visualization': 'Three-quarter full-length fashion plate angle, crisp textile weave readability.',
    'Architecture reconstruction': 'Wide architectural perspective, 24mm equivalent lens, corrected verticals.',
    'City environment': 'Elevated establishing shot showing urban fabric, streets, and surrounding topography.',
    'Interior environment': 'Natural wide interior frame, 28mm equivalent lens, highlighting courtyard light shafts.',
    Landscape: 'Cinematic wide horizon shot, 35mm equivalent lens, layered foreground-midground-background depth.',
    'Historical street': 'Eye-level slow dolly/tracking lane composition receding into shade.',
    '2.5D scene': 'Layered parallax framing (sky, distant massing, hero architecture, midground figures, foreground frame).',
    'Realistic 3D environment': 'Physically grounded spatial framing with accurate bounce light and material roughness.',
  };

  const camera = [cameraByType[promptType], style?.cameraBias].filter(Boolean).join(' ');
  const composition = promptType === 'Character turnaround'
    ? 'Clean horizontal sheet alignment against muted neutral parchment backdrop.'
    : 'Balanced documentary framing with clear focal hierarchy, breathing room, and dignified historical scale.';

  const artDirection = style
    ? `${style.name}: ${style.artDirection} ${style.renderingGuidance}`.trim()
    : 'Restrained historical documentary realism — clearly distinct from historical evidence classification.';

  const envParts: string[] = [];
  if (environment) {
    envParts.push(
      `${environment.environmentKind} in ${environment.geography}`,
      environment.terrain && `Terrain: ${environment.terrain}`,
      environment.vegetation && `Vegetation: ${environment.vegetation}`,
      environment.waterSources && `Water: ${environment.waterSources}`,
      environment.streets && `Streets: ${environment.streets}`,
      environment.buildings && `Buildings: ${environment.buildings}`,
      environment.atmosphere && `Atmosphere: ${environment.atmosphere}`
    );
  }
  const environmentText = envParts.filter(Boolean).join('. ') || 'Environment setting consistent with stated period and geography.';

  const qualityRequirements = 'Sharp period textile and masonry texture fidelity, physically plausible wear and patina, coherent historical scale, respectful representation.';
  const negativeConstraints = [
    'No visual depiction of Prophet Muhammad ﷺ.',
    'No modern buildings, asphalt, vehicles, power lines, plastic, zippers, denim, sunglasses, LED/neon lighting, or synthetic glossy materials.',
    'No mixing distinct centuries or dynasties (e.g. Ottoman domes in 7th-century Hijaz or Nasrid stucco in 10th-century Córdoba).',
    style?.negativeConstraints || '',
  ]
    .filter(Boolean)
    .join(' ');

  const sections: VisualPromptSections = {
    subject,
    historicalContext,
    physicalDetails,
    materials,
    lighting,
    camera,
    composition,
    artDirection,
    environment: environmentText,
    qualityRequirements,
    negativeConstraints,
  };

  const compiledText = compileVisualPromptSections(sections);
  const safeguard = checkIslamicVisualSafeguard(`${subject} ${physicalDetails} ${customSubject ?? ''}`);

  return { sections, compiledText, safeguard };
}

export function compileVisualPromptSections(sections: VisualPromptSections): string {
  return [
    `### Subject\n${sections.subject}`,
    `### Historical Context\n${sections.historicalContext}`,
    `### Physical Details\n${sections.physicalDetails}`,
    `### Materials\n${sections.materials}`,
    `### Lighting\n${sections.lighting}`,
    `### Camera\n${sections.camera}`,
    `### Composition\n${sections.composition}`,
    `### Art Direction\n${sections.artDirection}`,
    `### Environment\n${sections.environment}`,
    `### Quality Requirements\n${sections.qualityRequirements}`,
    `### Negative Constraints\n${sections.negativeConstraints}`,
  ].join('\n\n');
}

export function formatCharacterBibleMarkdown(
  character: VisualCharacterProfileRecord,
  sheet?: CharacterConsistencySheetRecord,
  linkedCostumes: CostumeProfileRecord[] = []
): string {
  const lines: string[] = [
    `# Character Bible: ${character.name}`,
    '',
    `- **Character ID**: \`${character.characterCode}\``,
    `- **Status**: ${character.historicalStatus}`,
    `- **Period**: ${character.periodLabel}`,
    `- **Region**: ${character.region}`,
    `- **Role**: ${character.role}`,
    `- **Age Range**: ${character.ageRange || 'Unspecified'}`,
    `- **Evidence Level**: ${character.evidenceLevel}`,
    '',
    '> **Visual Integrity Note**: Style and artistic reconstruction choices are NOT historical facts. Never visually depict Prophet Muhammad ﷺ.',
    '',
    '## Identity & Background',
    sheet?.identitySummary || character.background || 'No background summary recorded.',
    '',
    '## Appearance & Consistency Rules',
    `- **General Appearance**: ${character.generalAppearance || '—'}`,
    `- **Facial Structure**: ${character.facialStructure || '—'}`,
    `- **Hair & Beard**: ${character.hairAndBeard || '—'}`,
    `- **Body Proportions**: ${character.bodyProportions || '—'}`,
    `- **Distinguishing Features**: ${character.distinguishingFeatures || '—'}`,
    `- **Color Palette**: ${sheet?.colorPalette || character.colorPalette || '—'}`,
    `- **Consistency Sheet Rules**: ${sheet?.appearanceRules || 'Maintain identical proportions, features, and palette across scenes.'}`,
    '',
    '## Turnaround Views',
    `- **Front View**: ${character.frontView || '—'}`,
    `- **Side View**: ${character.sideView || '—'}`,
    `- **Back View**: ${character.backView || '—'}`,
    `- **Full Body**: ${character.fullBody || '—'}`,
    `- **Close-up**: ${character.closeUp || '—'}`,
    '',
    '## Personality, Voice & Movement',
    `- **Personality**: ${sheet?.personality || character.personality || '—'}`,
    `- **Voice Description**: ${sheet?.voiceDescription || '—'}`,
    `- **Expressions**: ${sheet?.expressions || character.expressions || '—'}`,
    `- **Movement / Posture**: ${sheet?.movementCharacteristics || character.posture || '—'}`,
    '',
    '## Continuity Rules',
    sheet?.continuityRules || character.uncertaintyNotes || 'Document all continuity constraints explicitly.',
  ];

  if (linkedCostumes.length > 0) {
    lines.push('', '## Linked Costumes');
    for (const c of linkedCostumes) {
      lines.push(`- **${c.name}** (${c.periodLabel}, ${c.region}) — ${c.material} / ${c.fabric} [${c.evidenceLevel}]`);
    }
  }

  return lines.join('\n');
}

export function formatVisualDesignPackageMarkdown(pkg: {
  characters: VisualCharacterProfileRecord[];
  costumes: CostumeProfileRecord[];
  architecture: ArchitectureProfileRecord[];
  environments: VisualEnvironmentProfileRecord[];
  styles: VisualStylePresetRecord[];
  promptsCount: number;
}): string {
  return [
    '# HIWS Complete Historical Visual Design Package',
    '',
    `> Exported: ${new Date().toISOString()}`,
    '> Planning & prompt-engineering specification only — NOT rendered 3D models or video files.',
    '',
    '## Package Summary',
    `- Character Profiles: ${pkg.characters.length}`,
    `- Costume Profiles: ${pkg.costumes.length}`,
    `- Architecture Profiles: ${pkg.architecture.length}`,
    `- Environment Profiles: ${pkg.environments.length}`,
    `- Visual Style Presets: ${pkg.styles.length}`,
    `- Saved Prompt Templates: ${pkg.promptsCount}`,
    '',
    '## Safeguards',
    '- Never visually depict Prophet Muhammad ﷺ.',
    '- Always separate visual style presets from historical evidence classification.',
    '',
    '## Characters',
    ...pkg.characters.map((c) => `- **${c.name}** (\`${c.characterCode}\`) — ${c.periodLabel}, ${c.region} [${c.evidenceLevel}]`),
    '',
    '## Costumes',
    ...pkg.costumes.map((c) => `- **${c.name}** — ${c.periodLabel}, ${c.region} [${c.evidenceLevel}]`),
    '',
    '## Architecture',
    ...pkg.architecture.map((a) => `- **${a.name}** (${a.buildingType}) — ${a.periodLabel}, ${a.region} [${a.evidenceLevel}]`),
    '',
    '## Environments',
    ...pkg.environments.map((e) => `- **${e.name}** (${e.environmentKind}) — ${e.periodLabel}, ${e.geography} [${e.evidenceLevel}]`),
  ].join('\n');
}
