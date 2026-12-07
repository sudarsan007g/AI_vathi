import { sanitizeStudentInput, SanitizedInputResult } from '../../validators/input-sanitizer';

export function runInputSanitizationStage(rawInput: string): SanitizedInputResult {
  return sanitizeStudentInput(rawInput);
}
