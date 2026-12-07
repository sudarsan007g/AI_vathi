import { z } from 'zod';
import { VALID_CLASS_LEVELS } from '../constants/classes';
import { VALID_BOARD_IDS } from '../constants/boards';
import { VALID_LANGUAGES } from '../constants/languages';
import { INPUT_LIMITS } from '../constants/input-limits';

export const StudentInputSchema = z.object({
  text: z
    .string()
    .trim()
    .min(INPUT_LIMITS.MIN_CHARS, {
      message: `Please paste at least a paragraph or question (min ${INPUT_LIMITS.MIN_CHARS} characters).`,
    })
    .max(INPUT_LIMITS.MAX_CHARS, {
      message: `Input too long (max ${INPUT_LIMITS.MAX_CHARS.toLocaleString()} characters). Try pasting one concept at a time.`,
    }),
  classLevel: z.number().int().refine((val) => (VALID_CLASS_LEVELS as readonly number[]).includes(val), {
    message: 'Class level must be between 6 and 12.',
  }),
  board: z.enum(VALID_BOARD_IDS, {
    errorMap: () => ({ message: 'Please select a valid curriculum board.' }),
  }),
  language: z.enum(VALID_LANGUAGES, {
    errorMap: () => ({ message: 'Please select English or Tamil.' }),
  }),
});

export type StudentInput = z.infer<typeof StudentInputSchema>;
