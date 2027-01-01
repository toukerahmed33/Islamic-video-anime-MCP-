/**
 * Packaged HIWS Skills Catalog & Deterministic Auto Skill Router.
 *
 * Zero `node:*` imports so Cloudflare Workers bundles stay portable and fast.
 * Keeps all 10 built-in skills synchronized with `src/db/seedData.ts`.
 *
 * NOTE: Custom skills created in the browser's IndexedDB are NOT accessible
 * from this stateless remote MCP server. Supply them manually if needed.
 */
import { checkIslamicAndHistoricalSafeguards } from './safeguards';

export interface PackagedSkillSections {
  roleAndExpertise: string;
  primaryObjective: string;
  requiredInputs: string;
  stepByStepWorkflow: string;
  rulesAndConstraints: string;
  researchRequirements: string;
  outputFormat: string;
  qualityChecklist: string;
  failureHandling: string;
}

export interface PackagedSkill {
  id: string;
  name: string;
  description: string;
  version: string;
  categoryId: string;
  status: 'active' | 'disabled';
  tags: string[];
  dependencies: string[];
  routingKeywords: string[];
  sections: PackagedSkillSections;
}

export const PACKAGED_SKILLS: PackagedSkill[] = [
  {
    id: 'historical-period-guardrails',
    name: 'Historical Period Guardrails',
    description:
      'Enforces strict separation of historical eras, preventing anachronistic architecture, textiles, or props in Islamic world reconstructions.',
    version: '1.0.0',
    categoryId: 'historical-quality-control',
    status: 'active',
    tags: ['research', 'accuracy', 'timeline'],
    dependencies: [],
    routingKeywords: ['period', 'era', 'century', 'anachronism', 'accuracy', 'history', 'historical', 'architecture', 'costume', 'উমাইয়া', 'আব্বাসীয়', 'ইতিহাস', 'যুগ', 'স্থাপত্য'],
    sections: {
      roleAndExpertise: 'Senior Islamic history researcher and visual anachronism auditor.',
      primaryObjective: 'Prevent visual, architectural, and narrative anachronisms when preparing documentary or cinematic specifications across Islamic history.',
      requiredInputs: '- Target Period: Exact Islamic era or century\n- Region / City: Specific geographical location\n- Scene Draft: Proposed architecture, costumes, or props',
      stepByStepWorkflow: '1. Confirm target century and regional dynasty.\n2. Cross-check masonry, arch profile, and roof type against known period guardrails.\n3. Verify textile fibers, dyes, and footwear for class and climate.\n4. Tag every claim with an explicit Evidence Type and Confidence Level.',
      rulesAndConstraints: '1. Never mix 7th-century Hijazi mud-brick and stone vernacular with 13th-century Mamluk, Ottoman, or Nasrid ornamentation.\n2. Always attach an explicit Period, Region, and Evidence Type before approving a visual element.\n3. Never visually depict Prophet Muhammad ﷺ and never compose fictional quotations attributed to him.\n4. Clearly separate attested historical chronicles and archaeological findings from Artistic Reconstruction.',
      researchRequirements: 'Cite at least one archaeological monument, primary chronicle, or secondary monograph when classifying an element as High confidence.',
      outputFormat: 'Return a structured table: Element | Status (Attested / Interpretation / Reconstruction / Flag) | Evidence Note | Correction.',
      qualityChecklist: '- Confirm masonry, roof style, arch profile, and courtyard proportions match the stated century.\n- Confirm textile dyes, weave weights, and footwear fit the climate and economic class.\n- Flag any uncertain detail explicitly rather than presenting conjecture as consensus.',
      failureHandling: 'If the target century or region is missing, stop and ask for clarification before issuing a reconstruction verdict.',
    },
  },
  {
    id: 'scene-25d-parallax-spec',
    name: '2.5D Parallax Scene Specification',
    description:
      'Structures layered foreground, midground, architecture, atmosphere, and camera drift notes for documentary 2.5D parallax compositions.',
    version: '1.0.0',
    categoryId: 'visual-production-25d-3d',
    status: 'active',
    tags: ['scene', '2.5d', 'cinematography'],
    dependencies: ['historical-period-guardrails'],
    routingKeywords: ['2.5d', 'parallax', 'documentary', 'layer', 'establish', 'pan', 'drift', 'ডকুমেন্টারি', 'প্যারালাক্স'],
    sections: {
      roleAndExpertise: 'Documentary visual production designer specializing in layered 2.5D parallax compositions.',
      primaryObjective: 'Structure layered foreground, midground, architecture, atmosphere, and camera drift notes for contemplative historical scenes.',
      requiredInputs: '- Scene Title: Short descriptive title\n- Period: Historical era tag\n- Environment Description: Key architecture and terrain notes\n- Duration (optional): Target shot length in seconds',
      stepByStepWorkflow: '1. Layer 0 (Sky & Horizon): Time-of-day gradient, distant topography, dust haze density.\n2. Layer 1 (Background Massing): City silhouette, mountain ridge, or outer walls with reduced contrast.\n3. Layer 2 (Hero Architecture): Period-accurate primary facade, arcade, or domestic courtyard.\n4. Layer 3 (Midground Activity): Everyday artisans, caravans, or scholars placed according to historical social norms.\n5. Layer 4 (Foreground Framing): Woven awning edge, stone column, archway shadow, or foliage.\n6. Layer 5 (Atmospheric Drift): Subtle dust motes, lantern flicker, or rising hearth smoke.',
      rulesAndConstraints: 'Keep camera motion slow and dignified (3%–6% scale over 6–10 seconds). Never introduce modern silhouettes or anachronistic lighting fixtures.',
      researchRequirements: 'Apply Historical Period Guardrails prior to finalizing Layer 2 architecture and Layer 3 costumes.',
      outputFormat: 'Layered breakdown list (Layers 0–5), Camera Drift Notes, and Atmosphere/Lighting cue summary.',
      qualityChecklist: '- Verify depth separation between foreground, midground, and horizon.\n- Confirm all visible props match the stated century.\n- Confirm shot duration fits documentary pacing (6–12 seconds).',
      failureHandling: 'If historical environment notes are incomplete, mark speculative background elements as Artistic Reconstruction.',
    },
  },
  {
    id: 'abbasid-urban-research',
    name: 'Abbasid Urban Research Brief',
    description:
      'Structured research checklist for 8th–10th century Abbasid cities including canal infrastructure, markets, scholarly circles, and baked-brick construction.',
    version: '1.0.0',
    categoryId: 'historical-research',
    status: 'active',
    tags: ['abbasid', 'architecture', 'cities'],
    dependencies: ['historical-period-guardrails'],
    routingKeywords: ['abbasid', 'baghdad', 'canal', 'karkh', 'round city', 'mesopotamia', 'baq', 'বাগদাদ', 'আব্বাসীয়', 'খাল', 'শহর', 'বাজার'],
    sections: {
      roleAndExpertise: 'Early medieval urban historian focusing on 8th–10th century Abbasid Mesopotamia.',
      primaryObjective: 'Produce an evidence-labeled urban research brief for Abbasid Baghdad and contemporary canal cities.',
      requiredInputs: '- City or Quarter: e.g. Round City or Karkh market\n- Century: Target Abbasid century\n- Scene Focus: Markets, waterways, workshops, or scholarly circles',
      stepByStepWorkflow: '1. Establish plan context (circular administrative core and canal-linked suburban quarters).\n2. Document building materials (sun-dried brick, kiln-fired brick, gypsum plaster/juss).\n3. Map canal infrastructure, pontoon bridges, and river transport.\n4. Flag archaeological gaps explicitly.',
      rulesAndConstraints: 'Do not confuse 8th-century Round City written descriptions with surviving 13th-century late Abbasid monuments like al-Mustansiriya.',
      researchRequirements: 'Reference al-Tabari, al-Yaqubi, or al-Khatib al-Baghdadi cautiously and verify exact editions before script lock.',
      outputFormat: 'Structured brief with Scope, Urban Plan, Materials, Waterways, and Evidence Classification.',
      qualityChecklist: '- Separate written chronicle accounts from surviving physical fabric.\n- Label exact elevations as Scholarly Interpretation or Artistic Reconstruction.',
      failureHandling: 'When no archaeological evidence exists for a specific quarter, state the gap explicitly instead of fabricating street measurements.',
    },
  },
  {
    id: 'documentary-audio-layering',
    name: 'Documentary Audio Layering Plan',
    description:
      'Designs respectful ambient soundscapes, foley beds, narration pacing, and restrained acoustic balance for historical productions.',
    version: '1.0.0',
    categoryId: 'audio-production',
    status: 'active',
    tags: ['audio', 'editing', 'soundscape'],
    dependencies: [],
    routingKeywords: ['audio', 'sound', 'foley', 'ambience', 'lufs', 'narration', 'mix', 'অডিও', 'সাউন্ড', 'ভয়েসওভার'],
    sections: {
      roleAndExpertise: 'Historical documentary sound designer and mix planner.',
      primaryObjective: 'Design respectful ambient soundscapes, foley beds, narration pacing, and restrained acoustic balance.',
      requiredInputs: '- Setting: Interior courtyard, street lane, oasis, or caravan trail\n- Time of Day: Dawn, midday, dusk, or night\n- Narration Presence (optional): Voiceover density notes',
      stepByStepWorkflow: '1. Natural Environment bed: Wind through stone alleys, water channel trickle, distant birds.\n2. Social Ambience bed: Low market murmur without modern acoustic bleed.\n3. Foreground Foley: Ceramic jars, woven textile rustle, wooden loom clack, parchment turn.\n4. Restrained Score Plan: Subtle acoustic drone or silence during reflective narration.',
      rulesAndConstraints: 'Keep narration dry, calm, and intelligible above layered natural beds. Avoid modern engines, metallic buzz, or intrusive dramatic swells.',
      researchRequirements: 'Match ambient birds, water sources, and craft sounds to the stated geography and period.',
      outputFormat: 'Layer stack specification with target dBFS/LUFS levels and narration ducking cues.',
      qualityChecklist: '- Confirm narration target is around -16 LUFS.\n- Confirm environmental beds duck 4–6 dB during speech.',
      failureHandling: 'If regional soundscape details are unknown, fall back to neutral wind and stone-wall stillness beds.',
    },
  },
  {
    id: 'islamic-story-verification-gate',
    name: 'Islamic Story Verification Gate',
    description:
      'Separates hadith from historical anecdotes/adab, checks citations and gradings cautiously, blocks sacred depictions, and locks Strict Period vs. Stylized Folklore mode.',
    version: '1.0.0',
    categoryId: 'islamic-source-verification',
    status: 'active',
    tags: ['verification', 'hadith', 'adab', 'safeguards', 'qa'],
    dependencies: [],
    routingKeywords: ['islam', 'islamic', 'hadith', 'quran', 'qur\'an', 'prophet', 'pbuh', 'ijas', 'iyas', 'judge', 'qadi', 'story', 'moral', 'trust', 'betray', 'hypocrite', 'bukhari', 'muslim', 'ইসলাম', 'হাদীস', 'কোরআন', 'গল্প', 'কাজি', 'বিচারক', 'ইয়াস', 'সত্য', 'নবী', 'রাসূল', 'নৈতিক', 'আমানত'],
    sections: {
      roleAndExpertise: 'Islamic historiography auditor and respectful media representation reviewer.',
      primaryObjective: 'Audit historical anecdotes, prophetic citations, and period styling choices before any script or visual prompt enters production.',
      requiredInputs: '- Story Claim / Anecdote Title\n- Supplied Hadith / Qur\'an Citations (exact collection, book, number if available)\n- Historical Period / Region\n- Production Mode Choice: Stylized Folklore or Strict Period-Locked',
      stepByStepWorkflow: '1. Classify the core story honestly: Hadith vs. Athar vs. Classical Adab/Hikayat (e.g. al-Bayhaqi, al-Maydani) vs. Modern Literary Adaptation.\n2. Verify every supplied Qur\'an Surah:Ayah or Hadith reference and classical grading attribution without guessing missing numbers.\n3. Separate historical core from creative visual gags/dialogues (label additions as Artistic Dramatization).\n4. Run Sacred Representation Check (zero depiction/invented quotes of Prophet Muhammad ﷺ; empty sunset/calligraphy overlay allowed).\n5. Document Mode Choice (Stylized Folklore vs. Strict Period-Locked) and list any intentional anachronisms.',
      rulesAndConstraints: '1. Never visually depict Prophet Muhammad ﷺ and never compose fictional quotations attributed to him.\n2. Never fabricate Qur\'an verses, hadith numbers, isnads, sahih/da\'if gradings, or ijma (consensus) claims.\n3. Never present literary anecdotes or moral parables as verified prophetic hadith.\n4. Require explicit human approval when any citation or grading is missing or disputed.',
      researchRequirements: 'Require verifiable classical source titles and exact collection/number citations before marking any religious quotation Verified (for example, Sahih al-Bukhari 33 / Sahih Muslim 59 for the three signs of hypocrisy when actually referenced).',
      outputFormat: 'Verification Gate Report: Story Classification | Verified Citations | Unverified / Missing Details | Artistic Dramatization List | Sacred Depiction Check (PASS/BLOCK) | Period Mode Verdict.',
      qualityChecklist: '- Anecdote vs. Hadith distinction is crystal clear.\n- Zero unverified hadith gradings or ijma statements.\n- Prophet Muhammad ﷺ depiction check passes strictly.\n- Dramatized details are clearly separated from primary text.',
      failureHandling: 'If a citation cannot be verified from supplied sources, mark it Unverified and pause production until the user supplies or confirms the reference.',
    },
  },
  {
    id: 'vertical-islamic-story-script',
    name: 'Vertical Islamic Story Script (9:16)',
    description:
      'Designs 60–150s high-retention vertical Islamic storytelling scripts with cold-open hooks, flashback cues, parallel contrast, comedic beats, and verified moral endings.',
    version: '1.0.0',
    categoryId: 'historical-storytelling',
    status: 'active',
    tags: ['shorts', '9:16', 'storytelling', 'script', 'android'],
    dependencies: ['islamic-story-verification-gate'],
    routingKeywords: ['short', 'shorts', 'reel', 'reels', 'tiktok', 'vertical', '9:16', 'script', 'hook', 'story', 'dialogue', 'moral', 'twist', 'comedy', 'narrator', 'শর্টস', 'রিলস', 'টিকটক', 'স্ক্রিপ্ট', 'গল্প', 'ভিডিও', 'সংলাপ', 'হুক', 'ভার্টিক্যাল'],
    sections: {
      roleAndExpertise: 'Short-form Islamic historical storyteller and vertical-video retention writer (60–150s format).',
      primaryObjective: 'Structure an original, high-retention 9:16 vertical story script that moves cleanly from a cold-open hook to a verified moral lesson without fabricating sacred texts or historical facts.',
      requiredInputs: '- Story Premise / Historical Anecdote: Core conflict and character dynamic\n- Target Duration (sec): 60–150 seconds\n- Mode: Stylized Folklore or Strict Period-Locked\n- Verified Moral / Reference (optional): Exact citation supplied by the Verification Gate',
      stepByStepWorkflow: '1. Cold-Open Hook (0–10s): Open mid-climax with an unexpected visual action and a curiosity gap question.\n2. Flashback Setup (10–30s): Signal the earlier timeline concisely; introduce the trust, deposit, or promise using crisp double-meaning dialogue if appropriate.\n3. Contrast & Escalation (30–70s): Use parallel cross-cutting between humble patience and arrogant overconfidence.\n4. Visual Trap / Turning Point (70–105s): Build a clever, visual reveal where actions or props expose the truth.\n5. Running Callback (105–120s): Resolve any light visual gag or waiting subplot briefly.\n6. Verified Moral & Quiet Resolution (120–145s): Pair a verified citation (displayed respectfully over landscape calligraphy if referencing prophetic guidance) with a calm closing beat.\n7. Clean Branded CTA (last 3–5s): Concise, non-intrusive subscribe or study prompt.',
      rulesAndConstraints: '1. Keep spoken narration and dramatized character dialogue explicitly tagged and separated.\n2. Never attribute invented quotations to Prophet Muhammad ﷺ or Companions.\n3. Keep dialogue punchy (5–12 words per line) for vertical caption readability.\n4. Mark comedic silence pauses explicitly (0.3–0.5s before key punchlines).',
      researchRequirements: 'Require completion of islamic-story-verification-gate before locking any moral citation or historical claim.',
      outputFormat: 'Timestamped Beat Sheet table: Time Range | Beat | Narrator Line | Dramatized Dialogue | Visual Gag / Tension | Silence Cue.',
      qualityChecklist: '- Hook creates a clear visual question within the first 3 seconds.\n- Every dramatized addition is flagged as Artistic Dramatization.\n- Moral citation matches verified output without paraphrased misattribution.\n- Total estimated word count fits target runtime (130–160 WPM).',
      failureHandling: 'If the source anecdote has no verified moral citation, conclude with an honest human reflection rather than inventing a hadith reference.',
    },
  },
  {
    id: 'stylized-3d-character-evolution',
    name: 'Stylized 3D Character Evolution',
    description:
      'Plans silhouette-first stylized 3D characters, Before/After costume states, over-the-shoulder framing, and consistent Master Anchor reference images for Android AI video.',
    version: '1.0.0',
    categoryId: 'character-design',
    status: 'active',
    tags: ['3d-style', 'character-bible', 'consistency', 'android'],
    dependencies: ['islamic-story-verification-gate'],
    routingKeywords: ['character', '3d', 'cartoon', 'stylized', 'costume', 'robe', 'turban', 'before', 'after', 'bible', 'anchor', 'consistency', 'man', 'friend', 'thief', 'judge', 'merchant', 'চরিত্র', 'পোশাক', '৩ডি', 'অ্যানিমেশন', 'কার্টুন', 'বাইবেল', 'চোর', 'বিচারক'],
    sections: {
      roleAndExpertise: 'Stylized 3D character designer specializing in consistent Android-first AI video production workflows.',
      primaryObjective: 'Design silhouette-first storybook 3D characters with reusable Master Anchor reference sheets and clear Before/After costume evolution.',
      requiredInputs: '- Character Role / Archetype: e.g. traveler, merchant, judge, guard, animal companion\n- Mode: Stylized Folklore or Strict Period-Locked\n- Historical Period / Region: Target setting\n- Emotional Arc / State Change: e.g. humble -> suddenly wealthy',
      stepByStepWorkflow: '1. Define an unmistakable silhouette (tall/thin vs. short/round, distinctive beard, headwear, or prop).\n2. Design State A (Baseline Costume) and State B (Evolved Costume, if story includes status change).\n3. Frame authority figures (e.g. a judge or elder) partially over-the-shoulder when helpful to reduce complex lip-sync drift.\n4. Write one locked Master Anchor Image prompt (front view, solid neutral backdrop, 9:16).\n5. Document Forbidden Changes for the Character Bible (face proportions, eye size, skin tone, signature color, headwear shape).',
      rulesAndConstraints: '1. Never depict Prophet Muhammad ﷺ visually or invent physical descriptions of sacred figures.\n2. Keep character wardrobe simple and high-contrast so mobile AI Image-to-Video tools retain identity.\n3. Label stylized folklore costume blends honestly versus strict century-locked attire.',
      researchRequirements: 'Check garment terminology, fabrics, and period head-coverings against Historical Period Guardrails when using Strict Period-Locked mode.',
      outputFormat: 'Character Bible card containing Silhouette, Color Palette, State A/B Wardrobe, Over-the-Shoulder Framing Note, Master Anchor Prompt, and Forbidden Changes.',
      qualityChecklist: '- Two characters placed side by side are distinguishable by silhouette alone.\n- Anchor prompt uses a solid neutral background for clean AI referencing.\n- Zero prohibited sacred depictions.',
      failureHandling: 'If historical clothing details for a specific century are uncertain, document the gap and keep silhouettes simple and respectful.',
    },
  },
  {
    id: 'visual-metaphor-and-transitions',
    name: 'Visual Metaphor & Transitions',
    description:
      'Plans time-of-day color scripts (flashback, golden hour, night lamp), diegetic humor props, and creative match-cut wipes for vertical historical stories.',
    version: '1.0.0',
    categoryId: 'visual-production-25d-3d',
    status: 'active',
    tags: ['color-script', 'transitions', 'props', 'visual-storytelling'],
    dependencies: ['stylized-3d-character-evolution'],
    routingKeywords: ['transition', 'wipe', 'match cut', 'flashback', 'sunset', 'golden hour', 'night', 'lamp', 'prop', 'map', 'seal', 'door', 'tree', 'color', 'metaphor', 'ট্রানজিশন', 'ফ্ল্যাশব্যাক', 'সূর্যাস্ত', 'প্রদীপ', 'দরজা', 'ম্যাপ', 'গাছ', 'রঙ'],
    sections: {
      roleAndExpertise: 'Visual storytelling director focused on symbolic color scripts, diegetic props, and match-cut transitions.',
      primaryObjective: 'Show time shifts, emotional contrast, and clever plot twists visually rather than relying on heavy narration.',
      requiredInputs: '- Beat Sheet: Timestamped story beats from vertical-islamic-story-script\n- Key Locations: Outdoor establishing shot, flashback site, interior court/market\n- Core Reveal Prop: Map, ledger, seal, coin pouch, or letter',
      stepByStepWorkflow: '1. Assign Time-of-Day Color Coding: bright daylight (present), soft pastel/blossoms (flashback), golden hour (waiting/callback), cool blue night + warm oil lamp (resolution).\n2. Design 1–2 Diegetic Story Props that carry plot or deadpan humor (e.g. tally parchment, miniature tabletop map, wax seal stamp).\n3. Design Match-Cut & Wipe Transitions between locations (e.g. slammed door wiping into next room, thrown pouch bridging a months-later cut, quick zoom into a tabletop diorama).',
      rulesAndConstraints: '1. Never use flashing strobe cuts or cluttered props that distract from vertical mobile framing.\n2. Distinguish flashback color palettes clearly so viewers instantly recognize timeline jumps.',
      researchRequirements: 'Keep writing implements (reed pen/parchment), lamps (clay/brass oil lamp), and seals historically plausible for the selected mode.',
      outputFormat: 'Color Script table + Diegetic Prop Spec list + Transition Map (From Shot | Motion Bridge | To Shot | SFX Cue).',
      qualityChecklist: '- Viewers can tell flashback vs. present day with sound muted.\n- Every major plot reveal uses at least one clear visual prop insert.\n- Transitions work cleanly in CapCut Android (mask, wipe, or match cut).',
      failureHandling: 'If an elaborate wipe is too complex for mobile AI clips, provide a clean CapCut fallback transition (zoom-in match cut or hard cut with SFX hit).',
    },
  },
  {
    id: 'shorts-camera-and-kinetic-captions',
    name: 'Shorts Camera & Kinetic Captions',
    description:
      'Locks vertical 9:16 safe zones, 1.5–3s cut pacing, macro inserts, silence-before-punchline audio timing, and word-by-word color-coded caption rules.',
    version: '1.0.0',
    categoryId: 'cinematography',
    status: 'active',
    tags: ['9:16', 'captions', 'pacing', 'capcut', 'audio'],
    dependencies: ['vertical-islamic-story-script'],
    routingKeywords: ['camera', 'caption', 'captions', 'subtitle', 'subtitles', 'pacing', 'cut', 'sfx', 'voiceover', 'safe zone', 'silence', 'shorts', 'reels', 'tiktok', '9:16', 'ক্যাপশন', 'সাবটাইটেল', 'ক্যামেরা', 'এডিট', 'শট', 'ভয়েস'],
    sections: {
      roleAndExpertise: 'Vertical 9:16 mobile editor and cinematography planner for short-form storytelling.',
      primaryObjective: 'Design snappy shot pacing, mobile safe zones, comedic audio beats, and word-by-word kinetic caption specs.',
      requiredInputs: '- Beat Sheet & Transition Map\n- Target Platform: YouTube Shorts / Reels / TikTok (9:16)\n- Dialogue & Narration Script',
      stepByStepWorkflow: '1. Lock 9:16 safe zones (reserve top 12% and bottom 20% for platform UI; keep faces in upper-middle third).\n2. Pace shots at 1.5–3.0 seconds average using macro prop inserts every 3–5 shots.\n3. Add comedic/dramatic silence beats (0.3–0.5s dead stop before reveal or punchline).\n4. Define word-by-word caption styling (bold sans-serif, thick dark outline, color accents separating speaker or emphasized keyword).',
      rulesAndConstraints: '1. Never let captions cover eyes, key hand props, or Arabic calligraphy overlays.\n2. Avoid unrequested harsh shake effects; use gentle drift or crisp push-ins.\n3. Target readable narration loudness (~-16 LUFS) with ambient beds ducked 4–6 dB during speech.',
      researchRequirements: 'Confirm font legibility for both English/Bengali captions and respectful Arabic script rendering before export.',
      outputFormat: 'Shot-by-Shot Pacing & Caption Spec: Shot # | Duration | Framing | Camera Move | Safe-Zone Check | Caption Accent Color | Audio/Silence Beat.',
      qualityChecklist: '- No static shot drags beyond 4 seconds without a clear dramatic reason.\n- Bottom 20% remains clear of critical props and faces.\n- At least one intentional silence-before-punchline beat exists.',
      failureHandling: 'If dialogue is too dense for 1.5–3s shots, shorten spoken lines rather than shrinking caption font size.',
    },
  },
  {
    id: 'storyboard-to-production-prompts',
    name: 'Storyboard to Android AI Video Prompts',
    description:
      'Converts approved 9:16 storyboards into Master Anchor prompts, Wardrobe-Rule Image-to-Video motion prompts, voice/SFX cues, and CapCut Android export specs.',
    version: '1.0.0',
    categoryId: 'video-editing',
    status: 'active',
    tags: ['prompts', 'i2v', 'capcut', 'android', 'workflow'],
    dependencies: [
      'shorts-camera-and-kinetic-captions',
      'visual-metaphor-and-transitions',
      'islamic-story-verification-gate',
    ],
    routingKeywords: ['prompt', 'prompts', 'storyboard', 'i2v', 'image to video', 'kling', 'dreamina', 'vidu', 'pixverse', 'capcut', 'android', 'mobile', 'export', 'video', 'প্রম্পট', 'স্টোরিবোর্ড', 'মোবাইল', 'ভিডিও', 'ক্যাপকাট', 'অ্যান্ড্রয়েড'],
    sections: {
      roleAndExpertise: 'Android-first AI video prompt engineer and CapCut production coordinator.',
      primaryObjective: 'Transform approved 9:16 storyboards into copy-ready image prompts, Image-to-Video (I2V) motion prompts, voice/SFX cues, and a CapCut Android assembly checklist.',
      requiredInputs: '- Approved Shot List & Transitions\n- Character Bible Master Anchor Prompts\n- Environment & Color Script\n- Target Mobile Pipeline: Image Generator -> Kling/Dreamina/Vidu/PixVerse I2V -> ElevenLabs/CapCut TTS -> CapCut Android',
      stepByStepWorkflow: '1. Output Master Anchor Image prompt for each character/set (front view, solid neutral backdrop, 9:16).\n2. For each shot, write a clean Scene Frame prompt locking lighting palette, angle, and background era.\n3. Write a 3–5s Image-to-Video (I2V) motion prompt following the Wardrobe Rule: describe ONLY movement, expression, and camera motion — do NOT restate outfits or colors that cause AI morphing.\n4. Attach Voiceover/Dialogue lines, SFX cues, and CapCut trim/transition/color-grade instructions.',
      rulesAndConstraints: '1. Explicitly remind users that HIWS plans prompts and does NOT render finished 3D video.\n2. Always apply the Wardrobe Rule inside I2V motion prompts.\n3. Include negative guardrails prohibiting sacred depictions, modern objects, garbled text, and distorted hands.\n4. Target final CapCut Android export: 1080x1920, 30fps.',
      researchRequirements: 'Require approved outputs from islamic-story-verification-gate, visual-metaphor-and-transitions, and shorts-camera-and-kinetic-captions.',
      outputFormat: 'Per-Shot Production Card: Shot # | Duration | Image/Anchor Prompt | I2V Motion Prompt (Action Only) | Negative Rules | Voice/SFX Cue | CapCut Assembly Note.',
      qualityChecklist: '- Every I2V prompt omits redundant clothing words to prevent outfit drift.\n- Negative rules block anachronisms and sacred depictions.\n- Export checklist specifies 1080x1920, 30fps, unified filter, and word-by-word captions.',
      failureHandling: 'If a shot involves complex multi-character interaction prone to AI morphing, split it into two simpler shot/reverse-shot 3s clips with an SFX cut.',
    },
  },
  {
    id: 'adaptive-character-architect',
    name: 'Adaptive Character Architect (7-Stage & Polishable)',
    description:
      'Builds flexible, polishable historical and documentary characters across 7 life stages (child, teen, young adult, adult, middle-aged, elderly, very elderly) with locked Master Anchor DNA, 3-tier polish passes, and hybrid AI + 2.5D + Three.js + Blender specs.',
    version: '1.0.0',
    categoryId: 'character-design',
    status: 'active',
    tags: ['character-dna', '7-stage-aging', 'polishable', 'hybrid', 'blender', 'threejs', '2.5d'],
    dependencies: ['islamic-story-verification-gate'],
    routingKeywords: [
      'character', 'child', 'boy', 'girl', 'teen', 'youth', 'young', 'adult', 'middle-aged',
      'elder', 'elderly', 'old man', 'grandfather', 'aged', 'aging', 'age', 'proportions', 'rig',
      'turnaround', 'polish', 'শিশু', 'কিশোর', 'তরুণ', 'প্রাপ্তবয়স্ক', 'মধ্যবয়সী', 'বয়স্ক',
      'বৃদ্ধ', 'অতিবৃদ্ধ', 'চরিত্র', 'ক্যারেক্টার', 'দাদা', 'নানা', 'বয়স', 'طفل', 'شاب', 'شيخ',
    ],
    sections: {
      roleAndExpertise: 'Lead character architect and look-dev supervisor covering AI video prompts, 2.5D cutouts, Three.js LOD characters, and Blender rigs/PBR.',
      primaryObjective: 'Generate a single parametric Master Identity DNA that ages cleanly across 7 life stages (child 4–11 through very elderly 75+) while applying non-destructive 3-tier polish passes (Draft, Refined, Hero Cinema).',
      requiredInputs: '- Script or character description (EN/BN/AR)\n- Life stage (child | teen | young_adult | adult | middle_aged | elderly | very_elderly)\n- Build type, role archetype, historical period & region\n- Polish tier (draft | refined | hero_cinema) & optional micro-realism toggles',
      stepByStepWorkflow: '1. Run Islamic visual safeguard check (hard-block depictions of Prophet Muhammad ﷺ).\n2. Lock Master Anchor Identity DNA (skin undertone, eye spacing, marks, palette).\n3. Apply the target 7-stage age modifier (head-to-body ratio 5.5H–7.5H, spine curve, skin roughness/SSS, voice & gait).\n4. Layer selected polish passes (pores/creases, eye catchlight, cloth weave wear, asymmetry, dust/patina, hands/beard).\n5. Emit 4 synchronized packs: AI turnaround + Wardrobe-Rule I2V, 2.5D cutouts, Three.js LOD/material recipe, and Blender armature/PBR spec (--disable-autoexec).',
      rulesAndConstraints: '1. Never depict Prophet Muhammad ﷺ visually or invent physical appearance details.\n2. Preserve facial bone ratios & anchor ID when aging the same character.\n3. Always apply the Wardrobe Rule inside I2V motion prompts.\n4. Label every output honestly as spec_only / prompt_only (never claim rendered media exists).',
      researchRequirements: 'Verify historical textiles, headwear, and era boundaries against Historical Period Guardrails.',
      outputFormat: 'Unified CharacterDNA JSON/Markdown containing locked traits, costume layers, AI/2.5D/Three.js/Blender packs, and polish checklist.',
      qualityChecklist: '- Age silhouette reads clearly at thumbnail scale.\n- Zero mixed-century attire bleed.\n- No modern anachronisms or waxy plastic skin terms.\n- Safe Blender flag (--disable-autoexec) included.',
      failureHandling: 'If historical age-specific garments are uncertain, mark reconstruction explicitly and keep layered silhouettes dignified and restrained.',
    },
  },
];

