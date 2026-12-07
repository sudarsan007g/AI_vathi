import {
  DocumentChunk,
  EmbeddingProvider,
  RetrievalRequest,
  RetrievalResponse,
  RetrievedEvidence,
  Retriever,
  VectorStore,
} from '@ai-vathi/shared';
import { AppDatabase } from '../db/database';

const STOP_WORDS = new Set([
  'the', 'is', 'at', 'which', 'on', 'in', 'a', 'an', 'of', 'to', 'and', 'or', 'for',
  'what', 'why', 'how', 'when', 'where', 'who', 'explain', 'define', 'describe',
  'give', 'me', 'tell', 'about', 'from', 'my', 'uploaded', 'textbook', 'document',
  'chapter', 'page', 'please', 'simple', 'tamil', 'english', 'in', 'into', 'with',
  'difference', 'between', 'five', 'questions', 'question', 'are', 'was', 'were',
]);

// Light bilingual conceptual synonym expansion so Tamil questions match English textbooks and vice versa
const BILINGUAL_SYNONYMS: Record<string, string[]> = {
  மின்பகுப்பு: ['electrolysis', 'electrolyte', 'electrode'],
  electrolysis: ['மின்பகுப்பு', 'electrolyte', 'cathode', 'anode'],
  ஒளிச்சேர்க்கை: ['photosynthesis', 'chlorophyll', 'stomata'],
  photosynthesis: ['ஒளிச்சேர்க்கை', 'chlorophyll', 'glucose'],
  அமிலம்: ['acid', 'acids', 'ph'],
  அமிலங்கள்: ['acids', 'acid'],
  காரம்: ['base', 'bases', 'alkali'],
  காரங்கள்: ['bases', 'base', 'alkali'],
  விசை: ['force', 'newton', 'motion'],
  முக்கோணம்: ['triangle', 'area', 'base', 'height'],
};

function tokenizeQuery(query: string): string[] {
  const rawTokens = query
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));

  const expanded = new Set<string>(rawTokens);
  for (const tok of rawTokens) {
    const syns = BILINGUAL_SYNONYMS[tok];
    if (syns) {
      for (const s of syns) expanded.add(s);
    }
  }
  return Array.from(expanded);
}

export function detectRequestedPageNumber(query: string): number | null {
  const match = /(?:\bpage\b|\bpg\.?|\bp\.?)\s*#?\s*(\d{1,4})\b|பக்கம்\s*(\d{1,4})/i.exec(query);
  if (!match) return null;
  const numStr = match[1] || match[2];
  const n = Number(numStr);
  return Number.isInteger(n) && n >= 1 ? n : null;
}

interface ChunkRow {
  id: string;
  document_id: string;
  owner_id: string;
  chunk_index: number;
  chapter_id: string | null;
  chapter_title: string | null;
  section_heading: string | null;
  page_start: number | null;
  page_end: number | null;
  source_type: DocumentChunk['sourceType'];
  extraction_method: DocumentChunk['extractionMethod'];
  confidence: number;
  content: string;
  content_hash: string;
  token_estimate: number;
  doc_title: string;
}

function rowToChunk(row: ChunkRow): { chunk: DocumentChunk; docTitle: string } {
  return {
    chunk: {
      id: row.id,
      documentId: row.document_id,
      ownerId: row.owner_id,
      chunkIndex: row.chunk_index,
      chapterId: row.chapter_id,
      chapterTitle: row.chapter_title,
      sectionHeading: row.section_heading,
      pageStart: row.page_start,
      pageEnd: row.page_end,
      sourceType: row.source_type,
      extractionMethod: row.extraction_method,
      confidence: row.confidence,
      content: row.content,
      contentHash: row.content_hash,
      tokenEstimate: row.token_estimate,
    },
    docTitle: row.doc_title,
  };
}

export class HybridDocumentRetriever implements Retriever {
  constructor(
    private readonly database: AppDatabase,
    private readonly embeddingProvider: EmbeddingProvider,
    private readonly vectorStore: VectorStore
  ) {}

