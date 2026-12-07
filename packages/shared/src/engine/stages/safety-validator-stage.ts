import { validateContentSafety, ContentSafetyResult } from '../../validators/content-safety';

export function runSafetyValidatorStage(sanitizedText: string): ContentSafetyResult {
  return validateContentSafety(sanitizedText);
}
