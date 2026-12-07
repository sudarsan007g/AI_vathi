import { z } from 'zod';
import { LessonSchema } from './lesson';
import { QuizSchema } from './quiz';
import { TeachingPlanSchema } from './teaching-plan';
import { ClassificationResultSchema } from './classification';
import { AskScopeSchema, CitationReferenceSchema } from './document';

export const PipelineStageNameEnum = z.enum([
  'INPUT_SANITIZATION',
  'SAFETY_VALIDATION',
  'CONTENT_CLASSIFICATION',
  'DOCUMENT_SCOPE',
  'RAG_RETRIEVAL',
  'EVIDENCE_VALIDATION',
  'CURRICULUM_CONTEXT',
  'STRATEGY_SELECTION',
  'TEACHING_PLAN',
  'LESSON_GENERATION',
  'EDUCATIONAL_VALIDATION',
  'QUIZ_GENERATION',
  'CITATION_VALIDATION',
  'DELIVERY',
]);

export type PipelineStageName = z.infer<typeof PipelineStageNameEnum>;

export const StageDiagnosticSchema = z.object({
  stage: PipelineStageNameEnum,
  status: z.enum(['passed', 'failed', 'fallback_used']),
  durationMs: z.number().nonnegative(),
  error: z.string().optional(),
  message: z.string().optional(),
});

export type StageDiagnostic = z.infer<typeof StageDiagnosticSchema>;

export const PipelineExecutionResultSchema = z.object({
  success: z.boolean(),
  lesson: LessonSchema,
  quiz: QuizSchema,
  plan: TeachingPlanSchema,
  classificationResult: ClassificationResultSchema.optional(),
  documentScope: AskScopeSchema.optional(),
  citations: z.array(CitationReferenceSchema).optional(),
  diagnostics: z.array(StageDiagnosticSchema),
  fallbackUsed: z.boolean().default(false),
});

export type PipelineExecutionResult = z.infer<typeof PipelineExecutionResultSchema>;
