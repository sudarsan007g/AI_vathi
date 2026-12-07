import crypto from 'node:crypto';
import Fastify, { FastifyInstance, FastifyRequest } from 'fastify';
import cors from '@fastify/cors';
import multipart from '@fastify/multipart';
import rateLimit from '@fastify/rate-limit';
import {
  AskDocumentQuestionRequestSchema,
  buildCitationsFromEvidence,
  DocumentGroundedAIProvider,
  DocumentQuizRequestSchema,
  EmbeddingProvider,
  OcrProvider,
  RenameDocumentRequestSchema,
  StudyDocument,
  TeachingEngine,
  VALID_BOARD_IDS,
  VALID_SUBJECT_IDS,
} from '@ai-vathi/shared';
import { ServerConfig } from './config/env';
import { AppDatabase } from './db/database';
import { DocumentRepository } from './db/document-repository';
import { CompositeDocumentExtractor } from './extractors/composite-extractor';
import {
  GeminiMultimodalOcrProvider,
  TesseractOcrProvider,
} from './extractors/ocr-provider';
import {
  GeminiEmbeddingProvider,
  LexicalDevelopmentEmbeddingProvider,
} from './rag/embedding-provider';
import { SqliteVectorStore } from './rag/vector-store';
import { HybridDocumentRetriever } from './rag/hybrid-retriever';
import {
  DevelopmentLexicalGroundedProvider,
  GeminiDocumentAIProvider,
} from './ai/grounded-ai-provider';
import { LocalPrivateFileStorage } from './storage/file-storage';
import { FileValidationError, validateUploadedFile } from './security/file-validator';
import { buildAuthPreHandler, createInstallationSession } from './security/auth';
import { DocumentIngestionWorker } from './jobs/ingestion-worker';

type AuthedRequest = FastifyRequest & { ownerId: string };

export interface ServerContainer {
  app: FastifyInstance;
  database: AppDatabase;
  repo: DocumentRepository;
  worker: DocumentIngestionWorker;
  ocrProvider: TesseractOcrProvider;
}

