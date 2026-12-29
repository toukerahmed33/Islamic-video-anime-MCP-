/**
 * Built-in packaged reference knowledge for the HIWS MCP server.
 * Every record explicitly declares its classification so external clients
 * can distinguish built-in references, example templates, and unverified details.
 *
 * NO browser IndexedDB access happens here.
 */

export type DataClassification =
  | 'Built-in reference'
  | 'Example template'
  | 'User-supplied data'
  | 'Unverified material';

export interface PackagedPeriod {
  id: string;
  name: string;
  dateRange: string;
  region: string;
  summary: string;
  historicalContext: string;
  architecturalGuardrails: string;
  availableReferences: string[];
  uncertaintyNotes: string;
  classification: DataClassification;
}

export interface PackagedCity {
  slug: string;
  name: string;
  period: string;
  geography: string;
  architecture: string;
  urbanLayout: string;
  culture: string;
  knownSources: string;
  visualReconstructionNotes: string;
  confidenceLevel: 'High' | 'Medium' | 'Low' | 'Disputed';
  classification: DataClassification;
}

export interface PackagedTimelineEvent {
  id: string;
  periodId: string;
  dateText: string;
  sortYear: number;
  isApproximate: boolean;
  region: string;
  title: string;
  summary: string;
  confidence: 'Established' | 'Scholarly Interpretation' | 'Approximate' | 'Disputed';
  relatedRecordIds: string[];
  classification: DataClassification;
}

export interface PackagedArchitectureNote {
  id: string;
  period: string;
  region: string;
  typology: string;
  materials: string;
  structuralFeatures: string;
  guardrail: string;
  classification: DataClassification;
}

export interface PackagedCultureNote {
  id: string;
  period: string;
  region: string;
  topic: string;
  description: string;
  evidenceNote: string;
  classification: DataClassification;
}

export const PACKAGED_ABOUT = {
  name: 'Historical Islamic World Studio (HIWS) MCP Server',
  version: '2.0.0',
  classification: 'Built-in reference' as DataClassification,
  purpose:
    'Provides structured Islamic historical research guardrails, visual production planning helpers, scene/camera/audio planning tools, read-only reference resources, and reusable prompts via the official Model Context Protocol TypeScript SDK v2.',
  storageBoundary:
    'Remote MCP server serves built-in packaged knowledge and processes explicitly supplied context packages only. It does NOT automatically access browser IndexedDB.',
  isNot: [
    'Not a live web search or academic database crawler',
    'Not an AI image/video/audio renderer',
    'Not a fatwa, hadith-grading, or religious authority service',
  ],
};

