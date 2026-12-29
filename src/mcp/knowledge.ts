/**
 * Built-in packaged reference knowledge served by the HIWS MCP server.
 *
 * IMPORTANT ARCHITECTURAL BOUNDARY:
 * This module contains curated server-side reference records ONLY.
 * The remote MCP server does NOT read or pretend to access the user's browser IndexedDB.
 */

export interface PackagedPeriod {
  id: string;
  name: string;
  dateRange: string;
  summary: string;
  architecturalGuardrails: string;
}

export interface PackagedCity {
  slug: string;
  name: string;
  period: string;
  geography: string;
  architecture: string;
  urbanLayout: string;
  knownSources: string;
  visualReconstructionNotes: string;
  confidenceLevel: 'High' | 'Medium' | 'Low' | 'Disputed';
}

export const PACKAGED_INTEGRITY_GUIDELINES = `# HIWS Historical Integrity Guidelines

1. **Period Separation**: Never combine 7th-century Hijazi vernacular architecture with 10th-century Cordoban, 14th-century Nasrid, or Ottoman elements.
2. **Respectful Representation**: Never visually depict Prophet Muhammad ﷺ and never compose fictional quotations attributed to him.
3. **Source Honesty**: Never fabricate historical citations. Clearly differentiate primary chronicles, archaeological fabric, scholarly interpretation, and artistic reconstruction.
4. **Storage Boundary**: Browser IndexedDB holds personal user-created records. The remote MCP server serves packaged knowledge and stateless tools unless you explicitly export and provide records in a call.`;

export const PACKAGED_PERIODS: PackagedPeriod[] = [
  {
    id: 'pre-islamic-arabia',
    name: 'Pre-Islamic Arabia',
    dateRange: 'c. 4th c. – 610 CE',
    summary: 'Caravan-connected oasis settlements, seasonal markets, and diverse Arabian regional cultures.',
    architecturalGuardrails: 'Unplastered local stone, mud-brick walls, palm-frond shade. No glazed tile domes or pointed horseshoe arches.',
  },
  {
    id: 'prophetic-era',
    name: "Prophet Muhammad's ﷺ Era",
    dateRange: '610 – 632 CE',
    summary: 'Early community formation in Makkah and Madinah with modest domestic and civic material culture.',
    architecturalGuardrails: 'Adobe/mud-brick, palm-trunk columns, palm-frond roofs (arish). Never render later gilded minarets or marble courts.',
  },
  {
    id: 'rashidun-caliphate',
    name: 'Rashidun Caliphate',
    dateRange: '632 – 661 CE',
    summary: 'Early expansion across the Levant, Egypt, and Persia; founding of garrison towns (Kufa, Basra, Fustat).',
    architecturalGuardrails: 'Transitional simplicity tailored to each province (Egyptian mud-brick vs Syrian stone).',
  },
  {
    id: 'umayyad-caliphate',
    name: 'Umayyad Caliphate',
    dateRange: '661 – 750 CE',
    summary: 'Damascus capital; monumental cut limestone masonry, rounded/early horseshoe arches, and vegetal glass mosaics.',
    architecturalGuardrails: 'Separate Umayyad limestone masonry from later Mamluk ablaq stripes.',
  },
  {
    id: 'abbasid-caliphate',
    name: 'Abbasid Caliphate',
    dateRange: '750 – 1258 CE',
    summary: 'Iraqi heartland; brick vaulting, gypsum stucco, canal cities, paper production, and translation networks.',
    architecturalGuardrails: 'Kiln-fired brick and gypsum plaster; mark Round City elevations as artistic reconstruction.',
  },
  {
    id: 'islamic-golden-age',
    name: 'Islamic Golden Age',
    dateRange: 'c. 8th – 13th c. CE',
    summary: 'Cross-regional scholarly, scientific, medical, and literary flourishing across multiple dynasties.',
    architecturalGuardrails: 'Always specify exact city and century rather than treating this era as one uniform visual style.',
  },
  {
    id: 'al-andalus',
    name: 'Al-Andalus',
    dateRange: '711 – 1492 CE',
    summary: 'Iberian Islamic civilization spanning Umayyad Córdoba through Nasrid Granada.',
    architecturalGuardrails: 'Keep 10th-c. Córdoba polychrome voussoirs distinct from 14th-c. Granada carved stucco.',
  },
  {
    id: 'medieval-islamic-civilization',
    name: 'Medieval Islamic Civilization',
    dateRange: 'c. 12th – 15th c. CE',
    summary: 'Ayyubid, Mamluk, Seljuk, and Timurid patronage of madrasas, wikalas, domes, and guild markets.',
    architecturalGuardrails: 'Record dynasty and region for every scene (e.g., Mamluk Cairo vs Timurid Samarkand).',
  },
];