export async function buildAppServer(config: ServerConfig): Promise<ServerContainer> {
  const database = new AppDatabase(config.dbPath);
  const storage = new LocalPrivateFileStorage(config.storageDir);
  const repo = new DocumentRepository(database);

  const baseTesseract = new TesseractOcrProvider(config.ocrLanguages);
  const ocrProvider: OcrProvider = config.geminiApiKey
    ? new GeminiMultimodalOcrProvider(config.geminiApiKey, config.geminiModel, baseTesseract)
    : baseTesseract;

  const embeddingProvider: EmbeddingProvider = config.geminiApiKey
    ? new GeminiEmbeddingProvider(
        config.geminiApiKey,
        config.geminiEmbeddingModel,
        config.geminiEmbeddingDimensions
      )
    : new LexicalDevelopmentEmbeddingProvider();

  const vectorStore = new SqliteVectorStore(
    database,
    embeddingProvider.isRealSemanticProvider
  );
  const retriever = new HybridDocumentRetriever(database, embeddingProvider, vectorStore);
  const extractor = new CompositeDocumentExtractor(config.maxPages);
  const worker = new DocumentIngestionWorker(
    repo,
    storage,
    extractor,
    ocrProvider,
    embeddingProvider,
    vectorStore
  );

  const buildAIProvider = (ownerId?: string): DocumentGroundedAIProvider =>
    config.geminiApiKey
      ? new GeminiDocumentAIProvider(config.geminiApiKey, config.geminiModel, database, ownerId)
      : new DevelopmentLexicalGroundedProvider();

  const app = Fastify({
    logger: false,
    bodyLimit: Math.max(config.maxPdfBytes, config.maxDocxBytes) + 2 * 1024 * 1024,
  });

  await app.register(cors, {
    origin: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  });

  await app.register(rateLimit, {
    max: 120,
    timeWindow: '1 minute',
  });

  await app.register(multipart, {
    limits: {
      fileSize: Math.max(config.maxPdfBytes, config.maxDocxBytes) + 1024 * 1024,
      files: 1,
    },
  });

  const requireAuth = buildAuthPreHandler(database);

  // Health & safe capability status (never exposes API keys)
  app.get('/v1/health', async () => {
    return {
      status: 'ok',
      geminiConfigured: Boolean(config.geminiApiKey),
      geminiModel: config.geminiApiKey ? config.geminiModel : null,
      embeddingModel: embeddingProvider.modelVersion,
      isRealSemanticEmbeddings: embeddingProvider.isRealSemanticProvider,
      ocrEngine: ocrProvider.id,
      maxPdfBytes: config.maxPdfBytes,
      maxPages: config.maxPages,
    };
  });

  // Anonymous installation session bootstrap (no personal data collected)
  app.post('/v1/auth/session', async () => {
    const session = createInstallationSession(database);
    return session;
  });

  // Upload a textbook PDF, DOCX, image, or plain text file
  app.post(
    '/v1/documents/upload',
    {
      preHandler: requireAuth,
      config: {
        rateLimit: { max: 20, timeWindow: '1 minute' },
      },
    },
    async (request, reply) => {
      const ownerId = (request as AuthedRequest).ownerId;
      const part = await request.file();
      if (!part) {
        return reply.code(400).send({
          error: 'MISSING_FILE',
          message: 'Please attach a document file (PDF, DOCX, JPG, PNG, or TXT).',
        });
      }

      const fileBuffer = await part.toBuffer();
      const fields = part.fields as Record<string, { value?: string } | undefined>;
      const rawTitle = fields?.title?.value?.trim();
      const rawClass = Number(fields?.classLevel?.value ?? 10);
      const rawBoard = fields?.board?.value?.trim() || 'cbse';
      const rawSubject = fields?.subject?.value?.trim() || 'general';
      const rawLanguage = fields?.language?.value?.trim() || 'en';
      const rawChapter = fields?.chapterLabel?.value?.trim();

      const classLevel =
        Number.isInteger(rawClass) && rawClass >= 6 && rawClass <= 12
          ? (rawClass as StudyDocument['classLevel'])
          : 10;
      const board = (VALID_BOARD_IDS as readonly string[]).includes(rawBoard)
        ? (rawBoard as StudyDocument['board'])
        : 'cbse';
      const subject =
        rawSubject === 'general' || (VALID_SUBJECT_IDS as readonly string[]).includes(rawSubject)
          ? (rawSubject as StudyDocument['subject'])
          : 'general';
      const language =
        rawLanguage === 'en' || rawLanguage === 'ta' || rawLanguage === 'mixed'
          ? rawLanguage
          : 'en';

      try {
        const validated = await validateUploadedFile(
          fileBuffer,
          part.filename,
          part.mimetype,
          config
        );

        const existingDup = repo.findDuplicateByHash(ownerId, validated.fileHash);
        if (existingDup && existingDup.status === 'completed') {
          return reply.code(200).send({
            duplicate: true,
            document: existingDup,
            job: repo.getLatestJobForDocument(ownerId, existingDup.id),
          });
        }

        const docId = existingDup?.id ?? `doc_${crypto.randomUUID()}`;
        const storageKey = await storage.saveFile(
          ownerId,
          docId,
          `source_${validated.safeFilename}`,
          fileBuffer
        );

        const title =
          rawTitle || validated.safeFilename.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');

        const { document, job } = repo.createDocumentWithJob({
          id: docId,
          ownerId,
          title,
          originalFilename: validated.safeFilename,
          mimeType: validated.detectedMimeType,
          documentType: validated.documentType,
          sizeBytes: validated.sizeBytes,
          fileHash: validated.fileHash,
          storageKey,
          classLevel,
          board,
          subject,
          language,
          chapterLabel: rawChapter || undefined,
        });

        worker.enqueue(document.id, ownerId);

        return reply.code(202).send({
          duplicate: false,
          document,
          job,
        });
      } catch (err) {
        if (err instanceof FileValidationError) {
          return reply.code(400).send({
            error: err.code,
            message: err.message,
          });
        }
        throw err;
      }
    }
  );

  // List & search materials owned by authenticated installation
  app.get('/v1/documents', { preHandler: requireAuth }, async (request) => {
    const ownerId = (request as AuthedRequest).ownerId;
    const q = (request.query as Record<string, string | undefined>) || {};
    const classNum = q.classLevel ? Number(q.classLevel) : undefined;
    const documents = repo.listDocumentsForOwner(ownerId, {
      q: q.q,
      subject: q.subject,
      classLevel: Number.isInteger(classNum) ? classNum : undefined,
      board: q.board,
    });
    return { documents };
  });

  // Document details + chapters + job progress
  app.get('/v1/documents/:id', { preHandler: requireAuth }, async (request, reply) => {
    const ownerId = (request as AuthedRequest).ownerId;
    const { id } = request.params as { id: string };
    const doc = repo.getDocumentForOwner(ownerId, id);
    if (!doc) {
      return reply.code(404).send({ error: 'NOT_FOUND', message: 'Study material not found.' });
    }
    repo.touchDocumentOpened(ownerId, id);
    return {
      document: repo.getDocumentForOwner(ownerId, id),
      chapters: repo.listChaptersForDocument(ownerId, id),
      job: repo.getLatestJobForDocument(ownerId, id),
    };
  });

  // Paginated pages / cited page lookup
  app.get('/v1/documents/:id/pages', { preHandler: requireAuth }, async (request, reply) => {
    const ownerId = (request as AuthedRequest).ownerId;
    const { id } = request.params as { id: string };
    const doc = repo.getDocumentForOwner(ownerId, id);
    if (!doc) {
      return reply.code(404).send({ error: 'NOT_FOUND', message: 'Study material not found.' });
    }
    const query = (request.query as Record<string, string | undefined>) || {};
    const offset = query.offset ? Number(query.offset) : 0;
    const limit = query.limit ? Number(query.limit) : 30;
    const pageNumber = query.pageNumber ? Number(query.pageNumber) : undefined;
    const pages = repo.listPagesForDocument(ownerId, id, {
      offset,
      limit,
      pageNumber: Number.isInteger(pageNumber) ? pageNumber : undefined,
    });
    return { pages };
  });

  // Authenticated private image stream for scanned PDF pages & uploaded textbook photos
  app.get(
    '/v1/documents/:id/pages/:seq/image',
    { preHandler: requireAuth },
    async (request, reply) => {
      const ownerId = (request as AuthedRequest).ownerId;
      const { id, seq } = request.params as { id: string; seq: string };
      const seqNum = Number(seq);
      if (!Number.isInteger(seqNum) || seqNum < 1) {
        return reply.code(400).send({ error: 'BAD_PAGE', message: 'Invalid page sequence.' });
      }
      const key = repo.getPageImageStorageKey(ownerId, id, seqNum);
      if (!key) {
        return reply.code(404).send({ error: 'NOT_FOUND', message: 'Page image unavailable.' });
      }
      const bytes = await storage.readFile(key);
      const mime = key.endsWith('.jpg') ? 'image/jpeg' : 'image/png';
      return reply.type(mime).send(bytes);
    }
  );

  // Rename document
  app.patch('/v1/documents/:id', { preHandler: requireAuth }, async (request, reply) => {
    const ownerId = (request as AuthedRequest).ownerId;
    const { id } = request.params as { id: string };
    const parsed = RenameDocumentRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'INVALID_BODY', message: 'Please enter a valid title.' });
    }
    const updated = repo.renameDocumentForOwner(ownerId, id, parsed.data.title);
    if (!updated) {
      return reply.code(404).send({ error: 'NOT_FOUND', message: 'Study material not found.' });
    }
    return { document: updated };
  });

  // Retry failed or incomplete processing
  app.post('/v1/documents/:id/retry', { preHandler: requireAuth }, async (request, reply) => {
    const ownerId = (request as AuthedRequest).ownerId;
    const { id } = request.params as { id: string };
    const job = repo.markRetryQueued(ownerId, id);
    if (!job) {
      return reply.code(404).send({ error: 'NOT_FOUND', message: 'Study material not found.' });
    }
    worker.enqueue(id, ownerId);
    return { document: repo.getDocumentForOwner(ownerId, id), job };
  });

  // Secure cascade deletion (DB records + FTS5 + embeddings + stored private files)
  app.delete('/v1/documents/:id', { preHandler: requireAuth }, async (request, reply) => {
    const ownerId = (request as AuthedRequest).ownerId;
    const { id } = request.params as { id: string };
    const deleted = repo.deleteDocumentForOwner(ownerId, id);
    if (!deleted) {
      return reply.code(404).send({ error: 'NOT_FOUND', message: 'Study material not found.' });
    }
    await vectorStore.deleteByDocumentId(id);
    await storage.deleteDocumentFiles(ownerId, id);
    return { deleted: true, id };
  });

  // Saved materials list & toggle
  app.get('/v1/documents/saved', { preHandler: requireAuth }, async (request) => {
    const ownerId = (request as AuthedRequest).ownerId;
    return { documentIds: repo.listSavedDocumentIds(ownerId) };
  });

  app.post('/v1/documents/saved/:id', { preHandler: requireAuth }, async (request, reply) => {
    const ownerId = (request as AuthedRequest).ownerId;
    const { id } = request.params as { id: string };
    const doc = repo.getDocumentForOwner(ownerId, id);
    if (!doc) {
      return reply.code(404).send({ error: 'NOT_FOUND', message: 'Study material not found.' });
    }
    const saved = repo.toggleSavedDocument(ownerId, id);
    return { documentId: id, saved };
  });

  // RAG Grounded Question Answering
  app.post('/v1/rag/ask', { preHandler: requireAuth }, async (request, reply) => {
    const ownerId = (request as AuthedRequest).ownerId;
    const parsed = AskDocumentQuestionRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({
        error: 'INVALID_REQUEST',
        message: 'Question must be 3–1000 characters with a valid scope.',
      });
    }

    const reqData = parsed.data;
    if (!repo.verifyScopeOwnership(ownerId, reqData.scope)) {
      return reply.code(403).send({
        error: 'FORBIDDEN_SCOPE',
        message: 'One or more requested documents do not belong to this installation.',
      });
    }

    const retrieval = await retriever.retrieve({
      ownerId,
      query: reqData.question,
      scope: reqData.scope,
      topK: 6,
    });

    const aiProvider = buildAIProvider(ownerId);
    const answer = await aiProvider.generateGroundedAnswer({
      question: reqData.question,
      scope: reqData.scope,
      language: reqData.language,
      classLevel: reqData.classLevel,
      board: reqData.board,
      evidence: retrieval.evidence,
      diagnostics: retrieval.diagnostics,
      history: reqData.history,
    });

    const conversationId = repo.logRetrievalAndTurn({
      ownerId,
      queryText: reqData.question,
      scope: reqData.scope,
      diagnosticsJson: JSON.stringify(retrieval.diagnostics),
      answerText: answer.directAnswer,
      structuredAnswerJson: JSON.stringify(answer),
      citations: answer.citations,
      conversationId: reqData.conversationId,
    });

    return {
      conversationId,
      answer,
    };
  });

  // RAG Grounded Teaching Engine Lesson Generation
  app.post('/v1/rag/lesson', { preHandler: requireAuth }, async (request, reply) => {
    const ownerId = (request as AuthedRequest).ownerId;
    const parsed = AskDocumentQuestionRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({
        error: 'INVALID_REQUEST',
        message: 'Topic or question must be 3–1000 characters.',
      });
    }
    const reqData = parsed.data;
    if (!repo.verifyScopeOwnership(ownerId, reqData.scope)) {
      return reply.code(403).send({
        error: 'FORBIDDEN_SCOPE',
        message: 'Requested document access denied.',
      });
    }

    const retrieval = await retriever.retrieve({
      ownerId,
      query: reqData.question,
      scope: reqData.scope,
      topK: 6,
    });

    const citations = buildCitationsFromEvidence(retrieval.evidence, 4);
    const aiProvider = buildAIProvider(ownerId);

    let groundedLessonOverride;
    let groundedQuizOverride;
    if (retrieval.evidence.length > 0) {
      groundedLessonOverride = await aiProvider.generateGroundedLesson({
        topicOrQuestion: reqData.question,
        scope: reqData.scope,
        language: reqData.language,
        classLevel: reqData.classLevel,
        board: reqData.board,
        evidence: retrieval.evidence,
      });
      groundedQuizOverride = await aiProvider.generateGroundedQuiz({
        topicOrQuestion: reqData.question,
        scope: reqData.scope,
        language: reqData.language,
        classLevel: reqData.classLevel,
        board: reqData.board,
        evidence: retrieval.evidence,
        questionCount: 3,
      });
    }

    const engine = new TeachingEngine();
    const textInput =
      reqData.question.length >= 10
        ? reqData.question
        : `Explain ${reqData.question} in ${reqData.language === 'ta' ? 'Tamil' : 'English'}`;

    const execution = await engine.processInput(
      {
        text: textInput,
        classLevel: reqData.classLevel as 6 | 7 | 8 | 9 | 10 | 11 | 12,
        board: reqData.board,
        language: reqData.language,
      },
      {
        documentGrounding: {
          scope: reqData.scope,
          retrievedChunks: retrieval.evidence,
          citations,
          notFoundInDocument: retrieval.evidence.length === 0,
          providerMode: aiProvider.isRealAI ? 'gemini' : 'development_lexical',
          untrustedDataGuarded: true,
        },
        groundedLessonOverride,
        groundedQuizOverride,
      }
    );

    return {
      execution,
      diagnostics: retrieval.diagnostics,
      providerMode: aiProvider.isRealAI ? 'gemini' : 'development_lexical',
    };
  });

  // RAG Grounded Quiz Generation
  app.post('/v1/rag/quiz', { preHandler: requireAuth }, async (request, reply) => {
    const ownerId = (request as AuthedRequest).ownerId;
    const parsed = DocumentQuizRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({
        error: 'INVALID_REQUEST',
        message: 'Invalid quiz request payload.',
      });
    }
    const reqData = parsed.data;
    if (!repo.verifyScopeOwnership(ownerId, reqData.scope)) {
      return reply.code(403).send({
        error: 'FORBIDDEN_SCOPE',
        message: 'Requested document access denied.',
      });
    }

    const queryText =
      reqData.topic || reqData.scope.chapterTitle || 'core concepts summary definitions';
    const retrieval = await retriever.retrieve({
      ownerId,
      query: queryText,
      scope: reqData.scope,
      topK: Math.max(5, reqData.questionCount + 2),
    });

    if (retrieval.evidence.length === 0) {
      return reply.code(404).send({
        error: 'NO_EVIDENCE',
        message:
          'No matching textbook sections were found in the selected scope to ground quiz questions.',
      });
    }

    const aiProvider = buildAIProvider(ownerId);
    const quiz = await aiProvider.generateGroundedQuiz({
      topicOrQuestion: queryText,
      scope: reqData.scope,
      language: reqData.language,
      classLevel: reqData.classLevel,
      board: reqData.board,
      evidence: retrieval.evidence,
      questionCount: reqData.questionCount,
    });

    return {
      quiz,
      diagnostics: retrieval.diagnostics,
      providerMode: aiProvider.isRealAI ? 'gemini' : 'development_lexical',
    };
  });

  return { app, database, repo, worker, ocrProvider: baseTesseract };
}

