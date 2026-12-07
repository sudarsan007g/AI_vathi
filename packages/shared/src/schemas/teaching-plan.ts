import { z } from 'zod';
import { SUPPORTED_VISUAL_TYPES } from '../constants/visual-types';

export const TeachingPlanSchema = z.object({
  id: z.string().uuid(),
  subject: z.string(),
  strategyId: z.string(),
  targetClass: z.number().int().min(6).max(12),
  language: z.enum(['en', 'ta']),
  coreConcept: z.string(),
  pedagogicalApproach: z.string(),
  prerequisiteCheck: z.string().optional(),
  stepOutlines: z.array(
    z.object({
      order: z.number().int().positive(),
      goal: z.string(),
      explanationDepth: z.enum(['intuitive', 'formal', 'applied']).optional(),
      visualTypeSuggested: z.enum(SUPPORTED_VISUAL_TYPES).optional(),
    })
  ).min(2),
  recommendedVisual: z.object({
    type: z.enum(SUPPORTED_VISUAL_TYPES),
    purpose: z.string(),
  }),
  primaryAnalogy: z.object({
    familiarAnchor: z.string(),
    mapping: z.string(),
  }).optional(),
  potentialStudentMisconceptions: z.array(
    z.object({
      misconception: z.string(),
      correctionStrategy: z.string(),
    })
  ).default([]),
});

export type TeachingPlan = z.infer<typeof TeachingPlanSchema>;
