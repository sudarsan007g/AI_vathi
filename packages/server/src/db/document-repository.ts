import crypto from 'node:crypto';
import {
  AskScope,
  CitationReference,
  DocumentChapter,
  DocumentChunk,
  DocumentPage,
  DocumentProcessingStatus,
  ProcessingJob,
  StudyDocument,
} from '@ai-vathi/shared';
import { AppDatabase } from './database';

interface DocumentRow {
  id: string;
  owner_id: string;
  title: string;
  original_filename: string;
  mime_type: string;
  document_type: StudyDocument['documentType'];
  size_bytes: number;
  file_hash: string;
  storage_key: string;
  class_level: StudyDocument['classLevel'];
  board: StudyDocument['board'];
  subject: StudyDocument['subject'];
  language: StudyDocument['language'];
  chapter_label: string | null;
  status: DocumentProcessingStatus;
  progress_pct: number;
  page_count: number | null;
  chapter_count: number;
  chunk_count: number;
  error_message: string | null;
  warnings_json: string;
  created_at: string;
  updated_at: string;
  last_opened_at: string | null;
}

function mapDocRow(row: DocumentRow): StudyDocument {
  let warnings: string[] = [];
  try {
    warnings = JSON.parse(row.warnings_json) as string[];
  } catch {
    warnings = [];
  }
  return {
    id: row.id,
    ownerId: row.owner_id,
    title: row.title,
    originalFilename: row.original_filename,
    mimeType: row.mime_type,
    documentType: row.document_type,
    sizeBytes: row.size_bytes,
    fileHash: row.file_hash,
    classLevel: row.class_level,
    board: row.board,
    subject: row.subject,
    language: row.language,
    chapterLabel: row.chapter_label ?? undefined,
    status: row.status,
    progressPct: row.progress_pct,
    pageCount: row.page_count,
    chapterCount: row.chapter_count,
    chunkCount: row.chunk_count,
    errorMessage: row.error_message,
    warnings,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    lastOpenedAt: row.last_opened_at,
  };
}

export class DocumentRepository {
  constructor(private readonly database: AppDatabase) {}

  findDuplicateByHash(ownerId: string, fileHash: string): StudyDocument | null {
    const row = this.database.db
      .prepare('SELECT * FROM documents WHERE owner_id = ? AND file_hash = ? LIMIT 1')
      .get(ownerId, fileHash) as DocumentRow | undefined;
    return row ? mapDocRow(row) : null;
  }

  createDocumentWithJob(params: {
    id: string;
    ownerId: string;
    title: string;
    originalFilename: string;
    mimeType: string;
    documentType: StudyDocument['documentType'];
    sizeBytes: number;
    fileHash: string;
    storageKey: string;
    classLevel: StudyDocument['classLevel'];
    board: StudyDocument['board'];
    subject: StudyDocument['subject'];
    language: StudyDocument['language'];
    chapterLabel?: string;
  }): { document: StudyDocument; job: ProcessingJob } {
    const now = new Date().toISOString();
    const jobId = `job_${crypto.randomUUID()}`;

    this.database.transaction(() => {
      this.database.db
        .prepare(
          `INSERT INTO documents (
            id, owner_id, title, original_filename, mime_type, document_type,
            size_bytes, file_hash, storage_key, class_level, board, subject,
            language, chapter_label, status, progress_pct, page_count, chapter_count,
            chunk_count, error_message, warnings_json, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'queued', 5, NULL, 0, 0, NULL, '[]', ?, ?)`
        )
        .run(
          params.id,
          params.ownerId,
          params.title,
          params.originalFilename,
          params.mimeType,
          params.documentType,
          params.sizeBytes,
          params.fileHash,
          params.storageKey,
          params.classLevel,
          params.board,
          params.subject,
          params.language,
          params.chapterLabel ?? null,
          now,
          now
        );

      this.database.db
        .prepare(
          `INSERT INTO processing_jobs (
            id, document_id, owner_id, status, progress_pct, processed_pages,
            total_pages, attempt_count, last_error, created_at, updated_at
          ) VALUES (?, ?, ?, 'queued', 5, 0, NULL, 1, NULL, ?, ?)`
        )
        .run(jobId, params.id, params.ownerId, now, now);
    });

    const document = this.getDocumentForOwner(params.ownerId, params.id)!;
    const job = this.getLatestJobForDocument(params.ownerId, params.id)!;
    return { document, job };
  }

