import { Lesson } from '../../schemas/lesson';
import { Quiz } from '../../schemas/quiz';
import { TeachingPlan } from '../../schemas/teaching-plan';
import { ContentClassification } from '../../schemas/classification';
import { AdaptiveMode } from '../../schemas/adaptive';
import { ContentBlock } from '../../schemas/lesson';

export interface BenchmarkFixture {
  id: string;
  subjectKey: string;
  title: string;
  rawInput: string;
  classification: ContentClassification;
  teachingPlan: TeachingPlan;
  lesson: Lesson;
  quiz: Quiz;
  adaptiveSteps?: Record<number, Partial<Record<AdaptiveMode, { explanation: string; supplementaryBlock?: ContentBlock }>>>;
  sampleQA?: Array<{ question: string; answer: string; relatedStepOrder?: number }>;
}
