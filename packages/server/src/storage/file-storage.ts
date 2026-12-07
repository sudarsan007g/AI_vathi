import fs from 'node:fs/promises';
import path from 'node:path';

export interface FileStorageProvider {
  saveFile(ownerId: string, documentId: string, relativeName: string, buffer: Uint8Array): Promise<string>;
  readFile(storageKey: string): Promise<Buffer>;
  deleteDocumentFiles(ownerId: string, documentId: string): Promise<void>;
  exists(storageKey: string): Promise<boolean>;
}

/**
 * Private local disk storage kept strictly outside HTTP public routes.
 * Production deployments can swap this interface for S3 or private Object Storage.
 */
export class LocalPrivateFileStorage implements FileStorageProvider {
  constructor(private readonly rootDir: string) {}

  private sanitizeSegment(seg: string): string {
    const cleaned = seg.replace(/[^a-zA-Z0-9._-]/g, '_');
    if (!cleaned || cleaned === '.' || cleaned === '..') {
      throw new Error('Invalid storage path segment.');
    }
    return cleaned;
  }

  private resolveSafeKeyPath(storageKey: string): string {
    const normalized = path.normalize(storageKey).replace(/^(\.\.[/\\])+/, '');
    const full = path.resolve(this.rootDir, normalized);
    const rootResolved = path.resolve(this.rootDir);
    if (!full.startsWith(rootResolved + path.sep) && full !== rootResolved) {
      throw new Error('Blocked unsafe file storage traversal attempt.');
    }
    return full;
  }

  async saveFile(
    ownerId: string,
    documentId: string,
    relativeName: string,
    buffer: Uint8Array
  ): Promise<string> {
    const safeOwner = this.sanitizeSegment(ownerId);
    const safeDoc = this.sanitizeSegment(documentId);
    const safeFile = this.sanitizeSegment(relativeName);
    const key = path.join(safeOwner, safeDoc, safeFile);
    const fullPath = this.resolveSafeKeyPath(key);

    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, buffer);
    return key;
  }

  async readFile(storageKey: string): Promise<Buffer> {
    const fullPath = this.resolveSafeKeyPath(storageKey);
    return fs.readFile(fullPath);
  }

  async exists(storageKey: string): Promise<boolean> {
    try {
      const fullPath = this.resolveSafeKeyPath(storageKey);
      await fs.access(fullPath);
      return true;
    } catch {
      return false;
    }
  }

  async deleteDocumentFiles(ownerId: string, documentId: string): Promise<void> {
    const safeOwner = this.sanitizeSegment(ownerId);
    const safeDoc = this.sanitizeSegment(documentId);
    const docDir = this.resolveSafeKeyPath(path.join(safeOwner, safeDoc));
    await fs.rm(docDir, { recursive: true, force: true });
  }
}

