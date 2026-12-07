import { DocumentLanguage } from '@ai-vathi/shared';
import { ExtractedChapterInput, ExtractedPageInput } from '@ai-vathi/shared';

export function detectLanguageScript(text: string): DocumentLanguage {
  const tamilMatches = text.match(/[\u0B80-\u0BFF]/g)?.length ?? 0;
  const latinMatches = text.match(/[a-zA-Z]/g)?.length ?? 0;
  if (tamilMatches === 0) return 'en';
  if (latinMatches === 0 || tamilMatches > latinMatches * 0.45) {
    return latinMatches > 30 ? 'mixed' : 'ta';
  }
  return tamilMatches >= 15 ? 'mixed' : 'en';
}

export function looksLikeGarbledText(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  const replacementCount = (trimmed.match(/\uFFFD/g) ?? []).length;
  const weirdControlCount = (trimmed.match(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g) ?? []).length;
  return (replacementCount + weirdControlCount) / trimmed.length > 0.08;
}

const CHAPTER_REGEX =
  /^(?:chapter|unit|lesson|module|part|பாடம்|அலகு|பகுதி)\s*[-:.]?\s*(\d+|[IVXLCDM]+)?(?:\s*[-:.]\s*(.+))?$/i;

export function extractHeadingOrChapter(line: string): {
  isChapter: boolean;
  title: string;
} | null {
  const cleaned = line.trim().replace(/\s+/g, ' ');
  if (cleaned.length < 3 || cleaned.length > 140) {
    return null;
  }

  const chapterMatch = CHAPTER_REGEX.exec(cleaned);
  if (chapterMatch) {
    return { isChapter: true, title: cleaned };
  }

  // Numbered major section heading e.g. "4.2 Electrolysis of Water" or all-caps short line
  if (/^\d+\.\d+\s+[A-Z\u0B80-\u0BFF]/.test(cleaned) && !cleaned.endsWith('.')) {
    return { isChapter: false, title: cleaned };
  }

  if (
    cleaned.length <= 75 &&
    /^[A-Z0-9\s:,\-–—]+$/.test(cleaned) &&
    /[A-Z]{3,}/.test(cleaned) &&
    !/[.;!?]$/.test(cleaned)
  ) {
    return { isChapter: false, title: cleaned };
  }

  return null;
}

export function assignChaptersToPages(
  pages: ExtractedPageInput[],
  fallbackChapterLabel?: string
): { chapters: ExtractedChapterInput[]; pages: ExtractedPageInput[] } {
  const chapters: ExtractedChapterInput[] = [];
  let currentChapterTitle: string | null = null;
  let currentChapterOrder = 0;

  const updatedPages = pages.map((page) => {
    const lines = page.textContent
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    let detectedChapterForPage: string | null = page.chapterTitle ?? null;
    let detectedSectionForPage: string | null = page.sectionHeading ?? null;

    if (!detectedChapterForPage) {
      for (const line of lines.slice(0, 10)) {
        const heading = extractHeadingOrChapter(line);
        if (!heading) continue;
        if (heading.isChapter) {
          detectedChapterForPage = heading.title;
          break;
        } else if (!detectedSectionForPage) {
          detectedSectionForPage = heading.title;
        }
      }
    }

    if (detectedChapterForPage && detectedChapterForPage !== currentChapterTitle) {
      currentChapterOrder += 1;
      currentChapterTitle = detectedChapterForPage;
      chapters.push({
        chapterOrder: currentChapterOrder,
        title: detectedChapterForPage,
        pageStart: page.pageNumber,
        pageEnd: page.pageNumber,
      });
    } else if (chapters.length > 0) {
      const last = chapters[chapters.length - 1];
      if (page.pageNumber !== null) {
        last.pageEnd = page.pageNumber;
      }
    }

    return {
      ...page,
      chapterTitle: currentChapterTitle ?? page.chapterTitle ?? fallbackChapterLabel ?? null,
      sectionHeading: detectedSectionForPage ?? page.sectionHeading ?? null,
    };
  });

  if (chapters.length === 0 && updatedPages.length > 0) {
    const firstPageNum = updatedPages[0].pageNumber;
    const lastPageNum = updatedPages[updatedPages.length - 1].pageNumber;
    const defaultTitle =
      fallbackChapterLabel?.trim() ||
      updatedPages[0].chapterTitle ||
      updatedPages[0].sectionHeading ||
      'Full Document';
    chapters.push({
      chapterOrder: 1,
      title: defaultTitle,
      pageStart: firstPageNum,
      pageEnd: lastPageNum,
    });
    for (const p of updatedPages) {
      if (!p.chapterTitle) {
        p.chapterTitle = defaultTitle;
      }
    }
  }

  return { chapters, pages: updatedPages };
}

