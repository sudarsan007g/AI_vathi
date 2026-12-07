import {
  DEFAULT_UPLOAD_LIMITS,
  DocumentExtractionResult,
  ExtractedPageInput,
  OcrProvider,
} from '@ai-vathi/shared';
import { createCanvas } from '@napi-rs/canvas';
import { assignChaptersToPages, detectLanguageScript, looksLikeGarbledText } from './text-utils';

const dynamicImport = new Function('specifier', 'return import(specifier);') as (
  specifier: string
) => Promise<{
  getDocument: (params: Record<string, unknown>) => { promise: Promise<PdfDocumentProxy> };
}>;

interface PdfTextItem {
  str: string;
  transform: number[];
  hasEOL?: boolean;
}

interface PdfPageProxy {
  getTextContent: () => Promise<{ items: Array<PdfTextItem | Record<string, unknown>> }>;
  getViewport: (opts: { scale: number }) => { width: number; height: number };
  render: (opts: { canvasContext: unknown; viewport: unknown }) => { promise: Promise<void> };
  cleanup?: () => void;
}

interface PdfDocumentProxy {
  numPages: number;
  getPage: (pageNumber: number) => Promise<PdfPageProxy>;
  destroy?: () => Promise<void>;
}

function reconstructPageLines(items: Array<PdfTextItem | Record<string, unknown>>): string {
  const rows: Array<{ y: number; cells: Array<{ x: number; text: string }> }> = [];

  for (const raw of items) {
    if (!('str' in raw) || typeof raw.str !== 'string') continue;
    const text = raw.str;
    if (!text) continue;
    const transform = Array.isArray(raw.transform) ? raw.transform : [1, 0, 0, 1, 0, 0];
    const x = Number(transform[4] || 0);
    const y = Number(transform[5] || 0);

    let matchedRow = rows.find((r) => Math.abs(r.y - y) <= 4.5);
    if (!matchedRow) {
      matchedRow = { y, cells: [] };
      rows.push(matchedRow);
    }
    matchedRow.cells.push({ x, text });
  }

  // Top-to-bottom PDF visual order (higher Y first in PDF coordinates)
  rows.sort((a, b) => b.y - a.y);

  const lines: string[] = [];
  for (const row of rows) {
    row.cells.sort((a, b) => a.x - b.x);
    let line = '';
    let prevX: number | null = null;
    for (const cell of row.cells) {
      const piece = cell.text.trimEnd();
      if (!piece.trim()) continue;
      if (prevX !== null) {
        const gap = cell.x - prevX;
        if (gap > 36) {
          line += ' | ';
        } else if (!line.endsWith(' ') && !piece.startsWith(' ')) {
          line += ' ';
        }
      }
      line += piece.trimStart();
      prevX = cell.x + piece.length * 4.5;
    }
    if (line.trim()) {
      lines.push(line.trim());
    }
  }

  return lines.join('\n');
}

async function renderPdfPageToPng(page: PdfPageProxy): Promise<Uint8Array | null> {
  try {
    const viewport = page.getViewport({ scale: 1.6 });
    const width = Math.max(1, Math.floor(viewport.width));
    const height = Math.max(1, Math.floor(viewport.height));
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    await page.render({ canvasContext: ctx, viewport }).promise;
    return canvas.toBuffer('image/png');
  } catch {
    return null;
  }
}