export const PACKAGED_PERIODS: PackagedPeriod[] = [
  {
    id: 'pre-islamic-arabia',
    name: 'Pre-Islamic Arabia',
    dateRange: 'c. 4th c. – 610 CE',
    region: 'Arabian Peninsula',
    summary: 'Caravan-connected oasis settlements, seasonal markets, and diverse Arabian regional cultures.',
    historicalContext: 'Trade corridors linking Yemen, Hijaz, Levant, and Mesopotamia alongside tribal alliances and oral poetry traditions.',
    architecturalGuardrails: 'Unplastered local stone, mud-brick walls, palm-frond shade. No glazed tile domes or pointed horseshoe arches.',
    availableReferences: ['Pre-Islamic inscriptions (South Arabian / Nabataean-Arabic)', 'Early Arabic geographical chronicles'],
    uncertaintyNotes: 'Domestic interiors and everyday textiles are sparsely preserved and often require comparative oasis reconstruction.',
    classification: 'Built-in reference',
  },
  {
    id: 'prophetic-era',
    name: "Prophet Muhammad's ﷺ Era",
    dateRange: '610 – 632 CE',
    region: 'Makkah & Madinah (Hijaz)',
    summary: 'Early community formation in Makkah and Madinah with modest domestic and civic material culture.',
    historicalContext: 'Transition from valley caravan society in Makkah to oasis civic community in Madinah.',
    architecturalGuardrails: 'Adobe/mud-brick, palm-trunk columns, palm-frond roofs (arish). Never render later gilded minarets or marble courts.',
    availableReferences: ['Early sirah and historical chronicles', 'Regional oasis architectural parallels'],
    uncertaintyNotes: 'Exact street plots and domestic furniture details remain approximate; never visually depict Prophet Muhammad ﷺ.',
    classification: 'Built-in reference',
  },
  {
    id: 'rashidun-caliphate',
    name: 'Rashidun Caliphate',
    dateRange: '632 – 661 CE',
    region: 'Arabia, Levant, Egypt, Iraq, Persia',
    summary: 'Early administrative expansion and founding of garrison towns (Kufa, Basra, Fustat).',
    historicalContext: 'Adaptive regional governance integrating local vernacular building crafts.',
    architecturalGuardrails: 'Transitional simplicity tailored to each province (Egyptian mud-brick vs Syrian stone).',
    availableReferences: ['Early administrative chronicles and papyri', 'Fustat archaeological context'],
    uncertaintyNotes: 'Early garrison town elevations rarely survive above foundations; label reconstructions explicitly.',
    classification: 'Built-in reference',
  },
  {
    id: 'umayyad-caliphate',
    name: 'Umayyad Caliphate',
    dateRange: '661 – 750 CE',
    region: 'Damascus, Levant, North Africa, Iberia',
    summary: 'Monumental cut limestone masonry, rounded/early horseshoe arches, and vegetal glass mosaics.',
    historicalContext: 'Centralized state coinage, postal networks, and monumental civic architecture.',
    architecturalGuardrails: 'Separate Umayyad limestone masonry from later Mamluk ablaq stripes.',
    availableReferences: ['Standing Umayyad masonry and mosaics in Damascus', 'Levant desert estate excavations'],
    uncertaintyNotes: 'Daily spoken vernacular and exact market canopies are scholarly reconstructions.',
    classification: 'Built-in reference',
  },
  {
    id: 'abbasid-caliphate',
    name: 'Abbasid Caliphate',
    dateRange: '750 – 1258 CE',
    region: 'Iraq, Iran, Levant, Central Asia',
    summary: 'Brick vaulting, gypsum stucco, canal cities, rag-paper production, and scholarly translation networks.',
    historicalContext: 'Baghdad as major manuscript, commercial, and scientific hub along Tigris canal quarters.',
    architecturalGuardrails: 'Kiln-fired brick and gypsum plaster; mark Round City elevations as artistic reconstruction.',
    availableReferences: ['Chronicles of al-Tabari and al-Yaqubi', 'Samarra stucco archaeology', 'Jonathan Bloom, Paper Before Print (secondary reference)'],
    uncertaintyNotes: 'No standing walls survive from the original 8th-century Round City of Baghdad.',
    classification: 'Built-in reference',
  },
  {
    id: 'islamic-golden-age',
    name: 'Islamic Golden Age',
    dateRange: 'c. 8th – 13th c. CE',
    region: 'Transregional (Baghdad, Cairo, Cordoba, Samarkand, Bukhara)',
    summary: 'Cross-regional scholarly, scientific, medical, and literary flourishing across multiple dynasties.',
    historicalContext: 'Broad historiographical label spanning Abbasid, Fatimid, Umayyad Cordoba, Samanid, and Seljuk courts.',
    architecturalGuardrails: 'Always specify exact city and century rather than treating this era as one uniform visual style.',
    availableReferences: ['Preserved scientific manuscripts', 'Cross-regional archaeological fabric'],
    uncertaintyNotes: 'Not a single dynasty or architectural style; requires strict local period locking.',
    classification: 'Built-in reference',
  },
  {
    id: 'al-andalus',
    name: 'Al-Andalus',
    dateRange: '711 – 1492 CE',
    region: 'Iberian Peninsula',
    summary: 'Iberian Islamic civilization spanning Umayyad Córdoba through Nasrid Granada.',
    historicalContext: 'Distinct western Islamic synthesis of masonry, irrigation engineering, and scholarship.',
    architecturalGuardrails: 'Keep 10th-c. Córdoba polychrome voussoirs distinct from 14th-c. Granada carved stucco.',
    availableReferences: ['Standing monuments of Córdoba and Granada', 'Madinat al-Zahra excavations'],
    uncertaintyNotes: 'Ensure century separation between Caliphal, Almohad, and Nasrid phases.',
    classification: 'Built-in reference',
  },
  {
    id: 'medieval-islamic-civilization',
    name: 'Medieval Islamic Civilization',
    dateRange: 'c. 12th – 15th c. CE',
    region: 'Egypt, Levant, Anatolia, Iran, Central Asia',
    summary: 'Ayyubid, Mamluk, Seljuk, and Timurid patronage of madrasas, wikalas, domes, and guild markets.',
    historicalContext: 'Institutional endowment (waqf) architecture shaping dense urban spines and scholarship.',
    architecturalGuardrails: 'Record dynasty and region for every scene (e.g., Mamluk Cairo vs Timurid Samarkand).',
    availableReferences: ['Surviving Mamluk monuments and waqf deeds', 'al-Maqrizi topography'],
    uncertaintyNotes: 'Interior temporary textiles and market crowd costumes still carry reconstruction uncertainty.',
    classification: 'Built-in reference',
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
    culture: 'Pilgrimage hosting, seasonal trade caravans, and oral poetic tradition.',
    knownSources: 'Early biographical chronicles and regional geography; limited excavation in core.',
    visualReconstructionNotes: 'Avoid marble courts, tall minarets, or Ottoman arches. Keep matte, dusty, human-scaled.',
    confidenceLevel: 'Medium',
    classification: 'Built-in reference',
  },
  {
    slug: 'madinah-7c',
    name: 'Madinah',
    period: "Prophet Muhammad's ﷺ Era",
    geography: 'Fertile volcanic oasis basin bordered by lava fields and date palm groves.',
    architecture: 'Sun-dried mud-brick walls, palm-trunk columns, palm-frond shade roofs (arish).',
    urbanLayout: 'Dispersed settlement clusters separated by palm orchards and irrigation channels.',
    culture: 'Agricultural oasis life, date harvesting, cooperative civic assembly.',
    knownSources: 'Early historical chronicles and oasis settlement descriptions.',
    visualReconstructionNotes: 'Emphasize warm dappled palm shade on earthen walls; exclude later domes.',
    confidenceLevel: 'Medium',
    classification: 'Built-in reference',
  },
  {
    slug: 'damascus-umayyad',
    name: 'Damascus',
    period: 'Umayyad Caliphate',
    geography: 'Oasis plain fed by the Barada River northwest of the arid Syrian interior.',
    architecture: 'Cut limestone ashlar, colonnaded courtyards, pitched tiled roofs, gold/green vegetal mosaics.',
    urbanLayout: 'Adapted orthogonal street grid with market lanes and courtyard residences.',
    culture: 'Provincial administrative hub blending Mediterranean stonecraft with Arabic civic patronage.',
    knownSources: 'Standing Umayyad masonry and mosaics in Damascus; early Arabic geographies.',
    visualReconstructionNotes: 'Do not mix 14th-century Mamluk ablaq stripes into 8th-century elevations.',
    confidenceLevel: 'High',
    classification: 'Built-in reference',
  },
  {
    slug: 'baghdad-early-abbasid',
    name: 'Baghdad',
    period: 'Abbasid Caliphate',
    geography: 'Alluvial river plain along the Tigris crossed by navigable canals.',
    architecture: 'Sun-dried and kiln-fired brick, gypsum plaster, pointed brick arches, windcatchers.',
    urbanLayout: 'Circular early administrative enclosure surrounded by canal-linked craft quarters (e.g. Karkh).',
    culture: 'Bookmen markets (suq al-warraqin), rag-paper workshops, translation and astronomical scholarship.',
    knownSources: 'Historical chronicles (al-Tabari, al-Yaqubi). No surviving standing walls from Round City.',
    visualReconstructionNotes: 'Label Round City reconstructions clearly as Artistic Reconstruction.',
    confidenceLevel: 'Low',
    classification: 'Built-in reference',
  },
  {
    slug: 'cairo-mamluk',
    name: 'Cairo',
    period: 'Medieval Islamic Civilization',
    geography: 'Eastern edge of the Nile Valley beneath the Muqattam limestone plateau.',
    architecture: 'Limestone ablaq courses, carved stone domes, projecting wooden mashrabiya screens.',
    urbanLayout: 'Dense ceremonial spine (Qasaba) lined with madrasa, sabil-kuttab, and wikala compounds.',
    culture: 'Guild-organized urban markets, endowed schools, hospitals, and calligraphic arts.',
    knownSources: 'Surviving Mamluk monuments, waqf deeds, and al-Maqrizi topography.',
    visualReconstructionNotes: 'Strong architectural evidence; interior textiles vary and need caution.',
    confidenceLevel: 'High',
    classification: 'Built-in reference',
  },
  {
    slug: 'cordoba-10c',
    name: 'Cordoba',
    period: 'Al-Andalus',
    geography: 'Banks of the Guadalquivir River beneath the Sierra Morena hills.',
    architecture: 'Alternating red brick and pale limestone voussoirs, double-tiered horseshoe arches.',
    urbanLayout: 'Stone bridge leading into walled riverfront medina with irrigated hill estates.',
    culture: 'Libraries, manuscript copying, hydraulic gardens, ivory and metal craftsmanship.',
    knownSources: 'Surviving 10th-century masonry and Madinat al-Zahra excavations.',
    visualReconstructionNotes: 'Exclude 14th-century Nasrid stucco or slender Alhambra columns.',
    confidenceLevel: 'High',
    classification: 'Built-in reference',
  },
  {
    slug: 'granada-14c',
    name: 'Granada',
    period: 'Al-Andalus',
    geography: 'Terraced valley at the foot of the Sierra Nevada overlooking the Vega plain.',
    architecture: 'Carved gypsum stucco, slender marble courtyard columns, zellij dadoes, water channels.',
    urbanLayout: 'Steep terraced hillside quarters across a ravine from the palace-city ridge.',
    culture: 'Silk weaving, geometric stucco artistry, water-engineered courtyard estates.',
    knownSources: 'Surviving 14th-century Nasrid architecture and hillside street fabric.',
    visualReconstructionNotes: 'Integrate terraced topography, mountain light, and water acoustics.',
    confidenceLevel: 'High',
    classification: 'Built-in reference',
  },
];

