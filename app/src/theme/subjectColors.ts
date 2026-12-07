import { toValidSubjectId, ValidSubjectId } from '@ai-vathi/shared';
import { Palette } from './tokens';

const SUBJECT_COLOR_MAP: Record<ValidSubjectId, string> = {
  mathematics: Palette.subjectMath,
  physics: Palette.subjectPhysics,
  chemistry: Palette.subjectChemistry,
  biology: Palette.subjectBiology,
  history: Palette.subjectHistory,
  geography: Palette.subjectChemistry,
  literature: Palette.subjectLiterature,
  grammar: Palette.subjectMath,
};

export function getSubjectAccentColor(subject: string): string {
  return SUBJECT_COLOR_MAP[toValidSubjectId(subject)] || Palette.brandPrimary;
}
