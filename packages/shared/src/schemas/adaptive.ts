import { z } from 'zod';
import { ContentBlockSchema } from './lesson';

export const AdaptiveModeEnum = z.enum([
  'standard',
  'simplified',
  'analogy_focused',
  'visual_focused',
  'worked_example_focused',
  'prerequisite',
]);

export type AdaptiveMode = z.infer<typeof AdaptiveModeEnum>;

export const AdaptiveHistoryItemSchema = z.object({
  mode: AdaptiveModeEnum,
  timestamp: z.number(),
  stepOrder: z.number().int().positive(),
  studentDoubt: z.string().optional(),
});

export const AdaptedStepSchema = z.object({
  stepOrder: z.number().int().positive(),
  mode: AdaptiveModeEnum,
  explanation: z.string().min(10),
  supplementaryBlock: ContentBlockSchema.optional(),
});

export type AdaptedStep = z.infer<typeof AdaptedStepSchema>;

export const AdaptiveExplanationSessionSchema = z.object({
  lessonId: z.string().uuid(),
  activeStepOrder: z.number().int().positive(),
  currentMode: AdaptiveModeEnum,
  history: z.array(AdaptiveHistoryItemSchema).default([]),
  preservedContext: z.object({
    detectedSubject: z.string(),
    detectedTopic: z.string(),
    detectedConcept: z.string(),
    classLevel: z.number().int().min(6).max(12),
    board: z.string(),
    language: z.enum(['en', 'ta']),
  }),
  adaptedSteps: z.record(z.string(), AdaptedStepSchema).default({}),
});

export type AdaptiveExplanationSession = z.infer<typeof AdaptiveExplanationSessionSchema>;