export const PACKAGED_TIMELINE_EVENTS: PackagedTimelineEvent[] = [
  {
    id: 'evt-hijrah',
    periodId: 'prophetic-era',
    dateText: '622 CE',
    sortYear: 622,
    isApproximate: false,
    region: 'Hijaz',
    title: 'Hijrah to Madinah',
    summary: 'Migration marking the start of the Islamic Hijri calendar and formation of the Madinah community.',
    confidence: 'Established',
    relatedRecordIds: ['madinah-7c', 'prophetic-era'],
    classification: 'Built-in reference',
  },
  {
    id: 'evt-damascus-capital',
    periodId: 'umayyad-caliphate',
    dateText: '661 CE',
    sortYear: 661,
    isApproximate: false,
    region: 'Levant',
    title: 'Establishment of Umayyad Seat at Damascus',
    summary: 'Administrative center shifted to Damascus with monumental limestone building programs.',
    confidence: 'Established',
    relatedRecordIds: ['damascus-umayyad', 'umayyad-caliphate'],
    classification: 'Built-in reference',
  },
  {
    id: 'evt-baghdad-founding',
    periodId: 'abbasid-caliphate',
    dateText: '762 CE',
    sortYear: 762,
    isApproximate: false,
    region: 'Iraq',
    title: 'Founding of Baghdad (Madinat al-Salam)',
    summary: 'Planned circular administrative foundation along the Tigris River under al-Mansur.',
    confidence: 'Established',
    relatedRecordIds: ['baghdad-early-abbasid', 'abbasid-caliphate'],
    classification: 'Built-in reference',
  },
  {
    id: 'evt-paper-spread',
    periodId: 'abbasid-caliphate',
    dateText: 'c. late 8th – 9th c. CE',
    sortYear: 800,
    isApproximate: true,
    region: 'Iraq / Central Asia',
    title: 'Expansion of Rag-Paper Workshops',
    summary: 'Growth of linen/hemp rag-paper manufacturing lowered manuscript costs and fueled bookmen quarters.',
    confidence: 'Scholarly Interpretation',
    relatedRecordIds: ['baghdad-early-abbasid', 'islamic-golden-age'],
    classification: 'Built-in reference',
  },
  {
    id: 'evt-cordoba-caliphate',
    periodId: 'al-andalus',
    dateText: '929 CE',
    sortYear: 929,
    isApproximate: false,
    region: 'Iberia',
    title: 'Proclamation of the Caliphate of Córdoba',
    summary: 'Period of peak urban growth, library patronage, and Madinat al-Zahra construction.',
    confidence: 'Established',
    relatedRecordIds: ['cordoba-10c', 'al-andalus'],
    classification: 'Built-in reference',
  },
  {
    id: 'evt-baghdad-1258',
    periodId: 'abbasid-caliphate',
    dateText: '1258 CE',
    sortYear: 1258,
    isApproximate: false,
    region: 'Iraq',
    title: 'End of the Abbasid Caliphate in Baghdad',
    summary: 'Major political and infrastructural turning point across Iraq and the eastern Islamic world.',
    confidence: 'Established',
    relatedRecordIds: ['baghdad-early-abbasid', 'abbasid-caliphate'],
    classification: 'Built-in reference',
  },
  {
    id: 'evt-mamluk-cairo',
    periodId: 'medieval-islamic-civilization',
    dateText: 'c. 13th – 15th c. CE',
    sortYear: 1300,
    isApproximate: true,
    region: 'Egypt / Levant',
    title: 'Mamluk Endowment Building Era in Cairo',
    summary: 'Proliferation of limestone madrasas, wikalas, carved domes, and waqf-funded complexes.',
    confidence: 'Established',
    relatedRecordIds: ['cairo-mamluk', 'medieval-islamic-civilization'],
    classification: 'Built-in reference',
  },
  {
    id: 'evt-granada-1492',
    periodId: 'al-andalus',
    dateText: '1492 CE',
    sortYear: 1492,
    isApproximate: false,
    region: 'Iberia',
    title: 'End of Nasrid Rule in Granada',
    summary: 'Concludes nearly eight centuries of Muslim political governance in the Iberian Peninsula.',
    confidence: 'Established',
    relatedRecordIds: ['granada-14c', 'al-andalus'],
    classification: 'Built-in reference',
  },
];

