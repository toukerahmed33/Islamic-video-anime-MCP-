/**
 * Research integrity and respectful representation safeguards for the HIWS MCP server.
 * Pure, runtime-agnostic helpers usable in both Node.js and Cloudflare Workers.
 */

export const STORAGE_BOUNDARY_NOTICE =
  'Built-in packaged server knowledge and/or explicitly supplied user context only. This MCP server does NOT access browser IndexedDB automatically.';

export const SAFEGUARD_RULES = [
  'Never fabricate historical references, bibliographic citations, or page numbers.',
  'Never invent hadith grading (sahih/hasan/daif) or claim scholarly consensus (ijma) without verifiable evidence.',
  'Separate established facts from scholarly interpretations and label uncertain reconstructions explicitly.',
  'Clearly mark fictionalized or dramatized dialogue and narration reconstructions.',
  'Never generate a visual depiction of Prophet Muhammad ﷺ and never invent physical appearance details or quotations attributed to him.',
] as const;

const PROPHET_REF_RE = /\b(prophet\s+muhammad|muhammad\s*(?:ﷺ|pbuh|peace be upon him)|rasul\s*allah|messenger\s+of\s+allah)\b/i;
const VISUAL_REQUEST_RE = /\b(draw|paint|render|generate|portrait|depict|visual|face|appearance|body|silhouette|image|photo|3d\s+model|illustration|actor\s+playing|close[- ]?up|avatar)\b/i;
const FABRICATED_QUOTE_RE = /\b(invent|fictional|imagine|compose|make\s+up|dramatized|write\s+a\s+new)\b.{0,40}\b(quote|hadith|saying|speech|dialogue|words)\b/i;

const MODERN_ANACHRONISMS = [
  'smartphone',
  'iphone',
  'laptop',
  'plastic',
  'neon',
  'led light',
  'electric light',
  'automobile',
  'car engine',
  'airplane',
  'helicopter',
  'asphalt',
  'wristwatch',
  'sunglasses',
  'polyester',
  'nylon',
  'microphone',
  'headphones',
  'concrete skyscraper',
  'glass curtain wall',
  'barcode',
];

const HADITH_GRADING_RE = /\b(sahih|hasan|da'?if|mawdu'?|authentic\s+hadith|weak\s+hadith)\b/i;
const IJMA_CLAIM_RE = /\b(ijma|unanimous\s+consensus|all\s+scholars\s+agree)\b/i;

export interface SafeguardCheckResult {
  blocked: boolean;
  blockReason?: string;
  warnings: string[];
}

export function checkIslamicAndHistoricalSafeguards(text: string): SafeguardCheckResult {
  const warnings: string[] = [];
  const sample = text.trim();
  if (!sample) return { blocked: false, warnings };

  // Strip HIWS canonical prohibition statements so generated prompts don't self-block
  const stripped = sample
    .replace(/never\s+(?:visually\s+)?depict\s+prophet\s+muhammad\s*ﷺ?[^.\n]*/gi, '')
    .replace(/no\s+visual\s+depiction\s+of\s+prophet\s+muhammad\s*ﷺ?[^.\n]*/gi, '')
    .replace(/do\s+not\s+invent\s+(?:the\s+)?physical\s+appearance\s+or\s+(?:fictional\s+)?quotes\s+of\s+prophet\s+muhammad\s*ﷺ?[^.\n]*/gi, '')
    .replace(/never\s+generate\s+a\s+visual\s+depiction\s+of\s+prophet\s+muhammad\s*ﷺ?[^.\n]*/gi, '');

  if (PROPHET_REF_RE.test(stripped)) {
    if (VISUAL_REQUEST_RE.test(stripped)) {
      return {
        blocked: true,
        blockReason:
          'Blocked by HIWS Islamic Visual Safeguard: visual depiction or physical appearance generation of Prophet Muhammad ﷺ is prohibited.',
        warnings: ['Visual depiction of Prophet Muhammad ﷺ is strictly prohibited in HIWS.'],
      };
    }
    if (FABRICATED_QUOTE_RE.test(stripped)) {
      return {
        blocked: true,
        blockReason:
          'Blocked by HIWS Integrity Safeguard: inventing fictional quotes or sayings attributed to Prophet Muhammad ﷺ is prohibited.',
        warnings: ['Never invent or dramatize quotations attributed to Prophet Muhammad ﷺ.'],
      };
    }
    warnings.push(
      'Text references Prophet Muhammad ﷺ: ensure any historical or narrated statements come strictly from verified sources without visual depiction.'
    );
  }

  if (HADITH_GRADING_RE.test(stripped)) {
    warnings.push(
      'Hadith grading terminology detected: verify grading directly against recognized classical/academic collections; HIWS MCP never invents grading.'
    );
  }

  if (IJMA_CLAIM_RE.test(stripped)) {
    warnings.push(
      'Consensus (ijma) language detected: cite authoritative scholarly evidence rather than claiming unanimous consensus without sources.'
    );
  }

  const lower = stripped.toLowerCase();
  const hits = MODERN_ANACHRONISMS.filter((term) => lower.includes(term));
  if (hits.length > 0) {
    warnings.push(`Potential modern anachronism(s) detected: ${hits.join(', ')}.`);
  }

  return { blocked: false, warnings };
}

export function formatToolJson(payload: unknown) {
  return {
    content: [{ type: 'text' as const, text: JSON.stringify(payload, null, 2) }],
    structuredContent: payload as Record<string, unknown>,
  };
}

export function formatToolError(message: string, details?: Record<string, unknown>) {
  const payload = { error: message, ...(details ?? {}) };
  return {
    isError: true,
    content: [{ type: 'text' as const, text: JSON.stringify(payload, null, 2) }],
    structuredContent: payload,
  };
}

export function sanitizeText(value: string, maxLen = 8000): string {
  // Strip C0 control chars except newline/tab while keeping Unicode (ﷺ, Arabic, Bengali)
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').slice(0, maxLen);
}
