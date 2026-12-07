import { ContentBlock, Lesson } from '../schemas/lesson';
import { Quiz } from '../schemas/quiz';
import { TeachingPlan } from '../schemas/teaching-plan';
import { ClassificationResult, ContentClassification } from '../schemas/classification';
import { CurriculumContext } from '../schemas/curriculum';
import { AdaptiveMode } from '../schemas/adaptive';

export interface AIProvider {
  readonly id: string;
  readonly name: string;

  classifyContent(
    input: string,
    context: { classLevel: number; board: string; language: 'en' | 'ta' }
  ): Promise<ClassificationResult>;

  createTeachingPlan(
    classification: ContentClassification,
    context: CurriculumContext
  ): Promise<TeachingPlan>;

  generateLesson(
    plan: TeachingPlan,
    rawInput: string
  ): Promise<Lesson>;

  generateAdaptiveStep(
    context: {
      lesson: Lesson;
      stepOrder: number;
      targetMode: AdaptiveMode;
      studentDoubt?: string;
    }
  ): Promise<{ explanation: string; supplementaryBlock?: ContentBlock }>;

  generateQuiz(
    lesson: Lesson
  ): Promise<Quiz>;

  answerQuestion(
    lesson: Lesson,
    question: string,
    history: Array<{ question: string; answer: string }>
  ): Promise<{ answer: string; relatedStepOrder?: number }>;
}
