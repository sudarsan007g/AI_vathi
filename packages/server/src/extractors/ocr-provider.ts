import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { OcrProvider, OcrResult } from '@ai-vathi/shared';
import { createWorker, Worker } from 'tesseract.js';
import { GoogleGenAI } from '@google/genai';
import { detectLanguageScript } from './text-utils';

async function prepareOfflineTessdataDir(): Promise<string | undefined> {
  try {
    const tessDir = path.join(os.tmpdir(), 'ai-vathi-tessdata');
    await fs.mkdir(tessDir, { recursive: true });

    const targets: Array<[string, string]> = [
      [require.resolve('@tesseract.js-data/eng/4.0.0/eng.traineddata.gz'), 'eng.traineddata.gz'],
      [require.resolve('@tesseract.js-data/tam/4.0.0/tam.traineddata.gz'), 'tam.traineddata.gz'],
    ];

    await Promise.all(
      targets.map(async ([src, filename]) => {
        const dest = path.join(tessDir, filename);
        try {
          await fs.access(dest);
        } catch {
          await fs.copyFile(src, dest);
        }
      })
    );

    return tessDir;
  } catch {
    return undefined;
  }
}

export class TesseractOcrProvider implements OcrProvider {
  public readonly id = 'tesseract-ocr';
  private workerPromise: Promise<Worker> | null = null;
  private workerQueue: Promise<unknown> = Promise.resolve();

  constructor(private readonly languages = 'eng+tam') {}

  private async getWorker(): Promise<Worker> {
    if (!this.workerPromise) {
      this.workerPromise = (async () => {
        const langPath = await prepareOfflineTessdataDir();
        const workerOptions = langPath
          ? {
              langPath,
              cachePath: langPath,
              gzip: true,
            }
          : undefined;
        try {
          return await createWorker(this.languages, undefined, workerOptions);
        } catch {
          // If combined languages fail, gracefully fall back to English OCR
          return createWorker('eng', undefined, workerOptions);
        }
      })();
    }
    return this.workerPromise;
  }

  async recognizeImage(
    buffer: Uint8Array,
    options: { mimeType: string; languageHint?: 'en' | 'ta' | 'mixed'; pageNumber?: number }
  ): Promise<OcrResult> {
    const runTask = async (): Promise<OcrResult> => {
      const worker = await this.getWorker();
      const result = await worker.recognize(Buffer.from(buffer));
      const text = (result.data.text || '').trim();
      const rawConf = typeof result.data.confidence === 'number' ? result.data.confidence : 0;
      const confidence = Math.max(0, Math.min(1, rawConf / 100));
      const warnings: string[] = [];

      if (!text) {
        warnings.push('No readable printed text detected in this image.');
      } else if (confidence < 0.65) {
        warnings.push(
          'Low OCR confidence. Check the original page image carefully for formulas, handwriting, or diagrams.'
        );
      }

      return {
        text,
        confidence,
        languageDetected: text ? detectLanguageScript(text) : options.languageHint || 'en',
        warnings,
        engineId: this.id,
      };
    };

    const next = this.workerQueue.then(runTask, runTask);
    this.workerQueue = next.catch(() => undefined);
    return next;
  }

  async terminate(): Promise<void> {
    if (this.workerPromise) {
      try {
        const w = await this.workerPromise;
        await w.terminate();
      } catch {
        // Ignore shutdown errors
      }
      this.workerPromise = null;
    }
  }
}

export class GeminiMultimodalOcrProvider implements OcrProvider {
  public readonly id = 'gemini-vision-ocr';
  private client: GoogleGenAI;

  constructor(
    apiKey: string,
    private readonly modelName: string,
    private readonly fallbackOcr: OcrProvider
  ) {
    this.client = new GoogleGenAI({ apiKey });
  }

  async recognizeImage(
    buffer: Uint8Array,
    options: { mimeType: string; languageHint?: 'en' | 'ta' | 'mixed'; pageNumber?: number }
  ): Promise<OcrResult> {
    // Run local OCR first to get baseline text and confidence; escalate to Gemini Vision when needed
    const localResult = await this.fallbackOcr.recognizeImage(buffer, options);
    if (localResult.confidence >= 0.85 && localResult.text.length >= 60) {
      return localResult;
    }

    try {
      const base64 = Buffer.from(buffer).toString('base64');
      const prompt =
        'Transcribe the educational textbook content from this image verbatim in English/Tamil. ' +
        'Keep equations clean. If the image contains diagrams or unclear handwriting, briefly note ' +
        '"[Diagram/Figure present]" without inventing unreadable text.';

      const resp = await this.client.models.generateContent({
        model: this.modelName,
        contents: [
          {
            role: 'user',
            parts: [
              { text: prompt },
              { inlineData: { mimeType: options.mimeType, data: base64 } },
            ],
          },
        ],
      });

      const visionText = (resp.text || '').trim();
      if (visionText.length >= localResult.text.length) {
        return {
          text: visionText,
          confidence: 0.85,
          languageDetected: detectLanguageScript(visionText),
          warnings:
            visionText.includes('[Diagram')
              ? ['Image includes diagrams; inspect original image alongside extracted text.']
              : [],
          engineId: this.id,
        };
      }
    } catch {
      // Fall back honestly to local Tesseract output if API quota/network fails
    }

    return localResult;
  }
}

