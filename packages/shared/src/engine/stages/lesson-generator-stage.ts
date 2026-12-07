import { AIProvider } from '../../providers/ai-provider.interface';
import { TeachingPlan } from '../../schemas/teaching-plan';
import { Lesson } from '../../schemas/lesson';

export async function runLessonGeneratorStage(
  provider: AIProvider,
  plan: TeachingPlan,
  rawInput: string
): Promise<Lesson> {
  return provider.generateLesson(plan, rawInput);
}
