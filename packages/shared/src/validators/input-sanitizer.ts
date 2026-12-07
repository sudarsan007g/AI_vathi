import { INPUT_LIMITS } from '../constants/input-limits';

export interface SanitizedInputResult {
  isValid: boolean;
  sanitizedText: string;
  charCount: number;
  wordCount: number;
  errorMessage?: string;
}

/**
 * Strips dangerous HTML tags, excessive formatting, and cleans whitespace
 * for student textbook inputs.
 */
export function sanitizeStudentInput(rawText: string): SanitizedInputResult {
  if (!rawText || typeof rawText !== 'string') {
    return {
      isValid: false,
      sanitizedText: '',
      charCount: 0,
      wordCount: 0,
      errorMessage: 'Input cannot be empty.',
    };
  }

  // Remove HTML script/style tags and potentially malicious payloads
  let cleaned = rawText
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    // Normalize newlines and collapse excessive spaces
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  const charCount = cleaned.length;
  const wordCount = cleaned.split(/\s+/).filter(Boolean).length;

  if (charCount < INPUT_LIMITS.MIN_CHARS) {
    return {
      isValid: false,
      sanitizedText: cleaned,
      charCount,
      wordCount,
      errorMessage: `Please enter at least ${INPUT_LIMITS.MIN_CHARS} characters (a question, formula, or textbook paragraph).`,
    };
  }

  if (charCount > INPUT_LIMITS.MAX_CHARS) {
    return {
      isValid: false,
      sanitizedText: cleaned.slice(0, INPUT_LIMITS.MAX_CHARS),
      charCount,
      wordCount,
      errorMessage: `Content is too long. Please paste one concept or problem at a time (max ${INPUT_LIMITS.MAX_CHARS.toLocaleString()} characters).`,
    };
  }

  return {
    isValid: true,
    sanitizedText: cleaned,
    charCount,
    wordCount,
  };
}

/**
 * Computes a simple deterministic hash for caching lessons
 */
export function computeInputHash(text: string, classLevel: number, board: string, language: string): string {
  const normalized = `${text.trim().toLowerCase()}|${classLevel}|${board}|${language}`;
  let hash = 0;
  for (let i = 0; i < normalized.length; i++) {
    const char = normalized.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0; // Convert to 32bit integer
  }
  return `hash_${Math.abs(hash).toString(36)}`;
}