  getDocumentStorageKey(ownerId: string, documentId: string): string | null {
    const row = this.database.db
      .prepare('SELECT storage_key FROM documents WHERE id = ? AND owner_id = ?')
      .get(documentId, ownerId) as { storage_key: string } | undefined;
    return row?.storage_key ?? null;
  }

  getDocumentForOwner(ownerId: string, documentId: string): StudyDocument | null {
    const row = this.database.db
      .prepare('SELECT * FROM documents WHERE id = ? AND owner_id = ?')
      .get(documentId, ownerId) as DocumentRow | undefined;
    return row ? mapDocRow(row) : null;
  }

  listDocumentsForOwner(
    ownerId: string,
    filters?: { q?: string; subject?: string; classLevel?: number; board?: string }
  ): StudyDocument[] {
    const where = ['owner_id = ?'];
    const binds: Array<string | number> = [ownerId];

    if (filters?.q?.trim()) {
      where.push('(LOWER(title) LIKE ? OR LOWER(original_filename) LIKE ? OR LOWER(COALESCE(chapter_label, \'\')) LIKE ?)');
      const pat = `%${filters.q.trim().toLowerCase()}%`;
      binds.push(pat, pat, pat);
    }
    if (filters?.subject && filters.subject !== 'all') {
      where.push('subject = ?');
      binds.push(filters.subject);
    }
    if (filters?.classLevel !== undefined) {
      where.push('class_level = ?');
      binds.push(filters.classLevel);
    }
    if (filters?.board) {
      where.push('board = ?');
      binds.push(filters.board);
    }

    const rows = this.database.db
      .prepare(`SELECT * FROM documents WHERE ${where.join(' AND ')} ORDER BY updated_at DESC`)
      .all(...binds) as unknown as DocumentRow[];

    return rows.map(mapDocRow);
  }

  touchDocumentOpened(ownerId: string, documentId: string): void {
    const now = new Date().toISOString();
    this.database.db
      .prepare('UPDATE documents SET last_opened_at = ? WHERE id = ? AND owner_id = ?')
      .run(now, documentId, ownerId);
  }

  renameDocumentForOwner(ownerId: string, documentId: string, newTitle: string): StudyDocument | null {
    const now = new Date().toISOString();
    const res = this.database.db
      .prepare('UPDATE documents SET title = ?, updated_at = ? WHERE id = ? AND owner_id = ?')
      .run(newTitle.trim(), now, documentId, ownerId);
    if (Number(res.changes) === 0) return null;
    return this.getDocumentForOwner(ownerId, documentId);
  }

  updateProcessingProgress(params: {
    documentId: string;
    ownerId: string;
    status: DocumentProcessingStatus;
    progressPct: number;
    processedPages?: number;
    totalPages?: number | null;
    errorMessage?: string | null;
    warnings?: string[];
  }): void {
    const now = new Date().toISOString();
    this.database.transaction(() => {
      this.database.db
        .prepare(
          `UPDATE documents SET
            status = ?,
            progress_pct = ?,
            error_message = ?,
            warnings_json = COALESCE(?, warnings_json),
            updated_at = ?
           WHERE id = ? AND owner_id = ?`
        )
        .run(
          params.status,
          params.progressPct,
          params.errorMessage ?? null,
          params.warnings ? JSON.stringify(params.warnings) : null,
          now,
          params.documentId,
          params.ownerId
        );

      this.database.db
        .prepare(
          `UPDATE processing_jobs SET
            status = ?,
            progress_pct = ?,
            processed_pages = COALESCE(?, processed_pages),
            total_pages = COALESCE(?, total_pages),
            last_error = ?,
            updated_at = ?
           WHERE document_id = ? AND owner_id = ?`
        )
        .run(
          params.status,
          params.progressPct,
          params.processedPages ?? null,
          params.totalPages ?? null,
          params.errorMessage ?? null,
          now,
          params.documentId,
          params.ownerId
        );
    });
  }

  markRetryQueued(ownerId: string, documentId: string): ProcessingJob | null {
    const existing = this.getDocumentForOwner(ownerId, documentId);
    if (!existing) return null;
    const now = new Date().toISOString();
    this.database.transaction(() => {
      this.database.db
        .prepare(
          `UPDATE documents SET status = 'queued', progress_pct = 5, error_message = NULL, updated_at = ?
           WHERE id = ? AND owner_id = ?`
        )
        .run(now, documentId, ownerId);
      this.database.db
        .prepare(
          `UPDATE processing_jobs SET status = 'queued', progress_pct = 5, processed_pages = 0,
            attempt_count = attempt_count + 1, last_error = NULL, updated_at = ?
           WHERE document_id = ? AND owner_id = ?`
        )
        .run(now, documentId, ownerId);
    });
    return this.getLatestJobForDocument(ownerId, documentId);
  }

