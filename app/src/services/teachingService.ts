import {
  sanitizeStudentInput,
  validateContentSafety,
  TeachingEngine,
  PipelineExecutionResult,
  PipelineStageName,
  INPUT_LIMITS,
} from '@ai-vathi/shared';
import { UserPreferences } from '../stores/preferences';
import { PendingLessonInput, setPendingDraftText, setPendingInput } from '../stores/session';
import { generateGroundedLesson } from './apiClient';

export type QueueLessonOutcome =
  | { status: 'queued'; pending: PendingLessonInput }
  | { status: 'needs_onboarding'; message: string }
  | { status: 'validation_error'; message: string };

export function validateAndQueueLesson(
  rawText: string,
  preferences: UserPreferences,
  isTamil: boolean
): QueueLessonOutcome {
  const trimmed = rawText.trim();

  if (!trimmed) {
    return {
      status: 'validation_error',
      message: isTamil
        ? 'பாடப்பகுதி, சூத்திரம் அல்லது கேள்வியை முதலில் உள்ளிடவும்.'
        : 'Please paste a textbook paragraph, equation, or question before continuing.',
    };
  }

  if (rawText.length > INPUT_LIMITS.MAX_CHARS) {
    return {
      status: 'validation_error',
      message: isTamil
        ? `உள்ளீடு அதிகபட்ச வரம்பான ${INPUT_LIMITS.MAX_CHARS.toLocaleString()} எழுத்துக்களைத் தாண்டியுள்ளது.`
        : `Input exceeds the ${INPUT_LIMITS.MAX_CHARS.toLocaleString()}-character limit. Please shorten it to one concept at a time.`,
    };
  }

  const sanitized = sanitizeStudentInput(rawText);
  if (!sanitized.isValid) {
    return {
      status: 'validation_error',
      message: isTamil
        ? `குறைந்தது ${INPUT_LIMITS.MIN_CHARS} எழுத்துக்கள் கொண்ட பாடப்பகுதி அல்லது கேள்வியை உள்ளிடவும்.`
        : sanitized.errorMessage || `Please enter at least ${INPUT_LIMITS.MIN_CHARS} characters.`,
    };
  }

  const safety = validateContentSafety(sanitized.sanitizedText);
  if (!safety.isSafe) {
    return {
      status: 'validation_error',
      message: safety.reason || (isTamil ? 'இந்த உள்ளீட்டைச் செயல்படுத்த முடியாது.' : 'This input cannot be processed.'),
    };
  }

  if (!preferences.isConfigured || preferences.classLevel === null || preferences.boardId === null) {
    setPendingDraftText(rawText);
    return {
      status: 'needs_onboarding',
      message: isTamil
        ? 'முதலில் உங்கள் வகுப்பு, கல்வி வாரியம் மற்றும் மொழியைத் தேர்வு செய்யவும்.'
        : 'Please select your Class (6–12), Board, and Language first so AI Vathi can tailor the lesson.',
    };
  }

  const pending: PendingLessonInput = {
    text: sanitized.sanitizedText,
    classLevel: preferences.classLevel,
    board: preferences.boardId,
    language: preferences.language,
  };

  setPendingInput(pending);
  return { status: 'queued', pending };
}

export async function executeTeachingPipeline(
  input: PendingLessonInput,
  onProgress?: (stage: PipelineStageName) => void
): Promise<PipelineExecutionResult> {
  if (input.documentScope && input.documentScope.mode !== 'general') {
    onProgress?.('DOCUMENT_SCOPE');
    onProgress?.('RAG_RETRIEVAL');
    const res = await generateGroundedLesson({
      question: input.text,
      scope: input.documentScope,
      language: input.language,
      classLevel: input.classLevel,
      board: input.board,
    });
    onProgress?.('EVIDENCE_VALIDATION');
    onProgress?.('LESSON_GENERATION');
    onProgress?.('CITATION_VALIDATION');
    onProgress?.('DELIVERY');
    return res.execution;
  }

  const engine = new TeachingEngine();
  return engine.processInput(
    {
      text: input.text,
      classLevel: input.classLevel,
      board: input.board,
      language: input.language,
    },
    { onProgress }
  );
}

