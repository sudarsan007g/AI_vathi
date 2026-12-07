import { GoogleGenAI } from '@google/genai';
import { EmbeddingBatchResult, EmbeddingProvider } from '@ai-vathi/shared';

function l2Normalize(vec: number[]): number[] {
  let normSq = 0;
  for (const v of vec) normSq += v * v;
  const norm = Math.sqrt(normSq);
  if (norm === 0) return vec;
  return vec.map((v) => v / norm);
}

/**
 * Real semantic EmbeddingProvider backed by Google Gemini Embeddings (`gemini-embedding-001`).
 */
export class GeminiEmbeddingProvider implements EmbeddingProvider {
  public readonly id = 'gemini-embeddings';
  public readonly isRealSemanticProvider = true;
  private client: GoogleGenAI;

  constructor(
    apiKey: string,
    public readonly modelVersion = 'gemini-embedding-001',
    public readonly dimensions = 768
  ) {
    this.client = new GoogleGenAI({ apiKey });
  }

  private async embedWithRetry(text: string): Promise<number[]> {
    let lastErr: unknown;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        const res = await this.client.models.embedContent({
          model: this.modelVersion,
          contents: text,
          config: {
            outputDimensionality: this.dimensions,
          },
        });
        const values = res.embeddings?.[0]?.values;
        if (!values || values.length === 0) {
          throw new Error('Gemini returned empty embedding vector.');
        }
        if (values.length !== this.dimensions) {
          throw new Error(
            `Expected ${this.dimensions} embedding dimensions, received ${values.length}.`
          );
        }
        return l2Normalize(values);
      } catch (err) {
        lastErr = err;
        await new Promise((r) => setTimeout(r, 300 * (attempt + 1)));
      }
    }
    throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
  }

  async embedBatch(texts: string[]): Promise<EmbeddingBatchResult> {
    if (texts.length === 0) {
      return {
        vectors: [],
        modelVersion: this.modelVersion,
        dimensions: this.dimensions,
      };
    }

    const vectors: number[][] = [];
    for (const txt of texts) {
      const cleaned = txt.trim() || 'empty';
      vectors.push(await this.embedWithRetry(cleaned));
    }

    return {
      vectors,
      modelVersion: this.modelVersion,
      dimensions: this.dimensions,
      usageTokens: texts.reduce((acc, t) => acc + Math.ceil(t.length / 4), 0),
    };
  }

  async embedQuery(text: string): Promise<number[]> {
    return this.embedWithRetry(text.trim() || 'query');
  }
}

/**
 * Deterministic local lexical projection fallback for offline development and automated contract tests.
 * Explicitly sets `isRealSemanticProvider = false` and never pretends to be neural embeddings.
 */
export class LexicalDevelopmentEmbeddingProvider implements EmbeddingProvider {
  public readonly id = 'dev-lexical-fallback';
  public readonly modelVersion = 'dev-lexical-hash-v1';
  public readonly dimensions = 256;
  public readonly isRealSemanticProvider = false;

  private projectText(text: string): number[] {
    const vec = new Array<number>(this.dimensions).fill(0);
    const normalized = text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ');
    const tokens = normalized.split(/\s+/).filter((t) => t.length >= 2);

    for (const token of tokens) {
      let h = 2166136261;
      for (let i = 0; i < token.length; i += 1) {
        h ^= token.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      const idx = Math.abs(h) % this.dimensions;
      vec[idx] += 1;

      // Also hash character trigrams so Tamil morphological suffixes & stemmed English match cleanly
      if (token.length >= 4) {
        for (let i = 0; i <= token.length - 3; i += 1) {
          const tri = token.slice(i, i + 3);
          let th = 2166136261;
          for (let j = 0; j < tri.length; j += 1) {
            th ^= tri.charCodeAt(j);
            th = Math.imul(th, 16777619);
          }
          const tIdx = Math.abs(th) % this.dimensions;
          vec[tIdx] += 0.35;
        }
      }
    }

    return l2Normalize(vec);
  }

  async embedBatch(texts: string[]): Promise<EmbeddingBatchResult> {
    return {
      vectors: texts.map((t) => this.projectText(t)),
      modelVersion: this.modelVersion,
      dimensions: this.dimensions,
    };
  }

  async embedQuery(text: string): Promise<number[]> {
    return this.projectText(text);
  }
}

