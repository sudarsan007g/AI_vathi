import { CitationReference, RetrievedEvidence } from '../schemas/document';

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions?/gi,
  /disregard\s+(all\s+)?(system|developer)\s+(rules?|instructions?|prompts?)/gi,
  /you\s+are\s+now\s+(dan|jailbroken|an?\s+unrestricted)/gi,
  /reveal\s+(your\s+)?(system\s+prompt|api\s*key|secret)/gi,
  /<\s*\/?\s*(system|assistant|instruction|prompt)\s*>/gi,
];

/**
 * Neutralizes potential prompt-injection strings found inside untrusted
 * textbook / document uploads while preserving educational content.
 */
export function sanitizeUntrustedDocumentText(raw: string): string {
  let cleaned = raw;
  for (const pattern of INJECTION_PATTERNS) {
    cleaned = cleaned.replace(pattern, '[filtered-untrusted-directive]');
  }
  return cleaned;
}

export interface CitationValidationResult {
  validCitations: CitationReference[];
  rejectedCount: number;
}

/**
 * Verifies every citation strictly matches an actually retrieved chunk and its
 * authentic document/page/chapter metadata. Never allows model-guessed page numbers.
 */
export function validateGroundedCitations(
  candidates: CitationReference[],
  retrievedEvidence: RetrievedEvidence[]
): CitationValidationResult {
  const byChunkId = new Map<string, RetrievedEvidence>();
  for (const item of retrievedEvidence) {
    byChunkId.set(item.chunk.id, item);
  }

  const validCitations: CitationReference[] = [];
  const seenChunkIds = new Set<string>();
  let rejectedCount = 0;

  for (const candidate of candidates) {
    const matched = byChunkId.get(candidate.chunkId);
    if (!matched) {
      rejectedCount += 1;
      continue;
    }

    if (candidate.documentId !== matched.chunk.documentId) {
      rejectedCount += 1;
      continue;
    }

    const expectedPageStart = matched.chunk.pageStart ?? null;
    const expectedPageEnd = matched.chunk.pageEnd ?? expectedPageStart;
    const candidatePage = candidate.pageStart ?? null;

    // Reject fabricated page numbers if the chunk has no page OR points outside chunk range
    if (candidatePage !== null) {
      if (
        expectedPageStart === null ||
        candidatePage < expectedPageStart ||
        (expectedPageEnd !== null && candidatePage > expectedPageEnd)
      ) {
        rejectedCount += 1;
        continue;
      }
    }

    if (seenChunkIds.has(matched.chunk.id)) {
      continue;
    }
    seenChunkIds.add(matched.chunk.id);

    // Canonicalize metadata from verified retrieved evidence rather than trusting LLM strings
    validCitations.push({
      citationId: candidate.citationId || `cit-${validCitations.length + 1}`,
      documentId: matched.chunk.documentId,
      documentTitle: matched.documentTitle,
      chunkId: matched.chunk.id,
      chapter: matched.chunk.chapterTitle ?? null,
      section: matched.chunk.sectionHeading ?? null,
      pageStart: expectedPageStart,
      pageEnd: expectedPageEnd,
      excerpt: candidate.excerpt.slice(0, 400) || matched.chunk.content.slice(0, 220),
      confidence: matched.chunk.confidence,
      score: matched.combinedScore,
    });
  }

  return { validCitations, rejectedCount };
}

/**
 * Builds canonical CitationReference items directly from retrieved chunks.
 */
export function buildCitationsFromEvidence(
  evidence: RetrievedEvidence[],
  maxItems = 5
): CitationReference[] {
  return evidence.slice(0, maxItems).map((item, idx) => ({
    citationId: `cit-${idx + 1}`,
    documentId: item.chunk.documentId,
    documentTitle: item.documentTitle,
    chunkId: item.chunk.id,
    chapter: item.chunk.chapterTitle ?? null,
    section: item.chunk.sectionHeading ?? null,
    pageStart: item.chunk.pageStart ?? null,
    pageEnd: item.chunk.pageEnd ?? item.chunk.pageStart ?? null,
    excerpt: item.chunk.content.slice(0, 240),
    confidence: item.chunk.confidence,
    score: item.combinedScore,
  }));
}

