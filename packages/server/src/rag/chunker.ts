import crypto from 'node:crypto';
import {
  DEFAULT_UPLOAD_LIMITS,
  DocumentChapter,
  DocumentChunk,
  DocumentPage,
  DocumentType,
} from '@ai-vathi/shared';

export interface ChunkerOptions {
  documentId: string;
  ownerId: string;
  sourceType: DocumentType;
  pages: DocumentPage[];
  chapters: DocumentChapter[];
  maxChars?: number;
  overlapChars?: number;
}

function splitIntoSentences(paragraph: string): string[] {
  const sentences: string[] = [];
  // Keep sentences intact across English (. ? !) and Tamil text without chopping equations
  const parts = paragraph.split(/(?<=[.!?])\s+(?=[A-Z0-9\u0B80-\u0BFF"'(])|\n+/);
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed) sentences.push(trimmed);
  }
  return sentences.length > 0 ? sentences : [paragraph.trim()];
}

function hashChunkContent(text: string): string {
  const normalized = text.trim().replace(/\s+/g, ' ').toLowerCase();
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

export function buildStructureAwareChunks(options: ChunkerOptions): DocumentChunk[] {
  const maxChars = options.maxChars ?? DEFAULT_UPLOAD_LIMITS.chunkMaxChars;
  const overlapChars = options.overlapChars ?? DEFAULT_UPLOAD_LIMITS.chunkOverlapChars;

  const chapterByTitle = new Map<string, DocumentChapter>();
  for (const ch of options.chapters) {
    chapterByTitle.set(ch.title.toLowerCase(), ch);
  }

  // Group pages strictly by chapter boundary so unrelated chapters are never merged
  const groups: Array<{
    chapterKey: string;
    chapterId: string | null;
    chapterTitle: string | null;
    pages: DocumentPage[];
  }> = [];

  for (const page of options.pages) {
    const cleanText = page.textContent.trim();
    if (!cleanText) continue;
    const chTitle = page.chapterTitle?.trim() || null;
    const chObj = chTitle ? chapterByTitle.get(chTitle.toLowerCase()) : undefined;
    const key = chObj?.id || chTitle || '__default__';

    const lastGroup = groups[groups.length - 1];
    if (lastGroup && lastGroup.chapterKey === key) {
      lastGroup.pages.push(page);
    } else {
      groups.push({
        chapterKey: key,
        chapterId: chObj?.id ?? page.chapterId ?? null,
        chapterTitle: chTitle,
        pages: [page],
      });
    }
  }

  const chunks: DocumentChunk[] = [];
  const seenHashes = new Set<string>();
  let chunkIndex = 0;

  for (const group of groups) {
    const segments: Array<{
      text: string;
      pageNumber: number | null;
      sectionHeading: string | null;
      extractionMethod: DocumentPage['extractionMethod'];
      confidence: number;
    }> = [];

    for (const p of group.pages) {
      const paragraphs = p.textContent
        .split(/\n{2,}/)
        .map((s) => s.trim())
        .filter(Boolean);

      for (const para of paragraphs) {
        if (para.length <= maxChars) {
          segments.push({
            text: para,
            pageNumber: p.pageNumber ?? null,
            sectionHeading: p.sectionHeading ?? null,
            extractionMethod: p.extractionMethod,
            confidence: p.confidence,
          });
        } else {
          for (const sentence of splitIntoSentences(para)) {
            if (sentence.length <= maxChars) {
              segments.push({
                text: sentence,
                pageNumber: p.pageNumber ?? null,
                sectionHeading: p.sectionHeading ?? null,
                extractionMethod: p.extractionMethod,
                confidence: p.confidence,
              });
            } else {
              // Hard wrap only when a single sentence exceeds maxChars
              for (let i = 0; i < sentence.length; i += Math.max(100, maxChars - overlapChars)) {
                segments.push({
                  text: sentence.slice(i, i + maxChars).trim(),
                  pageNumber: p.pageNumber ?? null,
                  sectionHeading: p.sectionHeading ?? null,
                  extractionMethod: p.extractionMethod,
                  confidence: p.confidence,
                });
              }
            }
          }
        }
      }
    }

    let currentTexts: string[] = [];
    let currentChars = 0;
    let pageStart: number | null = null;
    let pageEnd: number | null = null;
    let currentSection: string | null = null;
    let minConfidence = 1;
    let primaryMethod: DocumentPage['extractionMethod'] = group.pages[0]?.extractionMethod || 'pdf_text';

    const flushChunk = () => {
      const content = currentTexts.join('\n\n').trim();
      if (!content) return;
      const contentHash = hashChunkContent(content);
      if (seenHashes.has(contentHash)) {
        return;
      }
      seenHashes.add(contentHash);

      const id = `${options.documentId}_chk_${chunkIndex}`;
      chunks.push({
        id,
        documentId: options.documentId,
        ownerId: options.ownerId,
        chunkIndex,
        chapterId: group.chapterId,
        chapterTitle: group.chapterTitle,
        sectionHeading: currentSection,
        pageStart,
        pageEnd,
        sourceType: options.sourceType,
        extractionMethod: primaryMethod,
        confidence: Number(minConfidence.toFixed(2)),
        content,
        contentHash,
        tokenEstimate: Math.max(1, Math.ceil(content.length / 4)),
      });
      chunkIndex += 1;
    };

    for (const seg of segments) {
      const crossedPageBreak =
        pageEnd !== null &&
        seg.pageNumber !== null &&
        seg.pageNumber !== pageEnd &&
        currentChars >= 80;

      if (
        currentTexts.length > 0 &&
        (crossedPageBreak || currentChars + seg.text.length + 2 > maxChars)
      ) {
        flushChunk();

        // Build overlap tail strictly within the same page & chapter so page citations stay exact
        const prevJoined = currentTexts.join('\n\n');
        const tail =
          !crossedPageBreak && overlapChars > 0 && prevJoined.length > overlapChars
            ? prevJoined.slice(prevJoined.length - overlapChars).replace(/^\S*\s+/, '').trim()
            : '';

        currentTexts = tail ? [tail] : [];
        currentChars = tail.length;
        pageStart = seg.pageNumber ?? pageEnd;
        pageEnd = seg.pageNumber ?? pageEnd;
        currentSection = seg.sectionHeading ?? currentSection;
        minConfidence = seg.confidence;
        primaryMethod = seg.extractionMethod;
      }

      currentTexts.push(seg.text);
      currentChars += seg.text.length + 2;
      if (seg.pageNumber !== null) {
        if (pageStart === null || seg.pageNumber < pageStart) pageStart = seg.pageNumber;
        if (pageEnd === null || seg.pageNumber > pageEnd) pageEnd = seg.pageNumber;
      }
      if (seg.sectionHeading) currentSection = seg.sectionHeading;
      minConfidence = Math.min(minConfidence, seg.confidence);
      primaryMethod = seg.extractionMethod;
    }

    flushChunk();
  }

  return chunks;
}