  logProcessingError(documentId: string, stage: string, errorMessage: string): void {
    this.database.db
      .prepare(
        `INSERT INTO processing_errors (id, document_id, stage, error_message, created_at)
         VALUES (?, ?, ?, ?, ?)`
      )
      .run(crypto.randomUUID(), documentId, stage, errorMessage, new Date().toISOString());
  }

  getLatestJobForDocument(ownerId: string, documentId: string): ProcessingJob | null {
    const row = this.database.db
      .prepare(
        `SELECT * FROM processing_jobs WHERE document_id = ? AND owner_id = ?
         ORDER BY updated_at DESC LIMIT 1`
      )
      .get(documentId, ownerId) as
      | {
          id: string;
          document_id: string;
          owner_id: string;
          status: DocumentProcessingStatus;
          progress_pct: number;
          processed_pages: number;
          total_pages: number | null;
          attempt_count: number;
          last_error: string | null;
          updated_at: string;
        }
      | undefined;
    if (!row) return null;
    return {
      id: row.id,
      documentId: row.document_id,
      ownerId: row.owner_id,
      status: row.status,
      progressPct: row.progress_pct,
      processedPages: row.processed_pages,
      totalPages: row.total_pages,
      attemptCount: row.attempt_count,
      lastError: row.last_error,
      updatedAt: row.updated_at,
    };
  }

