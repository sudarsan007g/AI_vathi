import { z } from 'zod';
import { VALID_BOARD_IDS } from '../constants/boards';
import { VALID_CLASS_LEVELS } from '../constants/classes';
import {
  VALID_ASK_SCOPE_MODES,
  VALID_DOCUMENT_LANGUAGES,
  VALID_DOCUMENT_STATUSES,
  VALID_DOCUMENT_TYPES,
  VALID_EXTRACTION_METHODS,
} from '../constants/documents';
import { VALID_LANGUAGES } from '../constants/languages';
import { VALID_SUBJECT_IDS } from '../constants/subjects';

export const StudyDocumentSchema = z.object({
  id: z.string().min(1),
  ownerId: z.string().min(1),
  title: z.string().trim().min(1).max(200),
  originalFilename: z.string().min(1).max(260),
  mimeType: z.string().min(1).max(150),
  documentType: z.enum(VALID_DOCUMENT_TYPES),
  sizeBytes: z.number().int().nonnegative(),
  fileHash: z.string().min(1),
  classLevel: z
    .number()
    .int()
    .refine((val) => (VALID_CLASS_LEVELS as readonly number[]).includes(val), {
      message: 'Class level must be between 6 and 12.',
    }),
  board: z.enum(VALID_BOARD_IDS),
  subject: z.union([z.enum(VALID_SUBJECT_IDS), z.literal('general')]),
  language: z.enum(VALID_DOCUMENT_LANGUAGES),
  chapterLabel: z.string().trim().max(160).optional(),
  status: z.enum(VALID_DOCUMENT_STATUSES),
  progressPct: z.number().int().min(0).max(100).default(0),
  pageCount: z.number().int().nonnegative().nullable().optional(),
  chapterCount: z.number().int().nonnegative().default(0),
  chunkCount: z.number().int().nonnegative().default(0),
  errorMessage: z.string().nullable().optional(),
  warnings: z.array(z.string()).default([]),
  createdAt: z.string(),
  updatedAt: z.string(),
  lastOpenedAt: z.string().nullable().optional(),
});

export type StudyDocument = z.infer<typeof StudyDocumentSchema>;

export const DocumentChapterSchema = z.object({
  id: z.string().min(1),
  documentId: z.string().min(1),
  chapterOrder: z.number().int().positive(),
  title: z.string().min(1).max(200),
  pageStart: z.number().int().positive().nullable().optional(),
  pageEnd: z.number().int().positive().nullable().optional(),
});

export type DocumentChapter = z.infer<typeof DocumentChapterSchema>;

export const DocumentPageSchema = z.object({
  id: z.string().min(1),
  documentId: z.string().min(1),
  pageNumber: z.number().int().positive().nullable().optional(),
  sequenceOrder: z.number().int().positive(),
  chapterId: z.string().nullable().optional(),
  chapterTitle: z.string().nullable().optional(),
  sectionHeading: z.string().nullable().optional(),
  textContent: z.string(),
  extractionMethod: z.enum(VALID_EXTRACTION_METHODS),
  confidence: z.number().min(0).max(1),
  hasImageRef: z.boolean().default(false),
  imageUrl: z.string().nullable().optional(),
  warnings: z.array(z.string()).default([]),
});

export type DocumentPage = z.infer<typeof DocumentPageSchema>;

export const DocumentChunkSchema = z.object({
  id: z.string().min(1),
  documentId: z.string().min(1),
  ownerId: z.string().min(1),
  chunkIndex: z.number().int().nonnegative(),
  chapterId: z.string().nullable().optional(),
  chapterTitle: z.string().nullable().optional(),
  sectionHeading: z.string().nullable().optional(),
  pageStart: z.number().int().positive().nullable().optional(),
  pageEnd: z.number().int().positive().nullable().optional(),
  sourceType: z.enum(VALID_DOCUMENT_TYPES),
  extractionMethod: z.enum(VALID_EXTRACTION_METHODS),
  confidence: z.number().min(0).max(1),
  content: z.string().min(1),
  contentHash: z.string().min(1),
  tokenEstimate: z.number().int().positive(),
});

export type DocumentChunk = z.infer<typeof DocumentChunkSchema>;

export const ProcessingJobSchema = z.object({
  id: z.string().min(1),
  documentId: z.string().min(1),
  ownerId: z.string().min(1),
  status: z.enum(VALID_DOCUMENT_STATUSES),
  progressPct: z.number().int().min(0).max(100),
  processedPages: z.number().int().nonnegative().default(0),
  totalPages: z.number().int().nonnegative().nullable().optional(),
  attemptCount: z.number().int().positive().default(1),
  lastError: z.string().nullable().optional(),
  updatedAt: z.string(),
});

export type ProcessingJob = z.infer<typeof ProcessingJobSchema>;

