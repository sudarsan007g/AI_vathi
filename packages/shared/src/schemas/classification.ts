import { z } from 'zod';
import { VALID_SUBJECT_IDS } from '../constants/subjects';

export const ContentClassificationSchema = z.object({
  detectedSubject: z.enum(VALID_SUBJECT_IDS),
  confidence: z.number().min(0).max(1),
  detectedTopic: z.string().min(1).max(120),
  detectedConcept: z.string().min(1).max(150),
  contentType: z.enum([
    'definition_concept',
    'derivation_formula',
    'word_problem_question',
    'historical_event_story',
    'scientific_experiment_process',
    'grammar_rule_passage',
    'poem_literary_text',
    'general_explanation',
  ]),
  suggestedStrategy: z.string(),
  difficulty: z.enum(['foundational', 'intermediate', 'advanced']).default('foundational'),
  prerequisites: z.array(z.string()).default([]),
  likelyMisconceptions: z.array(z.string()).default([]),
  reasoning: z.string().max(300).optional(),
});

export type ContentClassification = z.infer<typeof ContentClassificationSchema>;

export const ClassificationResultSchema = z.object({
  status: z.enum([
    'classified',
    'ambiguous',
    'unsupported_subject',
    'non_educational',
    'insufficient_content',
  ]),
  confidence: z.number().min(0).max(1),
  classification: ContentClassificationSchema.optional(),
  clarificationPrompt: z
    .object({
      title: z.string(),
      message: z.string(),
      suggestedTopics: z.array(z.string()),
    })
    .optional(),
});

export type ClassificationResult = z.infer<typeof ClassificationResultSchema>;