export async function extractPdfDocument(
  buffer: Uint8Array,
  options: {
    maxPages: number;
    languageHint?: 'en' | 'ta' | 'mixed';
    ocrProvider?: OcrProvider;
    fallbackChapterLabel?: string;
    onProgress?: (processedPages: number, totalPages: number) => void;
  }
): Promise<DocumentExtractionResult> {
  const pdfjs = await dynamicImport('pdfjs-dist/legacy/build/pdf.mjs');
  let pdfDoc: PdfDocumentProxy;

  try {
    const loadingTask = pdfjs.getDocument({
      data: new Uint8Array(buffer),
      disableWorker: true,
      useWorkerFetch: false,
      isEvalSupported: false,
      verbosity: 0,
    });
    pdfDoc = await loadingTask.promise;
  } catch {
    throw new Error('Could not parse PDF. The file may be corrupted or password-protected.');
  }

  try {
    const totalPages = pdfDoc.numPages;
    if (!totalPages || totalPages < 1) {
      throw new Error('The uploaded PDF contains zero pages.');
    }
    if (totalPages > options.maxPages) {
      throw new Error(
        `PDF has ${totalPages} pages, which exceeds the ${options.maxPages}-page processing limit.`
      );
    }

    const pages: ExtractedPageInput[] = [];
    const globalWarnings: string[] = [];
    const failedOcrPages: number[] = [];

    for (let pageNum = 1; pageNum <= totalPages; pageNum += 1) {
      const page = await pdfDoc.getPage(pageNum);
      const textContent = await page.getTextContent();
      const rawPageText = reconstructPageLines(textContent.items).trim();
      const meaningfulChars = rawPageText.replace(/[\s|._\-]+/g, '').length;
      const garbled = looksLikeGarbledText(rawPageText);
      const needsOcr =
        meaningfulChars < DEFAULT_UPLOAD_LIMITS.minExtractableCharsPerPdfPage || garbled;

      if (!needsOcr) {
        pages.push({
          pageNumber: pageNum,
          sequenceOrder: pageNum,
          textContent: rawPageText,
          extractionMethod: 'pdf_text',
          confidence: 0.96,
          hasImageRef: false,
          warnings: [],
        });
      } else {
        const renderedPng = await renderPdfPageToPng(page);
        if (renderedPng && options.ocrProvider) {
          const ocrResult = await options.ocrProvider.recognizeImage(renderedPng, {
            mimeType: 'image/png',
            languageHint: options.languageHint,
            pageNumber: pageNum,
          });
          const pageWarnings = [...ocrResult.warnings];
          if (garbled) {
            pageWarnings.push('Original PDF font text appeared encoded; used page OCR instead.');
          }
          if (!ocrResult.text) {
            failedOcrPages.push(pageNum);
          }

          pages.push({
            pageNumber: pageNum,
            sequenceOrder: pageNum,
            textContent: ocrResult.text || rawPageText,
            extractionMethod: ocrResult.text ? 'ocr' : 'hybrid',
            confidence: ocrResult.text ? ocrResult.confidence : 0.15,
            hasImageRef: true,
            imageBuffer: renderedPng,
            imageMimeType: 'image/png',
            warnings: pageWarnings,
          });
        } else {
          failedOcrPages.push(pageNum);
          pages.push({
            pageNumber: pageNum,
            sequenceOrder: pageNum,
            textContent: rawPageText,
            extractionMethod: 'pdf_text',
            confidence: rawPageText ? 0.45 : 0.05,
            hasImageRef: Boolean(renderedPng),
            imageBuffer: renderedPng ?? undefined,
            imageMimeType: renderedPng ? 'image/png' : undefined,
            warnings: [
              `Page ${pageNum} has sparse or scanned text and could not be OCR-processed.`,
            ],
          });
        }
      }

      page.cleanup?.();
      options.onProgress?.(pageNum, totalPages);
    }

    const totalExtractable = pages.reduce((sum, p) => sum + p.textContent.trim().length, 0);
    if (totalExtractable === 0) {
      throw new Error(
        'No extractable text or OCR text could be recovered from this PDF.'
      );
    }

    if (failedOcrPages.length > 0) {
      globalWarnings.push(
        `Limited or unreadable text on page(s): ${failedOcrPages.slice(0, 12).join(', ')}${failedOcrPages.length > 12 ? '...' : ''}.`
      );
    }

    const combinedText = pages.map((p) => p.textContent).join('\n');
    const structured = assignChaptersToPages(pages, options.fallbackChapterLabel);

    return {
      pageCount: totalPages,
      chapters: structured.chapters,
      pages: structured.pages,
      warnings: globalWarnings,
      languageDetected: detectLanguageScript(combinedText),
    };
  } finally {
    await pdfDoc.destroy?.();
  }
}

