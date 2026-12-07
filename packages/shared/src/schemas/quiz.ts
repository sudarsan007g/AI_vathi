import { z } from 'zod';
import { CitationReferenceSchema } from './document';

export const QuizQuestionSchema = z.object({
  id: z.string(),
  question: z.string().min(5),
  options: z.array(z.string().min(1)).length(4),
  correctIndex: z.number().int().min(0).max(3),
  explanation: z.string().min(5),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  conceptTested: z.string().optional(),
  distractorDiagnosis: z.record(z.string(), z.string()).optional(),
  relatedStepOrder: z.number().int().optional(),
});

export type QuizQuestion = z.infer<typeof QuizQuestionSchema>;

export const QuizSchema = z.object({
  lessonId: z.string().uuid(),
  questions: z.array(QuizQuestionSchema).min(1).max(5),
  groundingMode: z.enum(['document_grounded', 'general_knowledge']).optional(),
  citations: z.array(CitationReferenceSchema).optional(),
});

export type Quiz = z.infer<typeof QuizSchema>;

export const QuizSubmissionSchema = z.object({
  lessonId: z.string().uuid(),
  answers: z.array(
    z.object({
      questionId: z.string(),
      selectedIndex: z.number().int().min(0).max(3),
    })
  ),
  timeSpentSeconds: z.number().nonnegative().optional(),
});

export type QuizSubmission = z.infer<typeof QuizSubmissionSchema>;

export const QuizResultSchema = z.object({
  lessonId: z.string().uuid(),
  score: z.number().int().min(0),
  totalQuestions: z.number().int().min(1),
  percentage: z.number().min(0).max(100),
  feedback: z.string(),
  questionResults: z.array(
    z.object({
      questionId: z.string(),
      isCorrect: z.boolean(),
      selectedIndex: z.number().int(),
      correctIndex: z.number().int(),
      explanation: z.string(),
      diagnosedMisconception: z.string().optional(),
    })
  ),
});

export type QuizResult = z.infer<typeof QuizResultSchema>;
