import { VectorSearchHit, VectorStore } from '@ai-vathi/shared';
import { AppDatabase } from '../db/database';

function encodeFloat32Vector(vector: number[]): Uint8Array {
  const f32 = new Float32Array(vector);
  return new Uint8Array(f32.buffer, f32.byteOffset, f32.byteLength);
}

function decodeFloat32Vector(blob: Uint8Array): Float32Array {
  const aligned = Buffer.from(blob);
  return new Float32Array(aligned.buffer, aligned.byteOffset, Math.floor(aligned.byteLength / 4));
}

function cosineSimilarity(a: number[], b: Float32Array): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i += 1) {
    const va = a[i];
    const vb = b[i];
    dot += va * vb;
    normA += va * va;
    normB += vb * vb;
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 0 ? Math.max(0, Math.min(1, dot / denom)) : 0;
}

export class SqliteVectorStore implements VectorStore {
  constructor(
    private readonly database: AppDatabase,
    private readonly isRealSemantic: boolean
  ) {}

  async upsertEmbeddings(
    items: Array<{
      chunkId: string;
      documentId: string;
      ownerId: string;
      modelVersion: string;
      dimensions: number;
      vector: number[];
    }>
  ): Promise<void> {
    if (items.length === 0) return;

    const stmt = this.database.db.prepare(`
      INSERT INTO chunk_embeddings (
        chunk_id, document_id, owner_id, model_version, dimensions, is_real_semantic, vector_blob
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(chunk_id) DO UPDATE SET
        model_version = excluded.model_version,
        dimensions = excluded.dimensions,
        is_real_semantic = excluded.is_real_semantic,
        vector_blob = excluded.vector_blob
    `);

    this.database.transaction(() => {
      for (const item of items) {
        stmt.run(
          item.chunkId,
          item.documentId,
          item.ownerId,
          item.modelVersion,
          item.dimensions,
          this.isRealSemantic ? 1 : 0,
          encodeFloat32Vector(item.vector)
        );
      }
    });
  }

  async searchSimilar(params: {
    ownerId: string;
    queryVector: number[];
    modelVersion: string;
    documentIds?: string[];
    chapterId?: string;
    subject?: string;
    classLevel?: number;
    board?: string;
    limit: number;
  }): Promise<VectorSearchHit[]> {
    const where: string[] = [
      'ce.owner_id = ?',
      'ce.model_version = ?',
      "d.status = 'completed'",
    ];
    const bind: Array<string | number> = [params.ownerId, params.modelVersion];

    if (params.documentIds && params.documentIds.length > 0) {
      where.push(`ce.document_id IN (${params.documentIds.map(() => '?').join(', ')})`);
      bind.push(...params.documentIds);
    }
    if (params.chapterId) {
      where.push('dc.chapter_id = ?');
      bind.push(params.chapterId);
    }
    if (params.subject) {
      where.push('d.subject = ?');
      bind.push(params.subject);
    }
    if (params.classLevel !== undefined) {
      where.push('d.class_level = ?');
      bind.push(params.classLevel);
    }
    if (params.board) {
      where.push('d.board = ?');
      bind.push(params.board);
    }

    const sql = `
      SELECT ce.chunk_id, ce.vector_blob
      FROM chunk_embeddings ce
      JOIN document_chunks dc ON dc.id = ce.chunk_id
      JOIN documents d ON d.id = ce.document_id
      WHERE ${where.join(' AND ')}
    `;

    const rows = this.database.db.prepare(sql).all(...bind) as Array<{
      chunk_id: string;
      vector_blob: Uint8Array;
    }>;

    const scored: VectorSearchHit[] = [];
    for (const row of rows) {
      const vec = decodeFloat32Vector(row.vector_blob);
      const score = cosineSimilarity(params.queryVector, vec);
      scored.push({ chunkId: row.chunk_id, score });
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, params.limit);
  }

  async deleteByDocumentId(documentId: string): Promise<void> {
    this.database.db.prepare('DELETE FROM chunk_embeddings WHERE document_id = ?').run(documentId);
  }
}

