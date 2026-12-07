import {
  AskScope,
  CitationReference,
  DocumentChapter,
  DocumentChunk,
  DocumentPage,
  GroundedAnswer,
  RetrievalDiagnostics,
  RetrievedEvidence,
} from '../schemas/document';
import { Lesson } from '../schemas/lesson';
import { Quiz } from '../schemas/quiz';

export interface EmbeddingBatchResult {
  vectors: number[][];
  modelVersion: string;
  dimensions: number;
  usageTokens?: number;
}

export interface EmbeddingProvider {
  readonly id: string;
  readonly modelVersion: string;
  readonly dimensions: number;
  readonly isRealSemanticProvider: boolean;

  embedBatch(texts: string[]): Promise<EmbeddingBatchResult>;
  embedQuery(text: string): Promise<number[]>;
}

export interface OcrResult {
  text: string;
  confidence: number;
  languageDetected?: 'en' | 'ta' | 'mixed';
  warnings: string[];
  engineId: string;
}

export interface OcrProvider {
  readonly id: string;
  recognizeImage(
    buffer: Uint8Array,
    options: { mimeType: string; languageHint?: 'en' | 'ta' | 'mixed'; pageNumber?: number }
  ): Promise<OcrResult>;
}

export interface ExtractedChapterInput {
  chapterOrder: number;
  title: string;
  pageStart?: number | null;
  pageEnd?: number | null;
}

export interface ExtractedPageInput {
  pageNumber: number | null;
  sequenceOrder: number;
  chapterTitle?: string | null;
  sectionHeading?: string | null;
  textContent: string;
  extractionMethod: DocumentPage['extractionMethod'];
  confidence: number;
  hasImageRef: boolean;
  imageBuffer?: Uint8Array;
  imageMimeType?: string;
  warnings: string[];
}

export interface DocumentExtractionResult {
  pageCount: number | null;
  chapters: ExtractedChapterInput[];
  pages: ExtractedPageInput[];
  warnings: string[];
  languageDetected: 'en' | 'ta' | 'mixed';
}

export interface DocumentExtractor {
  readonly supportedTypes: ReadonlyArray<'pdf' | 'docx' | 'image' | 'text'>;
  extract(
    buffer: Uint8Array,
    metadata: {
      filename: string;
      mimeType: string;
      documentType: 'pdf' | 'docx' | 'image' | 'text';
      languageHint?: 'en' | 'ta' | 'mixed';
    },
    deps: { ocrProvider?: OcrProvider; onProgress?: (processedPages: number, totalPages?: number) => void }
  ): Promise<DocumentExtractionResult>;
}

export interface VectorSearchHit {
  chunkId: string;
  score: number;
}

export interface VectorStore {
  upsertEmbeddings(
    items: Array<{
      chunkId: string;
      documentId: string;
      ownerId: string;
      modelVersion: string;
      dimensions: number;
      vector: number[];
    }>
  ): Promise<void>;

  searchSimilar(params: {
    ownerId: string;
    queryVector: number[];
    modelVersion: string;
    documentIds?: string[];
    chapterId?: string;
    subject?: string;
    classLevel?: number;
    board?: string;
    limit: number;
  }): Promise<VectorSearchHit[]>;

  deleteByDocumentId(documentId: string): Promise<void>;
}

export interface RetrievalRequest {
  ownerId: string;
  query: string;
  scope: AskScope;
  topK?: number;
  minScoreThreshold?: number;
}

export interface RetrievalResponse {
  evidence: RetrievedEvidence[];
  diagnostics: RetrievalDiagnostics;
}

export interface Retriever {
  retrieve(request: RetrievalRequest): Promise<RetrievalResponse>;
}

export interface GroundedGenerationParams {
  question: string;
  scope: AskScope;
  language: 'en' | 'ta';
  classLevel: number;
  board: 'cbse' | 'tn_state';
  evidence: RetrievedEvidence[];
  diagnostics: RetrievalDiagnostics;
  history?: Array<{ question: string; answer: string }>;
}

export interface GroundedLessonParams {
  topicOrQuestion: string;
  scope: AskScope;
  language: 'en' | 'ta';
  classLevel: number;
  board: 'cbse' | 'tn_state';
  evidence: RetrievedEvidence[];
}

export interface DocumentGroundedAIProvider {
  readonly id: string;
  readonly isConfigured: boolean;
  readonly isRealAI: boolean;
  readonly modelName: string;

  generateGroundedAnswer(params: GroundedGenerationParams): Promise<GroundedAnswer>;
  generateGroundedLesson(params: GroundedLessonParams): Promise<Lesson>;
  generateGroundedQuiz(params: GroundedLessonParams & { questionCount: number }): Promise<Quiz>;
}

export type StoredChapterInsert = DocumentChapter;
export type StoredChunkInsert = DocumentChunk;

