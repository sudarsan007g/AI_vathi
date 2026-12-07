import { AIProvider } from '../../providers/ai-provider.interface';
import { ContentClassification } from '../../schemas/classification';
import { CurriculumContext } from '../../schemas/curriculum';
import { TeachingPlan } from '../../schemas/teaching-plan';

export async function runTeachingPlanStage(
  provider: AIProvider,
  classification: ContentClassification,
  curriculum: CurriculumContext
): Promise<TeachingPlan> {
  return provider.createTeachingPlan(classification, curriculum);
}