export const PACKAGED_CITIES: PackagedCity[] = [
  {
    slug: 'makkah-7c',
    name: 'Makkah',
    period: "Prophet Muhammad's ﷺ Era",
    geography: 'Arid rocky valley surrounded by dark granite and basalt ridges in the western Hijaz.',
    architecture: 'Low-rise local stone and mud-brick dwellings clustered along the valley floor.',
    urbanLayout: 'Organic pathways radiating from the valley center toward caravan approaches.',
    knownSources: 'Early biographical chronicles and regional geography; limited excavation in core.',
    visualReconstructionNotes: 'Avoid marble courts, tall minarets, or Ottoman arches. Keep matte, dusty, human-scaled.',
    confidenceLevel: 'Medium',
  },
  {
    slug: 'madinah-7c',
    name: 'Madinah',
    period: "Prophet Muhammad's ﷺ Era",
    geography: 'Fertile volcanic oasis basin bordered by lava fields and date palm groves.',
    architecture: 'Sun-dried mud-brick walls, palm-trunk columns, palm-frond shade roofs (arish).',
    urbanLayout: 'Dispersed settlement clusters separated by palm orchards and irrigation channels.',
    knownSources: 'Early historical chronicles and oasis settlement descriptions.',
    visualReconstructionNotes: 'Emphasize warm dappled palm shade on earthen walls; exclude later domes.',
    confidenceLevel: 'Medium',
  },
  {
    slug: 'damascus-umayyad',
    name: 'Damascus',
    period: 'Umayyad Caliphate',
    geography: 'Oasis plain fed by the Barada River northwest of the arid Syrian interior.',
    architecture: 'Cut limestone ashlar, colonnaded courtyards, pitched tiled roofs, gold/green vegetal mosaics.',
    urbanLayout: 'Adapted orthogonal street grid with market lanes and courtyard residences.',
    knownSources: 'Standing Umayyad masonry and mosaics in Damascus; early Arabic geographies.',
    visualReconstructionNotes: 'Do not mix 14th-century Mamluk ablaq stripes into 8th-century elevations.',
    confidenceLevel: 'High',
  },
  {
    slug: 'baghdad-early-abbasid',
    name: 'Baghdad',
    period: 'Abbasid Caliphate',
    geography: 'Alluvial river plain along the Tigris crossed by navigable canals.',
    architecture: 'Sun-dried and kiln-fired brick, gypsum plaster, pointed brick arches, windcatchers.',
    urbanLayout: 'Circular early administrative enclosure surrounded by canal-linked craft quarters.',
    knownSources: 'Historical chronicles (al-Tabari, al-Yaqubi). No surviving standing walls from Round City.',
    visualReconstructionNotes: 'Label Round City reconstructions clearly as Artistic Reconstruction.',
    confidenceLevel: 'Low',
  },
  {
    slug: 'cairo-mamluk',
    name: 'Cairo',
    period: 'Medieval Islamic Civilization',
    geography: 'Eastern edge of the Nile Valley beneath the Muqattam limestone plateau.',
    architecture: 'Limestone ablaq courses, carved stone domes, projecting wooden mashrabiya screens.',
    urbanLayout: 'Dense ceremonial spine (Qasaba) lined with madrasa, sabil-kuttab, and wikala compounds.',
    knownSources: 'Surviving Mamluk monuments, waqf deeds, and al-Maqrizi topography.',
    visualReconstructionNotes: 'Strong architectural evidence; interior textiles vary and need caution.',
    confidenceLevel: 'High',
  },
  {
    slug: 'cordoba-10c',
    name: 'Cordoba',
    period: 'Al-Andalus',
    geography: 'Banks of the Guadalquivir River beneath the Sierra Morena hills.',
    architecture: 'Alternating red brick and pale limestone voussoirs, double-tiered horseshoe arches.',
    urbanLayout: 'Stone bridge leading into walled riverfront medina with irrigated hill estates.',
    knownSources: 'Surviving 10th-century masonry and Madinat al-Zahra excavations.',
    visualReconstructionNotes: 'Exclude 14th-century Nasrid stucco or slender Alhambra columns.',
    confidenceLevel: 'High',
  },
  {
    slug: 'granada-14c',
    name: 'Granada',
    period: 'Al-Andalus',
    geography: 'Terraced valley at the foot of the Sierra Nevada overlooking the Vega plain.',
    architecture: 'Carved gypsum stucco, slender marble courtyard columns, zellij dadoes, water channels.',
    urbanLayout: 'Steep terraced hillside quarters across a ravine from the palace-city ridge.',
    knownSources: 'Surviving 14th-century Nasrid architecture and hillside street fabric.',
    visualReconstructionNotes: 'Integrate terraced topography, mountain light, and water acoustics.',
    confidenceLevel: 'High',
  },
];

export const MCP_TOOL_CATALOG = [
  {
    name: 'list_historical_periods',
    description: 'Returns packaged Islamic historical periods with date ranges and architectural guardrails.',
  },
  {
    name: 'get_city_profile',
    description: 'Looks up a packaged historical city profile by slug or name (e.g. baghdad-early-abbasid, cordoba).',
  },
  {
    name: 'validate_skill_frontmatter',
    description: 'Validates an Agent Skills SKILL.md document against HIWS YAML frontmatter rules.',
  },
  {
    name: 'build_scene_spec_outline',
    description: 'Generates a structured documentary/2.5D scene specification outline with period guardrails.',
  },
] as const;

export const MCP_RESOURCE_CATALOG = [
  {
    uri: 'hiws://periods',
    name: 'Packaged Historical Periods',
    description: 'JSON reference of the 8 core historical periods and separation guardrails.',
  },
  {
    uri: 'hiws://guidelines/historical-integrity',
    name: 'Historical Integrity Guidelines',
    description: 'Markdown charter covering respectful representation, source honesty, and storage boundaries.',
  },
  {
    uri: 'hiws://cities/{slug}',
    name: 'Packaged City Profile',
    description: 'Template resource returning architectural and urban details for a specific period city slug.',
  },
] as const;

export const MCP_PROMPT_CATALOG = [
  {
    name: 'historical-scene-brief',
    description: 'Creates a disciplined prompt for drafting a period-separated historical scene brief.',
  },
  {
    name: 'period-accuracy-review',
    description: 'Reviews a scene draft for anachronisms, unsupported claims, and respectful representation.',
  },
] as const;
