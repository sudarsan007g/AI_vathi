import {
  DocumentExtractionResult,
  DocumentExtractor,
  OcrProvider,
} from '@ai-vathi/shared';
import { loadImage } from '@napi-rs/canvas';
import { assignChaptersToPages, detectLanguageScript } from './text-utils';
import { extractPdfDocument } from './pdf-extractor';
import { extractDocxDocument } from './docx-extractor';

export class CompositeDocumentExtractor implements DocumentExtractor {
  public readonly supportedTypes = ['pdf', 'docx', 'image', 'text'] as const;

  constructor(private readonly maxPages: number) {}

  async extract(
    buffer: Uint8Array,
    metadata: {
      filename: string;
      mimeType: string;
      documentType: 'pdf' | 'docx' | 'image' | 'text';
      languageHint?: 'en' | 'ta' | 'mixed';
      chapterLabel?: string;
    },
    deps: { ocrProvider?: OcrProvider; onProgress?: (processedPages: number, totalPages?: number) => void }
  ): Promise<DocumentExtractionResult> {
    if (metadata.documentType === 'pdf') {
      return extractPdfDocument(buffer, {
        maxPages: this.maxPages,
        languageHint: metadata.languageHint,
        ocrProvider: deps.ocrProvider,
        fallbackChapterLabel: metadata.chapterLabel,
        onProgress: deps.onProgress,
      });
    }

    if (metadata.documentType === 'docx') {
      const res = await extractDocxDocument(buffer, {
        fallbackChapterLabel: metadata.chapterLabel,
      });
      deps.onProgress?.(res.pages.length, res.pages.length);
      return res;
    }

    if (metadata.documentType === 'text') {
      const rawText = Buffer.from(buffer).toString('utf8').trim();
      if (!rawText) {
        throw new Error('Text material is empty.');
      }
      const structured = assignChaptersToPages(
        [
          {
            pageNumber: 1,
            sequenceOrder: 1,
            textContent: rawText,
            extractionMethod: 'direct_text',
            confidence: 1,
            hasImageRef: false,
            warnings: [],
          },
        ],
        metadata.chapterLabel || metadata.filename
      );
      deps.onProgress?.(1, 1);
      return {
        pageCount: 1,
        chapters: structured.chapters,
        pages: structured.pages,
        warnings: [],
        languageDetected: detectLanguageScript(rawText),
      };
    }

    // Image (JPG / JPEG / PNG): validate image decode cleanly, preserve image, run OCR
    try {
      await loadImage(Buffer.from(buffer));
    } catch {
      throw new Error('Could not decode image. The file appears corrupted.');
    }

    if (!deps.ocrProvider) {
      throw new Error('OCR provider is not configured for image extraction.');
    }

    const ocrResult = await deps.ocrProvider.recognizeImage(buffer, {
      mimeType: metadata.mimeType,
      languageHint: metadata.languageHint,
      pageNumber: 1,
    });

    const warnings = [...ocrResult.warnings];
    if (!ocrResult.text) {
      warnings.push('Saved original textbook image, though automatic OCR text could not be read.');
    }

    const structured = assignChaptersToPages(
      [
        {
          pageNumber: 1,
          sequenceOrder: 1,
          textContent:
            ocrResult.text ||
            '[Original textbook image saved — readable printed text was limited or unclear.]',
          extractionMethod: 'ocr',
          confidence: ocrResult.confidence,
          hasImageRef: true,
          imageBuffer: buffer,
          imageMimeType: metadata.mimeType,
          warnings,
        },
      ],
      metadata.chapterLabel || metadata.filename
    );

    deps.onProgress?.(1, 1);

    return {
      pageCount: 1,
      chapters: structured.chapters,
      pages: structured.pages,
      warnings,
      languageDetected: ocrResult.languageDetected ?? 'en',
    };
  }
}

