import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export interface ServerConfig {
  port: number;
  host: string;
  dataDir: string;
  dbPath: string;
  storageDir: string;
  geminiApiKey: string;
  geminiModel: string;
  geminiEmbeddingModel: string;
  geminiEmbeddingDimensions: number;
  ocrLanguages: string;
  maxPages: number;
  maxPdfBytes: number;
  maxDocxBytes: number;
  maxImageBytes: number;
}

export function loadServerConfig(overrides?: Partial<ServerConfig>): ServerConfig {
  const dataDir =
    overrides?.dataDir ||
    process.env.AI_VATHI_DATA_DIR?.trim() ||
    path.resolve(__dirname, '../../data');

  return {
    port: overrides?.port ?? (Number(process.env.PORT) || 3001),
    host: overrides?.host || process.env.HOST?.trim() || '0.0.0.0',
    dataDir,
    dbPath: overrides?.dbPath || path.join(dataDir, 'ai-vathi.sqlite'),
    storageDir: overrides?.storageDir || path.join(dataDir, 'private-files'),
    geminiApiKey: overrides?.geminiApiKey ?? (process.env.GEMINI_API_KEY?.trim() || ''),
    geminiModel: overrides?.geminiModel || process.env.GEMINI_MODEL?.trim() || 'gemini-3-flash',
    geminiEmbeddingModel:
      overrides?.geminiEmbeddingModel ||
      process.env.GEMINI_EMBEDDING_MODEL?.trim() ||
      'gemini-embedding-001',
    geminiEmbeddingDimensions:
      overrides?.geminiEmbeddingDimensions ??
      (Number(process.env.GEMINI_EMBEDDING_DIMENSIONS) || 768),
    ocrLanguages: overrides?.ocrLanguages || process.env.OCR_LANGUAGES?.trim() || 'eng+tam',
    maxPages: overrides?.maxPages ?? (Number(process.env.MAX_DOCUMENT_PAGES) || 500),
    maxPdfBytes: overrides?.maxPdfBytes ?? 25 * 1024 * 1024,
    maxDocxBytes: overrides?.maxDocxBytes ?? 15 * 1024 * 1024,
    maxImageBytes: overrides?.maxImageBytes ?? 10 * 1024 * 1024,
  };
}

