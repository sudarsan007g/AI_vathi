import crypto from 'node:crypto';
import path from 'node:path';
import JSZip from 'jszip';
import { DEFAULT_UPLOAD_LIMITS, DocumentType } from '@ai-vathi/shared';
import { ServerConfig } from '../config/env';

export interface ValidatedUploadFile {
  safeFilename: string;
  documentType: DocumentType;
  detectedMimeType: string;
  sizeBytes: number;
  fileHash: string;
}

export class FileValidationError extends Error {
  constructor(
    public readonly code:
      | 'EMPTY_FILE'
      | 'FILE_TOO_LARGE'
      | 'UNSUPPORTED_FORMAT'
      | 'CORRUPT_FILE'
      | 'EXTENSION_MISMATCH',
    message: string
  ) {
    super(message);
    this.name = 'FileValidationError';
  }
}

export function sanitizeFilename(rawName: string): string {
  const base = path.basename(rawName || 'document');
  const cleaned = base.replace(/[^a-zA-Z0-9._\-\u0B80-\u0BFF ]/g, '_').trim();
  return cleaned.slice(0, 180) || 'document';
}

function startsWithBytes(buf: Uint8Array, prefix: number[]): boolean {
  if (buf.length < prefix.length) return false;
  for (let i = 0; i < prefix.length; i += 1) {
    if (buf[i] !== prefix[i]) return false;
  }
  return true;
}

function isLikelyUtf8Text(buf: Uint8Array): boolean {
  const sample = buf.subarray(0, Math.min(buf.length, 4096));
  for (let i = 0; i < sample.length; i += 1) {
    if (sample[i] === 0) return false; // NUL byte -> binary file
  }
  const text = Buffer.from(sample).toString('utf8');
  return text.trim().length > 0 && !text.includes('\uFFFD');
}

export async function validateUploadedFile(
  buffer: Uint8Array,
  originalFilename: string,
  claimedMimeType: string | undefined,
  config: ServerConfig
): Promise<ValidatedUploadFile> {
  if (!buffer || buffer.length === 0) {
    throw new FileValidationError('EMPTY_FILE', 'The selected file is empty and has no content.');
  }

  const safeFilename = sanitizeFilename(originalFilename);
  const ext = path.extname(safeFilename).toLowerCase();

  let documentType: DocumentType;
  let detectedMimeType: string;
  let maxSize: number;

  if (startsWithBytes(buffer, [0x25, 0x50, 0x44, 0x46, 0x2d])) {
    // %PDF- signature
    documentType = 'pdf';
    detectedMimeType = 'application/pdf';
    maxSize = config.maxPdfBytes;
  } else if (startsWithBytes(buffer, [0xff, 0xd8, 0xff])) {
    documentType = 'image';
    detectedMimeType = 'image/jpeg';
    maxSize = config.maxImageBytes;
  } else if (startsWithBytes(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    documentType = 'image';
    detectedMimeType = 'image/png';
    maxSize = config.maxImageBytes;
  } else if (startsWithBytes(buffer, [0x50, 0x4b, 0x03, 0x04])) {
    // ZIP container — confirm it is genuinely a DOCX archive, not an arbitrary zip/apk/jar
    try {
      const zip = await JSZip.loadAsync(buffer);
      const hasContentTypes = Boolean(zip.file('[Content_Types].xml'));
      const hasWordDoc = Boolean(zip.file('word/document.xml'));
      if (!hasContentTypes || !hasWordDoc) {
        throw new FileValidationError(
          'UNSUPPORTED_FORMAT',
          'This ZIP file is not a valid Word (.docx) document.'
        );
      }
    } catch (err) {
      if (err instanceof FileValidationError) throw err;
      throw new FileValidationError(
        'CORRUPT_FILE',
        'The Word (.docx) file appears corrupted or unreadable.'
      );
    }
    documentType = 'docx';
    detectedMimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    maxSize = config.maxDocxBytes;
  } else if (
    (ext === '.txt' || claimedMimeType === 'text/plain') &&
    isLikelyUtf8Text(buffer)
  ) {
    documentType = 'text';
    detectedMimeType = 'text/plain';
    maxSize = DEFAULT_UPLOAD_LIMITS.maxTextSizeBytes;
  } else {
    throw new FileValidationError(
      'UNSUPPORTED_FORMAT',
      'Unsupported file format. Upload a valid PDF, DOCX, JPG, PNG, or UTF-8 text file.'
    );
  }

  if (buffer.length > maxSize) {
    const maxMb = (maxSize / (1024 * 1024)).toFixed(1);
    throw new FileValidationError(
      'FILE_TOO_LARGE',
      `File exceeds the ${maxMb} MB limit for ${documentType.toUpperCase()} uploads.`
    );
  }

  if (ext) {
    const validExtsByType: Record<DocumentType, string[]> = {
      pdf: ['.pdf'],
      docx: ['.docx'],
      image: ['.jpg', '.jpeg', '.png'],
      text: ['.txt'],
    };
    if (!validExtsByType[documentType].includes(ext)) {
      throw new FileValidationError(
        'EXTENSION_MISMATCH',
        `File extension "${ext}" does not match the actual ${documentType.toUpperCase()} file contents.`
      );
    }
  }

  const fileHash = crypto.createHash('sha256').update(buffer).digest('hex');

  return {
    safeFilename,
    documentType,
    detectedMimeType,
    sizeBytes: buffer.length,
    fileHash,
  };
}

