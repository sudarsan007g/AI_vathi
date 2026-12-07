import { AIProvider } from '../../providers/ai-provider.interface';
import { ClassificationResult } from '../../schemas/classification';

export async function runContentClassificationStage(
  provider: AIProvider,
  input: string,
  context: { classLevel: number; board: string; language: 'en' | 'ta' }
): Promise<ClassificationResult> {
  return provider.classifyContent(input, context);
}