export const PACKAGED_ARCHITECTURE: PackagedArchitectureNote[] = [
  {
    id: 'arch-hijazi-mudbrick',
    period: "Prophet Muhammad's ﷺ Era",
    region: 'Hijaz',
    typology: 'Domestic courtyard & oasis hall',
    materials: 'Local basalt/granite stone, sun-dried adobe brick, palm trunks, palm fronds',
    structuralFeatures: 'Post-and-beam flat shade roofs, thick heat-buffering earthen walls',
    guardrail: 'Exclude carved stone domes, glazed tiles, and marble colonnades.',
    classification: 'Built-in reference',
  },
  {
    id: 'arch-abbasid-brick',
    period: 'Abbasid Caliphate',
    region: 'Iraq',
    typology: 'Canal-side workshop & arcade',
    materials: 'Kiln-fired brick, mud-brick, lime/gypsum plaster, cedar timber beams',
    structuralFeatures: 'Pointed brick arches, recessed shop bays, linen awnings, flat parapet roofs',
    guardrail: 'Keep brick matte and weathered; mark unexcavated Round City profiles as reconstruction.',
    classification: 'Built-in reference',
  },
  {
    id: 'arch-cordoba-voussoir',
    period: 'Al-Andalus',
    region: 'Iberia',
    typology: 'Hypostyle hall & riverfront street',
    materials: 'Limestone ashlar, fired red brick, recycled marble/granite shafts',
    structuralFeatures: 'Alternating red-and-pale voussoirs, double-tiered horseshoe arches',
    guardrail: 'Do not merge with 14th-c. Nasrid muqarnas or carved gypsum stucco.',
    classification: 'Built-in reference',
  },
  {
    id: 'arch-mamluk-limestone',
    period: 'Medieval Islamic Civilization',
    region: 'Egypt',
    typology: 'Madrasa / wikala / sabil-kuttab',
    materials: 'Muqattam limestone, darker basalt/ochre stone bands, turned wood mashrabiya',
    structuralFeatures: 'Ablaq masonry striping, tall sculpted stone domes, recessed monumental portals',
    guardrail: 'Verify century-specific dome carving before combining Fatimid and Mamluk forms.',
    classification: 'Built-in reference',
  },
];

