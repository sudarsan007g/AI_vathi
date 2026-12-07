import { z } from 'zod';
import { VALID_SUBJECT_IDS } from '../constants/subjects';
import { VALID_BOARD_IDS } from '../constants/boards';
import { VALID_LANGUAGES } from '../constants/languages';

export const BenchmarkCaseSchema = z.object({
  id: z.string(),
  title: z.string(),
  subject: z.enum(VALID_SUBJECT_IDS),
  classLevel: z.number().int().min(6).max(12),
  board: z.enum(VALID_BOARD_IDS),
  language: z.enum(VALID_LANGUAGES),
  rawInput: z.string(),
  expectedConcepts: z.array(z.string()),
  expectedVisualTypes: z.array(z.string()),
  minimumSteps: z.number().int().positive().default(3),
  mustIncludeEquations: z.boolean().default(false),
});

export type BenchmarkCase = z.infer<typeof BenchmarkCaseSchema>;
