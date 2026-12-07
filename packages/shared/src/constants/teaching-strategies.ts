export interface TeachingStrategyInfo {
  id: string;
  name: string;
  primarySubject: string;
  description: string;
  emphasis: string[];
}

export const TEACHING_STRATEGIES: Record<string, TeachingStrategyInfo> = {
  worked_examples: {
    id: 'worked_examples',
    name: 'Worked Examples & Progressive Difficulty',
    primarySubject: 'mathematics',
    description: 'Break complex derivations or problems into bite-sized algorithmic steps with clear reasoning.',
    emphasis: ['Step-by-step calculation', 'Formula breakdown', 'Common pitfalls', 'Practice checks'],
  },
  conceptual_analogy_visual: {
    id: 'conceptual_analogy_visual',
    name: 'Real-world Analogy & Force Diagram',
    primarySubject: 'physics',
    description: 'Ground abstract physical principles in relatable everyday phenomena before formalizing equations.',
    emphasis: ['Real-world intuition', 'Vector/force diagrams', 'Units and dimensions', 'Formula derivation'],
  },
  macroscopic_to_microscopic: {
    id: 'macroscopic_to_microscopic',
    name: 'Macroscopic Observation to Molecular Reality',
    primarySubject: 'chemistry',
    description: 'Start with what students can see and smell in daily life, then zoom into molecular interactions.',
    emphasis: ['Observation in kitchen/nature', 'Balanced chemical equations', 'Particle behavior', 'Safety & relevance'],
  },
  structure_function_systems: {
    id: 'structure_function_systems',
    name: 'Structure, Function & System Interactions',
    primarySubject: 'biology',
    description: 'Explain living structures alongside their evolutionary/biological purpose and larger ecological roles.',
    emphasis: ['Organ/cellular diagram', 'Input-process-output', 'Cycle flows', 'Real-world health connection'],
  },
  narrative_cause_effect: {
    id: 'narrative_cause_effect',
    name: 'Chronological Narrative & Multi-perspective Causality',
    primarySubject: 'history',
    description: 'Turn dry dates and decrees into compelling historical narratives highlighting reasons and human impact.',
    emphasis: ['Timeline sequencing', 'Why it happened (causes)', 'Immediate vs long-term impact', 'Key historical figures'],
  },
  spatial_process_impact: {
    id: 'spatial_process_impact',
    name: 'Spatial Patterns & Human-Environment Interplay',
    primarySubject: 'geography',
    description: 'Connect landforms, climates, and natural resources to human civilization and daily livelihood.',
    emphasis: ['Geographical distribution', 'Natural cycles', 'Human impact', 'Diagrammatic cross-sections'],
  },
  thematic_character_analysis: {
    id: 'thematic_character_analysis',
    name: 'Theme, Emotion & Moral Significance',
    primarySubject: 'literature',
    description: 'Deconstruct poems, stories, and plays to illuminate characters, metaphors, and life lessons.',
    emphasis: ['Story arc & climax', 'Literary devices (rhyme, metaphor)', 'Character motivation', 'Discussion prompts'],
  },
  rule_pattern_contrastive: {
    id: 'rule_pattern_contrastive',
    name: 'Pattern Recognition & Contrastive Grammar',
    primarySubject: 'grammar',
    description: 'Demonstrate grammar rules through contrasting correct vs incorrect pairs and reusable sentence patterns.',
    emphasis: ['Sentence formulas', 'Right vs wrong comparisons', 'Bilingual bridging (English/Tamil)', 'Quick drill'],
  },
};
