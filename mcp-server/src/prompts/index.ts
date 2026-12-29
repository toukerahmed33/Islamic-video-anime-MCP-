import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

const SAFEGUARD_FOOTER = `Safeguards:
- Never fabricate citations, invent hadith gradings, or claim ijma without evidence.
- Separate established facts, scholarly interpretations, and artistic reconstructions.
- Mark fictionalized dialogue clearly.
- Never visually depict Prophet Muhammad ﷺ and never invent physical appearance details or quotations attributed to him.`;

export function registerAllHiwsPrompts(server: McpServer): void {
  const promptDefs: Array<{
    name: string;
    title: string;
    description: string;
    argsSchema: Record<string, z.ZodTypeAny>;
    build: (args: Record<string, string>) => string;
  }> = [
    {
      name: 'historical-documentary',
      title: 'Historical Documentary Outline',
      description: 'Structure a disciplined historical documentary treatment locked to one period.',
      argsSchema: { topic: z.string().min(2), period: z.string().min(2), duration: z.string().optional() },
      build: (a) => `Create a historical documentary outline for "${a.topic}" set strictly in ${a.period} (target duration: ${a.duration || '5-8 minutes'}).\nInclude chapter arc, source requirements, visual style notes, and uncertainty disclosures.\n\n${SAFEGUARD_FOOTER}`,
    },
    {
      name: 'islamic-history-research',
      title: 'Islamic History Research Brief',
      description: 'Separate Quran, hadith, tafsir, sirah, chronicles, and academic interpretations.',
      argsSchema: { topic: z.string().min(2), period: z.string().min(2) },
      build: (a) => `Draft a rigorous research framework for "${a.topic}" (${a.period}).\nExplicitly separate primary evidence types (Quranic text, authenticated hadith, classical chronicles, archaeology, secondary scholarship). List open questions instead of guessing.\n\n${SAFEGUARD_FOOTER}`,
    },
    {
      name: 'historical-city-reconstruction',
      title: 'Historical City Reconstruction',
      description: 'Plan a period-accurate urban reconstruction with geography and evidence confidence.',
      argsSchema: { city: z.string().min(2), period: z.string().min(2) },
      build: (a) => `Prepare a historical city reconstruction brief for ${a.city} during ${a.period}.\nCover topography, water access, street fabric, building materials, markets, and low-confidence elements.\n\n${SAFEGUARD_FOOTER}`,
    },
    {
      name: 'historical-character-design',
      title: 'Historical Character Design',
      description: 'Create an anonymous historical archetype profile and consistency sheet.',
      argsSchema: { role: z.string().min(2), period: z.string().min(2), region: z.string().min(2) },
      build: (a) => `Design an anonymous historical character archetype: ${a.role} in ${a.region} (${a.period}).\nSpecify silhouette, matte textiles, accessories, posture, expressions, forbidden changes, and visual turnaround cues.\n\n${SAFEGUARD_FOOTER}`,
    },
    {
      name: 'historical-costume-design',
      title: 'Historical Costume Design',
      description: 'Specify historically attested garments, fibers, dyes, and social variations.',
      argsSchema: { socialContext: z.string().min(2), period: z.string().min(2), region: z.string().min(2) },
      build: (a) => `Create a costume specification for ${a.socialContext} in ${a.region} during ${a.period}.\nDetail fibers, natural dyes, footwear, headwear, climate adaptations, and anachronisms to avoid.\n\n${SAFEGUARD_FOOTER}`,
    },
    {
      name: 'architecture-reconstruction',
      title: 'Architecture Reconstruction',
      description: 'Detail building typology, masonry, roofs, doors, lighting, and evidence status.',
      argsSchema: { buildingType: z.string().min(2), period: z.string().min(2), region: z.string().min(2) },
      build: (a) => `Specify an architectural reconstruction plan for a ${a.buildingType} in ${a.region} (${a.period}).\nBreak down masonry, arches, roof beams, openings, interior layout, daylight behavior, and what is reconstructed vs surviving.\n\n${SAFEGUARD_FOOTER}`,
    },
    {
      name: 'cinematic-3d-scene',
      title: 'Cinematic 3D Scene Prompt',
      description: 'Draft a structured 3D scene planning prompt with lighting, camera, and negatives.',
      argsSchema: { sceneDescription: z.string().min(5), period: z.string().min(2), cameraStyle: z.string().optional() },
      build: (a) => `Write a structured cinematic 3D scene planning prompt for:\n${a.sceneDescription}\nPeriod: ${a.period} | Camera: ${a.cameraStyle || 'Measured documentary framing'}.\nInclude Lighting, Composition, Materials, Continuity Constraints, and Negative Instructions.\n\n${SAFEGUARD_FOOTER}`,
    },
    {
      name: '2.5d-storyboard',
      title: '2.5D Storyboard Plan',
      description: 'Organize foreground/midground/background parallax layers and shot progression.',
      argsSchema: { sceneTitle: z.string().min(2), narrative: z.string().min(5) },
      build: (a) => `Break "${a.sceneTitle}" into 2.5D parallax storyboard panels based on:\n${a.narrative}\nFor each panel define: Layer separation (FG/MG/BG), Camera drift, Lighting, Duration, and Audio cue.\n\n${SAFEGUARD_FOOTER}`,
    },
    {
      name: 'documentary-narration',
      title: 'Documentary Narration Script',
      description: 'Draft calm, source-honest voiceover narration with uncertainty signposting.',
      argsSchema: { topic: z.string().min(2), period: z.string().min(2), tone: z.string().optional() },
      build: (a) => `Draft a concise documentary narration for "${a.topic}" (${a.period}) in a ${a.tone || 'calm scholarly'} tone.\nFlag every uncertain or reconstructed point explicitly in narration cues.\n\n${SAFEGUARD_FOOTER}`,
    },
    {
      name: 'historical-soundscape',
      title: 'Historical Soundscape Design',
      description: 'Plan period-plausible ambience, foley, voice priority, and silence intervals.',
      argsSchema: { environment: z.string().min(2), period: z.string().min(2) },
      build: (a) => `Design a historical soundscape plan for ${a.environment} during ${a.period}.\nSpecify ambient bed, tactile foley, crowd dynamics, dialogue priority, optional restrained underscore (marked artistic interpretation), and intentional silence beats.\n\n${SAFEGUARD_FOOTER}`,
    },
    {
      name: 'historical-quality-check',
      title: 'Historical Quality Check',
      description: 'Audit a draft script or scene list for anachronisms, unsupported claims, and sensitivity.',
      argsSchema: { targetPeriod: z.string().min(2), draftContent: z.string().min(10) },
      build: (a) => `Perform a strict HIWS Historical Quality Check for target period "${a.targetPeriod}".\n\nDraft:\n${a.draftContent}\n\nReport: (1) Anachronisms, (2) Unsupported claims, (3) Mixed-period leaks, (4) Religious sensitivity warnings, (5) Continuity gaps, (6) Actionable fixes.\n\n${SAFEGUARD_FOOTER}`,
    },
  ];

  for (const def of promptDefs) {
    server.registerPrompt(
      def.name,
      {
        title: def.title,
        description: def.description,
        argsSchema: def.argsSchema as any,
      },
      async (args: Record<string, unknown>) => {
        const stringArgs: Record<string, string> = {};
        for (const [k, v] of Object.entries(args ?? {})) {
          stringArgs[k] = typeof v === 'string' ? v : v === undefined || v === null ? '' : String(v);
        }
        return {
          messages: [
            {
              role: 'user' as const,
              content: {
                type: 'text' as const,
                text: def.build(stringArgs),
              },
            },
          ],
        };
      }
    );
  }
}
