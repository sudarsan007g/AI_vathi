export const VALID_DOCUMENT_TYPES = ['pdf', 'docx', 'image', 'text'] as const;
export type DocumentType = (typeof VALID_DOCUMENT_TYPES)[number];

export const VALID_DOCUMENT_STATUSES = [
  'selected',
  'uploading',
  'uploaded',
  'queued',
  'extracting',
  'ocr_processing',
  'chunking',
  'embedding',
  'indexing',
  'completed',
  'failed',
] as const;
export type DocumentProcessingStatus = (typeof VALID_DOCUMENT_STATUSES)[number];

export const VALID_EXTRACTION_METHODS = [
  'pdf_text',
  'docx_xml',
  'ocr',
  'hybrid',
  'direct_text',
] as const;
export type ExtractionMethod = (typeof VALID_EXTRACTION_METHODS)[number];

export const VALID_DOCUMENT_LANGUAGES = ['en', 'ta', 'mixed'] as const;
export type DocumentLanguage = (typeof VALID_DOCUMENT_LANGUAGES)[number];

export const VALID_ASK_SCOPE_MODES = [
  'document',
  'chapter',
  'subject_documents',
  'selected_documents',
  'general',
] as const;
export type AskScopeMode = (typeof VALID_ASK_SCOPE_MODES)[number];

export const ALLOWED_UPLOAD_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/jpeg',
  'image/png',
  'text/plain',
] as const;

export const ALLOWED_UPLOAD_EXTENSIONS = [
  '.pdf',
  '.docx',
  '.jpg',
  '.jpeg',
  '.png',
  '.txt',
] as const;

export const DEFAULT_UPLOAD_LIMITS = {
  maxPdfSizeBytes: 25 * 1024 * 1024, // 25 MB
  maxDocxSizeBytes: 15 * 1024 * 1024, // 15 MB
  maxImageSizeBytes: 10 * 1024 * 1024, // 10 MB
  maxTextSizeBytes: 512 * 1024, // 512 KB
  maxPages: 500,
  chunkMaxChars: 950,
  chunkOverlapChars: 160,
  minExtractableCharsPerPdfPage: 45,
} as const;