export const PACKAGED_CULTURE: PackagedCultureNote[] = [
  {
    id: 'cult-warraqin',
    period: 'Abbasid Caliphate',
    region: 'Baghdad',
    topic: 'Bookmen Quarters (Suq al-Warraqin)',
    description: 'Clustered craft lanes where papermakers, copyists, binders, and booksellers exchanged manuscripts.',
    evidenceNote: 'Attested in Arabic chronicles and literary sources; exact workshop layouts reconstructed.',
    classification: 'Built-in reference',
  },
  {
    id: 'cult-caravan-trade',
    period: 'Pre-Islamic Arabia',
    region: 'Arabian Peninsula',
    topic: 'Seasonal Caravan Exchange',
    description: 'Long-distance pack trade in textiles, incense, leather goods, and foodstuffs across oasis hubs.',
    evidenceNote: 'Supported by regional inscriptions and early prose chronicles.',
    classification: 'Built-in reference',
  },
  {
    id: 'cult-waqf-guilds',
    period: 'Medieval Islamic Civilization',
    region: 'Cairo',
    topic: 'Endowed Institutions & Guild Markets',
    description: 'Waqf trusts sustained urban schools, fountains, baths, and craft markets along major streets.',
    evidenceNote: 'Strong documentary preservation in surviving waqf deeds.',
    classification: 'Built-in reference',
  },
];

