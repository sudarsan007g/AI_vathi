import { z } from 'zod';
import { VALID_BOARD_IDS } from '../constants/boards';
import { VALID_CLASS_LEVELS } from '../constants/classes';
import { VALID_SUBJECT_IDS } from '../constants/subjects';
import { VALID_LANGUAGES } from '../constants/languages';

export const CurriculumContextSchema = z.object({
  board: z.enum(VALID_BOARD_IDS),
  classLevel: z.number().int().refine((val) => (VALID_CLASS_LEVELS as readonly number[]).includes(val)),
  subject: z.enum(VALID_SUBJECT_IDS),
  chapter: z.string().optional(),
  term: z.enum(['term_1', 'term_2', 'annual']).optional(),
  language: z.enum(VALID_LANGUAGES),
  syllabusStandard: z.string().optional(), // e.g. "NCERT Class 10" or "TN Samacheer Kalvi Class 10"
});

export type CurriculumContext = z.infer<typeof CurriculumContextSchema>;