  private buildScopeSqlFilters(request: RetrievalRequest): {
    clauses: string[];
    binds: Array<string | number>;
  } {
    const clauses: string[] = ['dc.owner_id = ?', "d.status = 'completed'"];
    const binds: Array<string | number> = [request.ownerId];
    const { scope } = request;

    if (scope.documentIds && scope.documentIds.length > 0) {
      clauses.push(`dc.document_id IN (${scope.documentIds.map(() => '?').join(', ')})`);
      binds.push(...scope.documentIds);
    }
    if (scope.chapterId) {
      clauses.push('dc.chapter_id = ?');
      binds.push(scope.chapterId);
    } else if (scope.chapterTitle) {
      clauses.push('LOWER(dc.chapter_title) LIKE ?');
      binds.push(`%${scope.chapterTitle.toLowerCase()}%`);
    }
    if (scope.subject) {
      clauses.push('d.subject = ?');
      binds.push(scope.subject);
    }
    if (scope.classLevel !== undefined) {
      clauses.push('d.class_level = ?');
      binds.push(scope.classLevel);
    }
    if (scope.board) {
      clauses.push('d.board = ?');
      binds.push(scope.board);
    }

    return { clauses, binds };
  }

  async retrieve(request: RetrievalRequest): Promise<RetrievalResponse> {
    const topK = request.topK ?? 6;
    const threshold =
      request.minScoreThreshold ?? (this.embeddingProvider.isRealSemanticProvider ? 0.25 : 0.14);

    if (request.scope.mode === 'general') {
      return {
        evidence: [],
        diagnostics: {
          mode: 'none',
          candidateCount: 0,
          returnedCount: 0,
          topScore: 0,
          thresholdUsed: threshold,
          requestedPage: null,
          providerModel: this.embeddingProvider.modelVersion,
          isRealSemanticEmbeddings: this.embeddingProvider.isRealSemanticProvider,
        },
      };
    }

    const { clauses, binds } = this.buildScopeSqlFilters(request);

    // 1. Explicit page lookup ("What is on page 35?")
    const requestedPage = detectRequestedPageNumber(request.query);
    if (requestedPage !== null) {
      const pageRows = this.database.db
        .prepare(
          `SELECT dc.*, d.title AS doc_title
           FROM document_chunks dc
           JOIN documents d ON d.id = dc.document_id
           WHERE ${clauses.join(' AND ')}
             AND dc.page_start IS NOT NULL
             AND dc.page_start <= ?
             AND COALESCE(dc.page_end, dc.page_start) >= ?
           ORDER BY dc.chunk_index ASC
           LIMIT ?`
        )
        .all(...binds, requestedPage, requestedPage, topK) as unknown as ChunkRow[];

      const pageEvidence: RetrievedEvidence[] = pageRows.map((row) => {
        const mapped = rowToChunk(row);
        return {
          chunk: mapped.chunk,
          documentTitle: mapped.docTitle,
          vectorScore: 1,
          lexicalScore: 1,
          combinedScore: 0.99,
        };
      });

      return {
        evidence: pageEvidence,
        diagnostics: {
          mode: 'page_lookup',
          candidateCount: pageEvidence.length,
          returnedCount: pageEvidence.length,
          topScore: pageEvidence.length > 0 ? 0.99 : 0,
          thresholdUsed: threshold,
          requestedPage,
          providerModel: this.embeddingProvider.modelVersion,
          isRealSemanticEmbeddings: this.embeddingProvider.isRealSemanticProvider,
        },
      };
    }

    // 2. Load candidate chunks matching metadata scope (for lexical & score merging)
    const scopedRows = this.database.db
      .prepare(
        `SELECT dc.*, d.title AS doc_title
         FROM document_chunks dc
         JOIN documents d ON d.id = dc.document_id
         WHERE ${clauses.join(' AND ')}
         ORDER BY dc.chunk_index ASC`
      )
      .all(...binds) as unknown as ChunkRow[];

    if (scopedRows.length === 0) {
      return {
        evidence: [],
        diagnostics: {
          mode: 'none',
          candidateCount: 0,
          returnedCount: 0,
          topScore: 0,
          thresholdUsed: threshold,
          requestedPage: null,
          providerModel: this.embeddingProvider.modelVersion,
          isRealSemanticEmbeddings: this.embeddingProvider.isRealSemanticProvider,
        },
      };
    }

    const rowMap = new Map<string, { chunk: DocumentChunk; docTitle: string }>();
    for (const r of scopedRows) {
      rowMap.set(r.id, rowToChunk(r));
    }

    // 3. Vector search
    const queryVector = await this.embeddingProvider.embedQuery(request.query);
    const vectorHits = await this.vectorStore.searchSimilar({
      ownerId: request.ownerId,
      queryVector,
      modelVersion: this.embeddingProvider.modelVersion,
      documentIds: request.scope.documentIds,
      chapterId: request.scope.chapterId,
      subject: request.scope.subject,
      classLevel: request.scope.classLevel,
      board: request.scope.board,
      limit: Math.max(15, topK * 3),
    });

    const vectorScoreById = new Map<string, number>();
    for (const hit of vectorHits) {
      vectorScoreById.set(hit.chunkId, hit.score);
    }

    // 4. FTS5 Full-Text Search
    const tokens = tokenizeQuery(request.query);
    const ftsScoreById = new Map<string, number>();
    if (tokens.length > 0) {
      const ftsExpr = tokens
        .slice(0, 10)
        .map((t) => `"${t.replace(/"/g, '')}"`)
        .join(' OR ');

      try {
        const ftsRows = this.database.db
          .prepare(
            `SELECT chunk_id, bm25(chunks_fts) AS rank
             FROM chunks_fts
             WHERE owner_id = ? AND chunks_fts MATCH ?
             ORDER BY rank ASC
             LIMIT 30`
          )
          .all(request.ownerId, ftsExpr) as Array<{ chunk_id: string; rank: number }>;

        ftsRows.forEach((row, idx) => {
          if (!rowMap.has(row.chunk_id)) return;
          const normRank = Math.max(0.25, 1 - idx * 0.05);
          ftsScoreById.set(row.chunk_id, normRank);
        });
      } catch {
        // Fallback smoothly to token overlap if any query string contains exotic punctuation
      }
    }

    // 5. Hybrid score assembly + relevance threshold + deduplication
    const vecWeight = this.embeddingProvider.isRealSemanticProvider ? 0.55 : 0.30;
    const lexWeight = 1 - vecWeight;

    const scoredList: RetrievedEvidence[] = [];
    for (const [chunkId, mapped] of rowMap.entries()) {
      const { chunk, docTitle } = mapped;
      const hay = `${chunk.chapterTitle || ''} ${chunk.sectionHeading || ''} ${chunk.content}`.toLowerCase();

      let tokenHits = 0;
      for (const tok of tokens) {
        if (hay.includes(tok)) tokenHits += 1;
      }
      const tokenRatio = tokens.length > 0 ? tokenHits / Math.min(tokens.length, 4) : 0;
      const clampedTokenScore = Math.min(1, tokenRatio);
      const ftsScore = ftsScoreById.get(chunkId) ?? 0;
      const lexicalScore = Math.max(ftsScore * 0.85, clampedTokenScore);

      const vectorScore = vectorScoreById.get(chunkId) ?? 0;
      const chapterPromptBoost =
        chunk.chapterTitle && tokens.some((t) => chunk.chapterTitle!.toLowerCase().includes(t))
          ? 0.08
          : 0;

      // Require actual lexical OR real semantic support — never return random chunks for a broad chapter ask unless chapter/overview asked
      const isOverviewAsk = /\b(summary|overview|all|questions|quiz|topics?|chapter\s+\d+)\b|முக்கிய|கேள்விகள்|பாடம்/i.test(
        request.query
      );
      const rawCombined =
        vecWeight * vectorScore +
        lexWeight * lexicalScore +
        chapterPromptBoost +
        (isOverviewAsk && lexicalScore === 0 ? 0.16 : 0);

      const combinedScore = Math.min(1, Number(rawCombined.toFixed(4)));

      if (combinedScore < threshold && !isOverviewAsk) {
        continue;
      }
      if (!isOverviewAsk && lexicalScore === 0 && !this.embeddingProvider.isRealSemanticProvider) {
        continue;
      }

      scoredList.push({
        chunk,
        documentTitle: docTitle,
        vectorScore: Number(vectorScore.toFixed(4)),
        lexicalScore: Number(lexicalScore.toFixed(4)),
        combinedScore,
      });
    }

    scoredList.sort((a, b) => b.combinedScore - a.combinedScore);

    // Deduplicate identical content hashes
    const deduped: RetrievedEvidence[] = [];
    const seenHashes = new Set<string>();
    for (const item of scoredList) {
      if (seenHashes.has(item.chunk.contentHash)) continue;
      seenHashes.add(item.chunk.contentHash);
      deduped.push(item);
      if (deduped.length >= topK) break;
    }

    return {
      evidence: deduped,
      diagnostics: {
        mode: this.embeddingProvider.isRealSemanticProvider ? 'hybrid' : 'lexical_only',
        candidateCount: scopedRows.length,
        returnedCount: deduped.length,
        topScore: deduped[0]?.combinedScore ?? 0,
        thresholdUsed: threshold,
        requestedPage: null,
        providerModel: this.embeddingProvider.modelVersion,
        isRealSemanticEmbeddings: this.embeddingProvider.isRealSemanticProvider,
      },
    };
  }
}
