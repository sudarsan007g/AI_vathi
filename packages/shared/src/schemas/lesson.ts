import { z } from 'zod';
import { CitationReferenceSchema } from './document';
import { VisualBlockSchema } from './visual';

// --- Reusable sub-schemas ---

export const EquationSchema = z.object({
  latex: z.string(),
  description: z.string(),
});

export const KeyTermSchema = z.object({
  term: z.string(),
  definition: z.string(),
});

// --- Content blocks (discriminated union) ---

export const TextBlockSchema = z.object({
  type: z.literal('text'),
  content: z.string(),
});

export const EquationBlockSchema = z.object({
  type: z.literal('equation'),
  equations: z.array(EquationSchema).min(1),
});

export const HighlightBlockSchema = z.object({
  type: z.literal('highlight'),
  content: z.string(),
  variant: z.enum(['tip', 'warning', 'remember', 'fun_fact']),
});

export const ContentBlockSchema = z.discriminatedUnion('type', [
  TextBlockSchema,
  EquationBlockSchema,
  VisualBlockSchema,
  HighlightBlockSchema,
]);

export type ContentBlock = z.infer<typeof ContentBlockSchema>;

// --- Lesson steps ---

export const LessonStepSchema = z.object({
  order: z.number().int().positive(),
  title: z.string().max(120),
  blocks: z.array(ContentBlockSchema).min(1),
  keyTerms: z.array(KeyTermSchema).optional(),
});

export type LessonStep = z.infer<typeof LessonStepSchema>;

// --- Examples ---

export const ExampleSchema = z.object({
  title: z.string().max(120),
  blocks: z.array(ContentBlockSchema).min(1),
});

export type Example = z.infer<typeof ExampleSchema>;

// --- Analogies ---

export const AnalogySchema = z.object({
  analogy: z.string(),
  explanation: z.string(),
  visual: VisualBlockSchema.optional(),
});

export type Analogy = z.infer<typeof AnalogySchema>;

// --- Subject-specific sections ---

export const SubjectSectionSchema = z.object({
  sectionType: z.string(),
  title: z.string(),
  blocks: z.array(ContentBlockSchema).min(1),
});

export type SubjectSection = z.infer<typeof SubjectSectionSchema>;

// --- Full Structured Lesson ---

export const LessonSchema = z.object({
  // Metadata
  id: z.string().uuid(),
  detectedSubject: z.string(),
  detectedTopic: z.string(),
  detectedConcept: z.string(),
  contentType: z.string(),
  classLevel: z.number().int().min(6).max(12),
  board: z.string(),
  language: z.enum(['en', 'ta']),
  teachingStrategy: z.string(),

  // Core lesson content
  bigIdea: z.object({
    title: z.string().max(200),
    summary: z.string().max(400),
    emoji: z.string().optional(),
  }),

  steps: z.array(LessonStepSchema).min(2).max(10),

  examples: z.array(ExampleSchema).min(1).max(5),

  analogies: z.array(AnalogySchema).min(1).max(3),

  // Subject-specific sections (optional, customized per pedagogy)
  subjectSections: z.array(SubjectSectionSchema).optional(),

  // Wrap-up
  realWorldConnection: z.string().max(400).optional(),
  summary: z.string().max(600),

  // Adaptive metadata
  adaptiveMetadata: z.object({
    currentLevel: z.enum([
      'standard',
      'simplified',
      'analogy_focused',
      'visual_focused',
      'worked_example_focused',
      'prerequisite',
    ]),
    simplificationCount: z.number().int().min(0).default(0),
    prerequisiteConcepts: z.array(z.string()).optional(),
  }),

  groundingMode: z.enum(['document_grounded', 'general_knowledge']).optional(),
  citations: z.array(CitationReferenceSchema).optional(),
});

export type Lesson = z.infer<typeof LessonSchema>;
