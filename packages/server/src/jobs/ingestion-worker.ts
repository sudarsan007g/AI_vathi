import crypto from 'node:crypto';
import {
  DocumentChapter,
  DocumentPage,
  EmbeddingProvider,
  OcrProvider,
  VectorStore,
} from '@ai-vathi/shared';
import { DocumentRepository } from '../db/document-repository';
import { CompositeDocumentExtractor } from '../extractors/composite-extractor';
import { buildStructureAwareChunks } from '../rag/chunker';
import { FileStorageProvider } from '../storage/file-storage';

export class DocumentIngestionWorker {
  private readonly activeJobs = new Set<string>();
  private readonly queue: Array<{ documentId: string; ownerId: string }> = [];
  private isDraining = false;

  constructor(
    private readonly repo: DocumentRepository,
    private readonly storage: FileStorageProvider,
    private readonly extractor: CompositeDocumentExtractor,
    private readonly ocrProvider: OcrProvider,
    private readonly embeddingProvider: EmbeddingProvider,
    private readonly vectorStore: VectorStore
  ) {}

  enqueue(documentId: string, ownerId: string): void {
    const key = `${ownerId}:${documentId}`;
    if (this.activeJobs.has(key)) return;
    this.activeJobs.add(key);
    this.queue.push({ documentId, ownerId });
    setImmediate(() => {
      void this.drain();
    });
  }

  private async drain(): Promise<void> {
    if (this.isDraining) return;
    this.isDraining = true;
    try {
      while (this.queue.length > 0) {
        const next = this.queue.shift()!;
        await this.processSingle(next.documentId, next.ownerId);
        this.activeJobs.delete(`${next.ownerId}:${next.documentId}`);
      }
    } finally {
      this.isDraining = false;
    }
  }

  async processNow(documentId: string, ownerId: string): Promise<void> {
    await this.processSingle(documentId, ownerId);
  }

  private async processSingle(documentId: string, ownerId: string): Promise<void> {
    const doc = this.repo.getDocumentForOwner(ownerId, documentId);
    const storageKey = this.repo.getDocumentStorageKey(ownerId, documentId);
    if (!doc || !storageKey) {
      return;
    }

    let currentStage = 'extracting';
    try {
      this.repo.updateProcessingProgress({
        documentId,
        ownerId,
        status: doc.documentType === 'image' ? 'ocr_processing' : 'extracting',
        progressPct: 15,
      });

      const fileBuffer = await this.storage.readFile(storageKey);

      const extraction = await this.extractor.extract(
        fileBuffer,
        {
          filename: doc.originalFilename,
          mimeType: doc.mimeType,
          documentType: doc.documentType,
          languageHint: doc.language,
          chapterLabel: doc.chapterLabel,
        },
        {
          ocrProvider: this.ocrProvider,
          onProgress: (processedPages, totalPages) => {
            const pct = totalPages
              ? 15 + Math.min(45, Math.round((processedPages / totalPages) * 45))
              : 40;
            this.repo.updateProcessingProgress({
              documentId,
              ownerId,
              status: 'ocr_processing',
              progressPct: pct,
              processedPages,
              totalPages: totalPages ?? null,
            });
          },
        }
      );

      // Persist chapters
      currentStage = 'chunking';
      this.repo.updateProcessingProgress({
        documentId,
        ownerId,
        status: 'chunking',
        progressPct: 65,
        totalPages: extraction.pageCount,
      });

      const chapters: DocumentChapter[] = extraction.chapters.map((ch) => ({
        id: `ch_${crypto.randomUUID().slice(0, 12)}`,
        documentId,
        chapterOrder: ch.chapterOrder,
        title: ch.title,
        pageStart: ch.pageStart ?? null,
        pageEnd: ch.pageEnd ?? null,
      }));
      const chapterIdByTitle = new Map<string, string>();
      for (const ch of chapters) {
        chapterIdByTitle.set(ch.title.toLowerCase(), ch.id);
      }

      // Persist page/image refs cleanly
      const pagesWithKeys: Array<DocumentPage & { imageStorageKey?: string | null }> = [];
      for (const rawPage of extraction.pages) {
        let imageStorageKey: string | null = null;
        if (rawPage.imageBuffer && rawPage.hasImageRef) {
          const ext = rawPage.imageMimeType === 'image/jpeg' ? 'jpg' : 'png';
          imageStorageKey = await this.storage.saveFile(
            ownerId,
            documentId,
            `page_${rawPage.sequenceOrder}.${ext}`,
            rawPage.imageBuffer
          );
        }

        const matchedChapterId = rawPage.chapterTitle
          ? chapterIdByTitle.get(rawPage.chapterTitle.toLowerCase()) ?? null
          : chapters[0]?.id ?? null;

        pagesWithKeys.push({
          id: `pg_${crypto.randomUUID().slice(0, 12)}`,
          documentId,
          pageNumber: rawPage.pageNumber,
          sequenceOrder: rawPage.sequenceOrder,
          chapterId: matchedChapterId,
          chapterTitle: rawPage.chapterTitle ?? chapters[0]?.title ?? null,
          sectionHeading: rawPage.sectionHeading ?? null,
          textContent: rawPage.textContent,
          extractionMethod: rawPage.extractionMethod,
          confidence: rawPage.confidence,
          hasImageRef: rawPage.hasImageRef,
          imageUrl: null,
          imageStorageKey,
          warnings: rawPage.warnings,
        });
      }

      const chunks = buildStructureAwareChunks({
        documentId,
        ownerId,
        sourceType: doc.documentType,
        pages: pagesWithKeys,
        chapters,
      });

      if (chunks.length === 0) {
        throw new Error('Document produced no searchable chunks after cleaning.');
      }

      // Embed chunks in batches
      currentStage = 'embedding';
      this.repo.updateProcessingProgress({
        documentId,
        ownerId,
        status: 'embedding',
        progressPct: 80,
      });

      const batchSize = 16;
      const allVectors: number[][] = [];
      for (let i = 0; i < chunks.length; i += batchSize) {
        const slice = chunks.slice(i, i + batchSize).map((c) => c.content);
        const batchRes = await this.embeddingProvider.embedBatch(slice);
        allVectors.push(...batchRes.vectors);
      }

      // Index metadata + FTS5 + embeddings atomically
      currentStage = 'indexing';
      this.repo.updateProcessingProgress({
        documentId,
        ownerId,
        status: 'indexing',
        progressPct: 92,
      });

      this.repo.replaceDocumentContent({
        documentId,
        ownerId,
        pageCount: extraction.pageCount,
        language: extraction.languageDetected,
        warnings: extraction.warnings,
        chapters,
        pages: pagesWithKeys,
        chunks,
      });

      await this.vectorStore.deleteByDocumentId(documentId);
      await this.vectorStore.upsertEmbeddings(
        chunks.map((c, idx) => ({
          chunkId: c.id,
          documentId,
          ownerId,
          modelVersion: this.embeddingProvider.modelVersion,
          dimensions: this.embeddingProvider.dimensions,
          vector: allVectors[idx],
        }))
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Document processing failed unexpectedly.';
      this.repo.logProcessingError(documentId, currentStage, msg);
      this.repo.updateProcessingProgress({
        documentId,
        ownerId,
        status: 'failed',
        progressPct: 0,
        errorMessage: msg,
      });
    }
  }
}