export const PACKAGED_SKILLS_CATALOG = [
  { id: 'historical-research', category: 'Historical Research', summary: 'Structured source separation and uncertainty tagging.' },
  { id: 'islamic-source-verification', category: 'Islamic Source Verification', summary: 'Strict separation of Quran, hadith, tafsir, sirah, and history.' },
  { id: 'historical-geography', category: 'Historical Geography', summary: 'Period-matched topography, trade corridors, and climate.' },
  { id: 'architecture-design', category: 'Architecture Design', summary: 'Region- and century-locked materials and structural rules.' },
  { id: 'character-costume-design', category: 'Character & Costume Design', summary: 'Anonymous archetype consistency sheets and matte textiles.' },
  { id: 'cinematography-audio', category: 'Cinematography & Audio', summary: 'Optical lens language, natural lighting, and restraint-first soundscapes.' },
  { id: 'historical-qc', category: 'Historical Quality Control', summary: 'Anachronism detection and respectful representation review.' },
];

export const PACKAGED_SCENE_TEMPLATES = [
  {
    id: 'tpl-25d-establishing',
    name: '2.5D Parallax Establishing Plate',
    durationSec: 8,
    layers: ['Foreground natural framing', 'Midground anonymous daily activity', 'Background period architecture & haze'],
    camera: 'Slow lateral dolly (3–6% parallax drift), eye-level or gentle high angle.',
    classification: 'Example template' as DataClassification,
  },
  {
    id: 'tpl-workshop-insert',
    name: 'Craft Workshop Process Cutaway',
    durationSec: 6,
    layers: ['Period tools & raw materials', 'Ink/cloth/wood texture close-up', 'Soft doorway bounce light'],
    camera: 'Static 50mm or subtle 85mm insert with shallow depth of field.',
    classification: 'Example template' as DataClassification,
  },
  {
    id: 'tpl-archival-doc',
    name: 'Documentary Narration Wide Hold',
    durationSec: 12,
    layers: ['Calm architectural vista', 'Natural atmospheric particles', 'Subtle ambient acoustic bed'],
    camera: 'Measured static or gentle crane-down establishing plate (16:9 @ 24fps).',
    classification: 'Example template' as DataClassification,
  },
];