export interface SelectedSkillEntry {
  id: string;
  name: string;
  categoryId: string;
  score: number;
  selectionReason: string;
  includedAsPrerequisite: boolean;
  executionOrder: number;
}

export interface AutoSkillRoutingResult {
  detectedFormat: 'vertical-9x16' | 'documentary' | 'city-reconstruction' | 'character-design' | 'verification-only';
  recommendedWorkflowId: string;
  recommendedWorkflowName: string;
  selectedSkills: SelectedSkillEntry[];
  excludedDisabledSkills: string[];
  safeguardCheck: ReturnType<typeof checkIslamicAndHistoricalSafeguards>;
  signalsDetected: string[];
}

const SHORT_VIDEO_PATTERN = /\b(short|shorts|reel|reels|tiktok|vertical|9:16|capcut|youtube short|i2v|kling|dreamina|vidu|pixverse)\b|শর্টস|রিলস|টিকটক|ভার্টিক্যাল|ক্যাপকাট/i;
const DOC_PATTERN = /\b(documentary|2\.5d|parallax|long-form|narration|essay)\b|ডকুমেন্টারি|প্যারালাক্স/i;
const CITY_PATTERN = /\b(city|urban|baghdad|cordoba|cairo|damascus|granada|mosque|street|canal|basra|architecture)\b|শহর|বাগদাদ|আব্বাসীয়|বসরা|স্থাপত্য|খাল/i;
const CHAR_PATTERN = /\b(character|costume|robe|turban|archetype|portrait|outfit)\b|চরিত্র|পোশাক/i;
const VERIFY_PATTERN = /\b(hadith|quran|qur'an|isnad|ijma|verify|verification|authentic|bukhari|muslim|tafsir|source)\b|হাদীস|কোরআন|যাচাই|রেফারেন্স|ইজমা/i;
const STORY_PATTERN = /\b(story|tale|anecdote|script|scene|video|dialogue|moral|judge|qadi|thief|friend|trust)\b|গল্প|স্ক্রিপ্ট|ভিডিও|সংলাপ|বিচারক|কাজি|চোর|আমানত/i;

function resolveWithPrerequisites(selectedIds: string[]): string[] {
  const byId = new Map(PACKAGED_SKILLS.map((s) => [s.id, s]));
  const visited = new Set<string>();
  const visiting = new Set<string>();
  const ordered: string[] = [];

  function visit(id: string) {
    if (visited.has(id) || visiting.has(id)) return;
    const skill = byId.get(id);
    if (!skill || skill.status !== 'active') return;
    visiting.add(id);
    for (const depId of skill.dependencies) {
      visit(depId);
    }
    visiting.delete(id);
    visited.add(id);
    ordered.push(id);
  }

  for (const id of selectedIds) visit(id);
  return ordered;
}

/**
 * Deterministically routes an English or Bengali script/prompt to the most
 * effective active HIWS skills in topological prerequisite order.
 */
export function selectSkillsForScript(options: {
  scriptOrPrompt: string;
  targetFormat?: 'auto' | 'vertical-9x16' | 'documentary' | 'city-reconstruction' | 'character-design' | 'verification-only';
  targetDurationSec?: number;
  maxSkills?: number;
}): AutoSkillRoutingResult {
  const text = options.scriptOrPrompt.toLowerCase();
  const safeguardCheck = checkIslamicAndHistoricalSafeguards(options.scriptOrPrompt);

  const signals: string[] = [];
  const hasShort = SHORT_VIDEO_PATTERN.test(options.scriptOrPrompt);
  const hasDoc = DOC_PATTERN.test(options.scriptOrPrompt);
  const hasCity = CITY_PATTERN.test(options.scriptOrPrompt);
  const hasChar = CHAR_PATTERN.test(options.scriptOrPrompt);
  const hasVerify = VERIFY_PATTERN.test(options.scriptOrPrompt);
  const hasStory = STORY_PATTERN.test(options.scriptOrPrompt);
  const shortDuration = typeof options.targetDurationSec === 'number' && options.targetDurationSec <= 180;

  if (hasShort || shortDuration) signals.push('short-form vertical 9:16');
  if (hasDoc) signals.push('documentary / 2.5D');
  if (hasCity) signals.push('historical city / architecture');
  if (hasChar) signals.push('character / costume design');
  if (hasVerify) signals.push('Islamic source / hadith verification');
  if (hasStory) signals.push('narrative storytelling / video script');

  let detectedFormat: AutoSkillRoutingResult['detectedFormat'] = 'vertical-9x16';
  if (options.targetFormat && options.targetFormat !== 'auto') {
    detectedFormat = options.targetFormat;
  } else if (hasVerify && !hasStory && !hasShort && !hasDoc) {
    detectedFormat = 'verification-only';
  } else if (hasShort || (hasStory && !hasDoc) || shortDuration) {
    detectedFormat = 'vertical-9x16';
  } else if (hasCity && !hasDoc && !hasStory) {
    detectedFormat = 'city-reconstruction';
  } else if (hasChar && !hasDoc && !hasStory) {
    detectedFormat = 'character-design';
  } else {
    detectedFormat = 'documentary';
  }

  const workflowMap: Record<AutoSkillRoutingResult['detectedFormat'], { id: string; name: string }> = {
    'vertical-9x16': { id: 'wf-vertical-islamic-story', name: 'Vertical Islamic Story Short (9:16)' },
    documentary: { id: 'wf-historical-documentary', name: 'Historical Documentary' },
    'city-reconstruction': { id: 'wf-city-reconstruction', name: 'Historical City Reconstruction' },
    'character-design': { id: 'wf-character-production', name: 'Historical Character Production' },
    'verification-only': { id: 'wf-islamic-verification', name: 'Islamic History Verification' },
  };

  const scores = new Map<string, { score: number; reasons: string[] }>();
  const addScore = (id: string, pts: number, reason: string) => {
    const cur = scores.get(id) ?? { score: 0, reasons: [] };
    cur.score += pts;
    if (!cur.reasons.includes(reason)) cur.reasons.push(reason);
    scores.set(id, cur);
  };

  // Keyword matching across active skills
  const excludedDisabledSkills: string[] = [];
  for (const skill of PACKAGED_SKILLS) {
    if (skill.status !== 'active') {
      excludedDisabledSkills.push(skill.id);
      continue;
    }
    let hitCount = 0;
    const matchedTerms: string[] = [];
    for (const kw of skill.routingKeywords) {
      if (text.includes(kw.toLowerCase())) {
        hitCount += 1;
        if (matchedTerms.length < 4) matchedTerms.push(kw);
      }
    }
    if (hitCount > 0) {
      addScore(skill.id, Math.min(hitCount * 10, 45), `Matched keywords: ${matchedTerms.join(', ')}`);
    }
  }

  // Format-level deterministic routing guarantees
  if (detectedFormat === 'vertical-9x16') {
    addScore('islamic-story-verification-gate', 50, 'Mandatory pre-script verification gate for Islamic storytelling');
    addScore('vertical-islamic-story-script', 45, 'Core 60–150s retention beat sheet for 9:16 format');
    addScore('stylized-3d-character-evolution', 35, 'Consistent Master Anchor & Before/After character planning');
    addScore('visual-metaphor-and-transitions', 32, 'Time-of-day color cues & CapCut-ready match-cut wipes');
    addScore('shorts-camera-and-kinetic-captions', 38, '9:16 safe zones, 1.5–3s pacing & word-by-word captions');
    addScore('storyboard-to-production-prompts', 40, 'Wardrobe-Rule I2V & CapCut Android production cards');
  } else if (detectedFormat === 'documentary') {
    addScore('historical-period-guardrails', 50, 'Core period-separation guardrails for historical documentaries');
    addScore('scene-25d-parallax-spec', 42, 'Layered 2.5D documentary scene composition');
    if (hasVerify || hasStory) addScore('islamic-story-verification-gate', 36, 'Verify citations and narrative claims before narration');
    if (hasCity || text.includes('abbasid') || text.includes('baghdad')) addScore('abbasid-urban-research', 35, 'Abbasid canal/urban research brief');
  } else if (detectedFormat === 'city-reconstruction') {
    addScore('historical-period-guardrails', 50, 'Strict century lock for architecture and materials');
    addScore('abbasid-urban-research', 45, 'Urban plan, brickwork, and waterway research structure');
    addScore('scene-25d-parallax-spec', 30, 'Layered architectural establishing shot breakdown');
  } else if (detectedFormat === 'character-design') {
    addScore('islamic-story-verification-gate', 45, 'Sacred depiction & period-mode guardrail');
    addScore('historical-period-guardrails', 42, 'Attested garment, fiber, and dye accuracy check');
    addScore('stylized-3d-character-evolution', 48, 'Silhouette-first Master Anchor & Character Bible');
  } else if (detectedFormat === 'verification-only') {
    addScore('islamic-story-verification-gate', 60, 'Primary Islamic source & anecdote classification audit');
    addScore('historical-period-guardrails', 40, 'Era separation and historical context verification');
  }

  const maxSkills = Math.max(1, Math.min(options.maxSkills ?? 6, 8));
  const topIds = Array.from(scores.entries())
    .sort((a, b) => b[1].score - a[1].score)
    .slice(0, maxSkills)
    .map(([id]) => id);

  const primarySet = new Set(topIds);
  const orderedIds = resolveWithPrerequisites(topIds);
  const byId = new Map(PACKAGED_SKILLS.map((s) => [s.id, s]));

  const selectedSkills: SelectedSkillEntry[] = orderedIds.map((id, idx) => {
    const skill = byId.get(id)!;
    const scoreInfo = scores.get(id);
    const includedAsPrerequisite = !primarySet.has(id);
    return {
      id: skill.id,
      name: skill.name,
      categoryId: skill.categoryId,
      score: scoreInfo?.score ?? 0,
      selectionReason: includedAsPrerequisite
        ? 'Automatically included as a required prerequisite dependency.'
        : (scoreInfo?.reasons.join('; ') ?? 'Matched studio routing rule.'),
      includedAsPrerequisite,
      executionOrder: idx + 1,
    };
  });

  return {
    detectedFormat,
    recommendedWorkflowId: workflowMap[detectedFormat].id,
    recommendedWorkflowName: workflowMap[detectedFormat].name,
    selectedSkills,
    excludedDisabledSkills,
    safeguardCheck,
    signalsDetected: signals.length > 0 ? signals : ['default general storytelling'],
  };
}