export const CitationReferenceSchema = z.object({
  citationId: z.string().min(1),
  documentId: z.string().min(1),
  documentTitle: z.string().min(1),
  chunkId: z.string().min(1),
  chapter: z.string().nullable().optional(),
  section: z.string().nullable().optional(),
  pageStart: z.number().int().positive().nullable().optional(),
  pageEnd: z.number().int().positive().nullable().optional(),
  excerpt: z.string().min(1).max(500),
  confidence: z.number().min(0).max(1),
  score: z.number().min(0).max(1).optional(),
});

export type CitationReference = z.infer<typeof CitationReferenceSchema>;

export const AskScopeSchema = z.object({
  mode: z.enum(VALID_ASK_SCOPE_MODES),
  documentIds: z.array(z.string().min(1)).optional(),
  chapterId: z.string().min(1).optional(),
  chapterTitle: z.string().min(1).optional(),
  subject: z.string().min(1).optional(),
  classLevel: z.number().int().min(6).max(12).optional(),
  board: z.enum(VALID_BOARD_IDS).optional(),
});

export type AskScope = z.infer<typeof AskScopeSchema>;

export const RetrievedEvidenceSchema = z.object({
  chunk: DocumentChunkSchema,
  documentTitle: z.string(),
  vectorScore: z.number().min(0).max(1),
  lexicalScore: z.number().min(0).max(1),
  combinedScore: z.number().min(0).max(1),
});

export type RetrievedEvidence = z.infer<typeof RetrievedEvidenceSchema>;

export const RetrievalDiagnosticsSchema = z.object({
  mode: z.enum(['hybrid', 'lexical_only', 'page_lookup', 'none']),
  candidateCount: z.number().int().nonnegative(),
  returnedCount: z.number().int().nonnegative(),
  topScore: z.number().min(0).max(1),
  thresholdUsed: z.number().min(0).max(1),
  requestedPage: z.number().int().positive().nullable().optional(),
  providerModel: z.string().optional(),
  isRealSemanticEmbeddings: z.boolean().default(false),
});

export type RetrievalDiagnostics = z.infer<typeof RetrievalDiagnosticsSchema>;

export const GroundedAnswerSchema = z.object({
  scope: AskScopeSchema,
  directAnswer: z.string().min(1),
  simpleExplanation: z.string().min(1),
  importantPoints: z.array(z.string()).default([]),
  example: z.string().nullable().optional(),
  citations: z.array(CitationReferenceSchema),
  additionalExplanation: z.string().nullable().optional(),
  notFoundInDocument: z.boolean().default(false),
  suggestedFollowUps: z.array(z.string()).max(4).default([]),
  diagnostics: RetrievalDiagnosticsSchema,
  providerMode: z.enum(['gemini', 'development_lexical', 'unavailable']),
  providerNotice: z.string().optional(),
});

export type GroundedAnswer = z.infer<typeof GroundedAnswerSchema>;

export const RenameDocumentRequestSchema = z.object({
  title: z.string().trim().min(1).max(200),
});

export const AskDocumentQuestionRequestSchema = z.object({
  question: z.string().trim().min(3).max(1000),
  scope: AskScopeSchema,
  language: z.enum(VALID_LANGUAGES),
  classLevel: z
    .number()
    .int()
    .refine((val) => (VALID_CLASS_LEVELS as readonly number[]).includes(val)),
  board: z.enum(VALID_BOARD_IDS),
  conversationId: z.string().optional(),
  history: z
    .array(
      z.object({
        question: z.string(),
        answer: z.string(),
      })
    )
    .max(10)
    .optional(),
});

export type AskDocumentQuestionRequest = z.infer<typeof AskDocumentQuestionRequestSchema>;

export const DocumentQuizRequestSchema = z.object({
  scope: AskScopeSchema,
  language: z.enum(VALID_LANGUAGES),
  classLevel: z
    .number()
    .int()
    .refine((val) => (VALID_CLASS_LEVELS as readonly number[]).includes(val)),
  board: z.enum(VALID_BOARD_IDS),
  topic: z.string().trim().max(200).optional(),
  questionCount: z.number().int().min(1).max(5).default(3),
});

export type DocumentQuizRequest = z.infer<typeof DocumentQuizRequestSchema>;

export const DocumentGroundedContextSchema = z.object({
  scope: AskScopeSchema,
  retrievedChunks: z.array(RetrievedEvidenceSchema),
  citations: z.array(CitationReferenceSchema),
  notFoundInDocument: z.boolean().default(false),
  providerMode: z.enum(['gemini', 'development_lexical', 'unavailable']).default('development_lexical'),
  untrustedDataGuarded: z.literal(true).default(true),
});

export type DocumentGroundedContext = z.infer<typeof DocumentGroundedContextSchema>;