export const PACKAGED_CAMERA_TEMPLATES = [
  { focalLengthMm: 14, name: '14mm Ultra-Wide', useCase: 'Monumental courtyards and tight alleys (watch edge distortion).' },
  { focalLengthMm: 24, name: '24mm Wide', useCase: 'Historical cityscapes and environmental establishing shots.' },
  { focalLengthMm: 35, name: '35mm Documentary', useCase: 'Balanced observational storytelling keeping context visible.' },
  { focalLengthMm: 50, name: '50mm Natural', useCase: 'Human-eye perspective for crafts, markets, and dialogue.' },
  { focalLengthMm: 85, name: '85mm Portrait', useCase: 'Respectful anonymous detail plates with shallow focus.' },
  { focalLengthMm: 135, name: '135mm Telephoto', useCase: 'Compressed caravan silhouettes and architectural motifs.' },
];

export const PACKAGED_AUDIO_TEMPLATES = [
  { name: 'Dialogue & Narration First', priority: 'Primary (-3 to -6 dB relative)', note: 'Center-panned, dry calm delivery; mark dramatized lines explicitly.' },
  { name: 'Ambient Bed', priority: 'Subtle bed (-20 to -26 dB relative)', note: 'Desert wind, river lap, distant birds, muted stone courtyard reverb.' },
  { name: 'Historical Foley', priority: 'Secondary (-12 to -18 dB relative)', note: 'Reed pen on rag paper, cloth rustle, wooden shutters, packed-earth footsteps.' },
  { name: 'Restrained Underscore', priority: 'Background (-22 to -30 dB relative)', note: 'Label musical choices as artistic interpretation; include explicit silence beats.' },
];

export const PACKAGED_INTEGRITY_GUIDELINES = `# HIWS Historical Integrity Guidelines

Classification: Built-in reference

1. **Period Separation**: Never combine 7th-century Hijazi vernacular architecture with 10th-century Cordoban, 14th-century Nasrid, or Ottoman elements.
2. **Respectful Representation**: Never visually depict Prophet Muhammad ﷺ and never compose fictional quotations attributed to him.
3. **Source Honesty**: Never fabricate historical citations, invent hadith gradings, or claim scholarly consensus (ijma) without evidence.
4. **Uncertainty Labeling**: Clearly differentiate Archaeological Evidence, Historical Chronicle, Scholarly Interpretation, Artistic Reconstruction, and Dramatized Dialogue.
5. **Storage Boundary**: Browser IndexedDB holds personal user-created records. The remote MCP server serves packaged knowledge and processes explicitly supplied context only.`;

export const PACKAGED_ISLAMIC_VISUAL_SAFEGUARDS = `# HIWS Islamic Visual Safeguards

Classification: Built-in reference

- **Strict Prohibition**: No visual depiction, silhouette, portrait, 3D model, or physical appearance description of Prophet Muhammad ﷺ.
- **No Fabricated Quotations**: Never invent fictional quotes, speeches, or sayings attributed to Prophet Muhammad ﷺ.
- **Anonymous Archetypes**: Default to unnamed historical craftsperson/scholar archetypes when individuals lack verifiable portrait evidence.
- **No Anachronistic Sacred Motifs**: Avoid adding modern neon lighting, Ottoman gilded domes into early Hijazi scenes, or sensationalized mystical VFX.
- **Transparency**: Clearly distinguish artistic reconstruction from documented archaeological/textual evidence.`;
