import { ContentClassification } from '../../schemas/classification';
import { TEACHING_STRATEGIES } from '../../constants/teaching-strategies';

export function runStrategySelectorStage(classification: ContentClassification): string {
  // If the classification explicitly suggested a recognized strategy
  if (classification.suggestedStrategy && TEACHING_STRATEGIES[classification.suggestedStrategy]) {
    return classification.suggestedStrategy;
  }

  // Subject default mappings
  switch (classification.detectedSubject) {
    case 'mathematics':
      return 'worked_examples';
    case 'physics':
      return 'conceptual_analogy_visual';
    case 'chemistry':
      return 'macroscopic_to_microscopic';
    case 'biology':
      return 'structure_function_systems';
    case 'history':
      return 'narrative_cause_effect';
    case 'geography':
      return 'spatial_process_impact';
    case 'literature':
      return 'thematic_character_analysis';
    case 'grammar':
      return 'rule_pattern_contrastive';
    default:
      return 'worked_examples';
  }
}