  replaceDocumentContent(params: {
    documentId: string;
    ownerId: string;
    pageCount: number | null;
    language: StudyDocument['language'];
    warnings: string[];
    chapters: DocumentChapter[];
    pages: Array<DocumentPage & { imageStorageKey?: string | null }>;
    chunks: DocumentChunk[];
  }): void {
    const now = new Date().toISOString();

    this.database.transaction(() => {
      // Clear any previous chapters/pages/chunks/FTS before inserting (idempotent re-indexing)
      this.database.db.prepare('DELETE FROM chunks_fts WHERE document_id = ?').run(params.documentId);
      this.database.db.prepare('DELETE FROM document_chunks WHERE document_id = ?').run(params.documentId);
      this.database.db.prepare('DELETE FROM document_pages WHERE document_id = ?').run(params.documentId);
      this.database.db.prepare('DELETE FROM document_chapters WHERE document_id = ?').run(params.documentId);

      const insertChap = this.database.db.prepare(
        `INSERT INTO document_chapters (id, document_id, chapter_order, title, page_start, page_end)
         VALUES (?, ?, ?, ?, ?, ?)`
      );
      for (const ch of params.chapters) {
        insertChap.run(ch.id, ch.documentId, ch.chapterOrder, ch.title, ch.pageStart ?? null, ch.pageEnd ?? null);
      }

      const insertPage = this.database.db.prepare(
        `INSERT INTO document_pages (
          id, document_id, page_number, sequence_order, chapter_id, chapter_title,
          section_heading, text_content, extraction_method, confidence, has_image_ref,
          image_storage_key, warnings_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      for (const p of params.pages) {
        insertPage.run(
          p.id,
          p.documentId,
          p.pageNumber ?? null,
          p.sequenceOrder,
          p.chapterId ?? null,
          p.chapterTitle ?? null,
          p.sectionHeading ?? null,
          p.textContent,
          p.extractionMethod,
          p.confidence,
          p.hasImageRef ? 1 : 0,
          p.imageStorageKey ?? null,
          JSON.stringify(p.warnings || [])
        );
      }

      const insertChunk = this.database.db.prepare(
        `INSERT INTO document_chunks (
          id, document_id, owner_id, chunk_index, chapter_id, chapter_title,
          section_heading, page_start, page_end, source_type, extraction_method,
          confidence, content, content_hash, token_estimate
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      const insertFts = this.database.db.prepare(
        `INSERT INTO chunks_fts (chunk_id, document_id, owner_id, chapter_title, section_heading, content)
         VALUES (?, ?, ?, ?, ?, ?)`
      );

      for (const ck of params.chunks) {
        insertChunk.run(
          ck.id,
          ck.documentId,
          ck.ownerId,
          ck.chunkIndex,
          ck.chapterId ?? null,
          ck.chapterTitle ?? null,
          ck.sectionHeading ?? null,
          ck.pageStart ?? null,
          ck.pageEnd ?? null,
          ck.sourceType,
          ck.extractionMethod,
          ck.confidence,
          ck.content,
          ck.contentHash,
          ck.tokenEstimate
        );
        insertFts.run(
          ck.id,
          ck.documentId,
          ck.ownerId,
          ck.chapterTitle ?? '',
          ck.sectionHeading ?? '',
          ck.content
        );
      }

      this.database.db
        .prepare(
          `UPDATE documents SET
            page_count = ?,
            language = ?,
            chapter_count = ?,
            chunk_count = ?,
            warnings_json = ?,
            status = 'completed',
            progress_pct = 100,
            error_message = NULL,
            updated_at = ?
           WHERE id = ? AND owner_id = ?`
        )
        .run(
          params.pageCount,
          params.language,
          params.chapters.length,
          params.chunks.length,
          JSON.stringify(params.warnings),
          now,
          params.documentId,
          params.ownerId
        );

      this.database.db
        .prepare(
          `UPDATE processing_jobs SET
            status = 'completed',
            progress_pct = 100,
            total_pages = ?,
            last_error = NULL,
            updated_at = ?
           WHERE document_id = ? AND owner_id = ?`
        )
        .run(params.pageCount, now, params.documentId, params.ownerId);
    });
  }

  listChaptersForDocument(ownerId: string, documentId: string): DocumentChapter[] {
    const doc = this.getDocumentForOwner(ownerId, documentId);
    if (!doc) return [];
    const rows = this.database.db
      .prepare('SELECT * FROM document_chapters WHERE document_id = ? ORDER BY chapter_order ASC')
      .all(documentId) as Array<{
      id: string;
      document_id: string;
      chapter_order: number;
      title: string;
      page_start: number | null;
      page_end: number | null;
    }>;

    return rows.map((r) => ({
      id: r.id,
      documentId: r.document_id,
      chapterOrder: r.chapter_order,
      title: r.title,
      pageStart: r.page_start,
      pageEnd: r.page_end,
    }));
  }

  listPagesForDocument(
    ownerId: string,
    documentId: string,
    opts?: { offset?: number; limit?: number; pageNumber?: number }
  ): DocumentPage[] {
    const doc = this.getDocumentForOwner(ownerId, documentId);
    if (!doc) return [];

    const where = ['document_id = ?'];
    const binds: Array<string | number> = [documentId];
    if (opts?.pageNumber !== undefined) {
      where.push('page_number = ?');
      binds.push(opts.pageNumber);
    }

    const limit = Math.min(100, Math.max(1, opts?.limit ?? 30));
    const offset = Math.max(0, opts?.offset ?? 0);

    const rows = this.database.db
      .prepare(
        `SELECT * FROM document_pages WHERE ${where.join(' AND ')}
         ORDER BY sequence_order ASC LIMIT ? OFFSET ?`
      )
      .all(...binds, limit, offset) as Array<{
      id: string;
      document_id: string;
      page_number: number | null;
      sequence_order: number;
      chapter_id: string | null;
      chapter_title: string | null;
      section_heading: string | null;
      text_content: string;
      extraction_method: DocumentPage['extractionMethod'];
      confidence: number;
      has_image_ref: number;
      image_storage_key: string | null;
      warnings_json: string;
    }>;

    return rows.map((r) => ({
      id: r.id,
      documentId: r.document_id,
      pageNumber: r.page_number,
      sequenceOrder: r.sequence_order,
      chapterId: r.chapter_id,
      chapterTitle: r.chapter_title,
      sectionHeading: r.section_heading,
      textContent: r.text_content,
      extractionMethod: r.extraction_method,
      confidence: r.confidence,
      hasImageRef: Boolean(r.has_image_ref),
      imageUrl: r.image_storage_key
        ? `/v1/documents/${documentId}/pages/${r.sequence_order}/image`
        : null,
      warnings: JSON.parse(r.warnings_json || '[]') as string[],
    }));
  }

  getPageImageStorageKey(ownerId: string, documentId: string, sequenceOrder: number): string | null {
    const row = this.database.db
      .prepare(
        `SELECT dp.image_storage_key
         FROM document_pages dp
         JOIN documents d ON d.id = dp.document_id
         WHERE dp.document_id = ? AND d.owner_id = ? AND dp.sequence_order = ?`
      )
      .get(documentId, ownerId, sequenceOrder) as { image_storage_key: string | null } | undefined;
    return row?.image_storage_key ?? null;
  }

  deleteDocumentForOwner(ownerId: string, documentId: string): boolean {
    const res = this.database.transaction(() => {
      this.database.db
        .prepare('DELETE FROM chunks_fts WHERE document_id = ? AND owner_id = ?')
        .run(documentId, ownerId);
      const r = this.database.db
        .prepare('DELETE FROM documents WHERE id = ? AND owner_id = ?')
        .run(documentId, ownerId);
      return Number(r.changes) > 0;
    });
    return res;
  }

  verifyScopeOwnership(ownerId: string, scope: AskScope): boolean {
    if (!scope.documentIds || scope.documentIds.length === 0) {
      return true;
    }
    const placeholders = scope.documentIds.map(() => '?').join(', ');
    const row = this.database.db
      .prepare(
        `SELECT COUNT(*) AS cnt FROM documents WHERE owner_id = ? AND id IN (${placeholders})`
      )
      .get(ownerId, ...scope.documentIds) as { cnt: number };
    return row.cnt === new Set(scope.documentIds).size;
  }

  logRetrievalAndTurn(params: {
    ownerId: string;
    queryText: string;
    scope: AskScope;
    diagnosticsJson: string;
    answerText: string;
    structuredAnswerJson: string;
    citations: CitationReference[];
    conversationId?: string;
  }): string {
    const now = new Date().toISOString();
    const convId = params.conversationId || `conv_${crypto.randomUUID()}`;
    const userMsgId = `msg_${crypto.randomUUID()}`;
    const aiMsgId = `msg_${crypto.randomUUID()}`;

    this.database.transaction(() => {
      const existingConv = this.database.db
        .prepare('SELECT id FROM conversations WHERE id = ? AND owner_id = ?')
        .get(convId, params.ownerId);

      if (!existingConv) {
        this.database.db
          .prepare(
            `INSERT INTO conversations (id, owner_id, scope_json, title, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?)`
          )
          .run(convId, params.ownerId, JSON.stringify(params.scope), params.queryText.slice(0, 80), now, now);
      } else {
        this.database.db
          .prepare('UPDATE conversations SET updated_at = ? WHERE id = ?')
          .run(now, convId);
      }

      this.database.db
        .prepare(
          `INSERT INTO retrieval_logs (id, owner_id, query_text, scope_json, diagnostics_json, created_at)
           VALUES (?, ?, ?, ?, ?, ?)`
        )
        .run(crypto.randomUUID(), params.ownerId, params.queryText, JSON.stringify(params.scope), params.diagnosticsJson, now);

      this.database.db
        .prepare(
          `INSERT INTO messages (id, conversation_id, owner_id, role, content, structured_json, created_at)
           VALUES (?, ?, ?, 'user', ?, NULL, ?)`
        )
        .run(userMsgId, convId, params.ownerId, params.queryText, now);

      this.database.db
        .prepare(
          `INSERT INTO messages (id, conversation_id, owner_id, role, content, structured_json, created_at)
           VALUES (?, ?, ?, 'assistant', ?, ?, ?)`
        )
        .run(aiMsgId, convId, params.ownerId, params.answerText, params.structuredAnswerJson, now);

      const insertCit = this.database.db.prepare(
        `INSERT INTO citations (id, message_id, document_id, chunk_id, page_start, page_end, chapter, excerpt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      );
      for (const c of params.citations) {
        insertCit.run(
          crypto.randomUUID(),
          aiMsgId,
          c.documentId,
          c.chunkId,
          c.pageStart ?? null,
          c.pageEnd ?? null,
          c.chapter ?? null,
          c.excerpt
        );
      }
    });

    return convId;
  }

  listSavedDocumentIds(ownerId: string): string[] {
    const rows = this.database.db
      .prepare('SELECT document_id FROM saved_materials WHERE owner_id = ? ORDER BY saved_at DESC')
      .all(ownerId) as Array<{ document_id: string }>;
    return rows.map((r) => r.document_id);
  }

  toggleSavedDocument(ownerId: string, documentId: string): boolean {
    const doc = this.getDocumentForOwner(ownerId, documentId);
    if (!doc) return false;
    const existing = this.database.db
      .prepare('SELECT 1 FROM saved_materials WHERE owner_id = ? AND document_id = ?')
      .get(ownerId, documentId);

    if (existing) {
      this.database.db
        .prepare('DELETE FROM saved_materials WHERE owner_id = ? AND document_id = ?')
        .run(ownerId, documentId);
      return false;
    }

    this.database.db
      .prepare('INSERT INTO saved_materials (owner_id, document_id, saved_at) VALUES (?, ?, ?)')
      .run(ownerId, documentId, new Date().toISOString());
    return true;
  }
}
