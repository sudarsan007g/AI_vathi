import { z } from 'zod';
import { ContentBlockSchema } from './lesson';

export const FollowUpRequestSchema = z.object({
  lessonId: z.string().uuid(),
  question: z.string().trim().min(3).max(500),
  contextStepOrder: z.number().int().optional(),
});

export type FollowUpRequest = z.infer<typeof FollowUpRequestSchema>;

export const FollowUpResponseSchema = z.object({
  question: z.string(),
  answer: z.object({
    blocks: z.array(ContentBlockSchema).min(1),
  }),
  suggestedFollowUps: z.array(z.string()).max(3),
});

export type FollowUpResponse = z.infer<typeof FollowUpResponseSchema>;
