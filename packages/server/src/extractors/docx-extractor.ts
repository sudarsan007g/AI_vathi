import JSZip from 'jszip';
import { XMLParser } from 'fast-xml-parser';
import { DocumentExtractionResult, ExtractedPageInput } from '@ai-vathi/shared';
import { assignChaptersToPages, detectLanguageScript } from './text-utils';

type OrderedXmlNode = Record<string, unknown>;

function collectTextNodes(node: unknown, parts: string[]): void {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node) {
      collectTextNodes(item, parts);
    }
    return;
  }

  const obj = node as OrderedXmlNode;
  if ('#text' in obj && typeof obj['#text'] === 'string') {
    parts.push(obj['#text']);
  }
  if ('w:tab' in obj) {
    parts.push(' ');
  }
  if ('w:br' in obj) {
    parts.push('\n');
  }

  for (const [key, val] of Object.entries(obj)) {
    if (key === ':@' || key === '#text') continue;
    collectTextNodes(val, parts);
  }
}

function getParagraphStyle(pChildren: OrderedXmlNode[]): {
  styleName: string;
  isList: boolean;
} {
  let styleName = '';
  let isList = false;

  for (const child of pChildren) {
    if (!('w:pPr' in child) || !Array.isArray(child['w:pPr'])) continue;
    for (const prop of child['w:pPr'] as OrderedXmlNode[]) {
      if ('w:pStyle' in prop && ':@' in prop) {
        const attrs = prop[':@'] as Record<string, unknown>;
        if (typeof attrs['@_w:val'] === 'string') {
          styleName = attrs['@_w:val'];
        }
      }
      if ('w:numPr' in prop) {
        isList = true;
      }
    }
  }

  return { styleName, isList };
}

function extractTableText(tblChildren: OrderedXmlNode[]): string {
  const rowLines: string[] = [];
  for (const rowNode of tblChildren) {
    if (!('w:tr' in rowNode) || !Array.isArray(rowNode['w:tr'])) continue;
    const cells: string[] = [];
    for (const cellNode of rowNode['w:tr'] as OrderedXmlNode[]) {
      if (!('w:tc' in cellNode) || !Array.isArray(cellNode['w:tc'])) continue;
      const cellParts: string[] = [];
      collectTextNodes(cellNode['w:tc'], cellParts);
      cells.push(cellParts.join('').replace(/\s+/g, ' ').trim());
    }
    if (cells.some(Boolean)) {
      rowLines.push(`| ${cells.join(' | ')} |`);
    }
  }
  return rowLines.join('\n');
}

export async function extractDocxDocument(
  buffer: Uint8Array,
  options?: { fallbackChapterLabel?: string }
): Promise<DocumentExtractionResult> {
  const zip = await JSZip.loadAsync(buffer);
  const docFile = zip.file('word/document.xml');
  if (!docFile) {
    throw new Error('Invalid Word document: missing word/document.xml.');
  }

  const xmlText = await docFile.async('string');
  const parser = new XMLParser({
    preserveOrder: true,
    ignoreAttributes: false,
    trimValues: false,
  });

  const parsed = parser.parse(xmlText) as OrderedXmlNode[];
  const docRoot = parsed.find((n) => 'w:document' in n);
  const docChildren = (docRoot?.['w:document'] as OrderedXmlNode[]) || [];
  const bodyNode = docChildren.find((n) => 'w:body' in n);
  const bodyChildren = (bodyNode?.['w:body'] as OrderedXmlNode[]) || [];

  const blocks: Array<{ kind: 'heading' | 'list' | 'paragraph' | 'table'; text: string }> = [];

  for (const node of bodyChildren) {
    if ('w:p' in node && Array.isArray(node['w:p'])) {
      const pChildren = node['w:p'] as OrderedXmlNode[];
      const parts: string[] = [];
      collectTextNodes(pChildren, parts);
      const text = parts.join('').replace(/[ \t]+/g, ' ').trim();
      if (!text) continue;

      const { styleName, isList } = getParagraphStyle(pChildren);
      const isHeading = /heading|title|subtitle/i.test(styleName);

      if (isHeading) {
        blocks.push({ kind: 'heading', text });
      } else if (isList) {
        blocks.push({ kind: 'list', text: `• ${text}` });
      } else {
        blocks.push({ kind: 'paragraph', text });
      }
    } else if ('w:tbl' in node && Array.isArray(node['w:tbl'])) {
      const tableText = extractTableText(node['w:tbl'] as OrderedXmlNode[]);
      if (tableText) {
        blocks.push({ kind: 'table', text: tableText });
      }
    }
  }

  if (blocks.length === 0) {
    throw new Error('The Word (.docx) document contains no extractable text.');
  }

  // Group into logical sections preserving order. DOCX pagination depends on renderer,
  // so pageNumber stays null (never invent artificial PDF-like page numbers).
  const pages: ExtractedPageInput[] = [];
  let currentLines: string[] = [];
  let currentHeading: string | null = options?.fallbackChapterLabel ?? null;
  let seq = 0;

  const flushSection = () => {
    const content = currentLines.join('\n\n').trim();
    if (!content) return;
    seq += 1;
    pages.push({
      pageNumber: null,
      sequenceOrder: seq,
      chapterTitle: currentHeading,
      sectionHeading: currentHeading,
      textContent: content,
      extractionMethod: 'docx_xml',
      confidence: 0.98,
      hasImageRef: false,
      warnings: [],
    });
    currentLines = [];
  };

  for (const blk of blocks) {
    if (blk.kind === 'heading' && currentLines.length > 0) {
      flushSection();
      currentHeading = blk.text;
    } else if (blk.kind === 'heading' && currentLines.length === 0) {
      currentHeading = blk.text;
    }
    currentLines.push(blk.text);
  }
  flushSection();

  const fullText = pages.map((p) => p.textContent).join('\n');
  const structured = assignChaptersToPages(pages, options?.fallbackChapterLabel);

  return {
    pageCount: null,
    chapters: structured.chapters,
    pages: structured.pages,
    warnings: [
      'Word documents use flow-based sections rather than fixed print page numbers.',
    ],
    languageDetected: detectLanguageScript(fullText),
  };
}

