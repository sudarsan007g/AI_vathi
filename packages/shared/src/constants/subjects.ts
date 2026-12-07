export interface SubjectInfo {
  id: string;
  name: string;
  category: 'STEM' | 'Social Science' | 'Language & Literature';
  icon: string;
  color: string;
  defaultStrategy: string;
}

export const SUPPORTED_SUBJECTS: SubjectInfo[] = [
  {
    id: 'mathematics',
    name: 'Mathematics',
    category: 'STEM',
    icon: 'calculator',
    color: '#2563EB',
    defaultStrategy: 'worked_examples',
  },
  {
    id: 'physics',
    name: 'Physics',
    category: 'STEM',
    icon: 'flash',
    color: '#7C3AED',
    defaultStrategy: 'conceptual_analogy_visual',
  },
  {
    id: 'chemistry',
    name: 'Chemistry',
    category: 'STEM',
    icon: 'flask',
    color: '#059669',
    defaultStrategy: 'macroscopic_to_microscopic',
  },
  {
    id: 'biology',
    name: 'Biology',
    category: 'STEM',
    icon: 'leaf',
    color: '#10B981',
    defaultStrategy: 'structure_function_systems',
  },
  {
    id: 'history',
    name: 'History',
    category: 'Social Science',
    icon: 'time',
    color: '#D97706',
    defaultStrategy: 'narrative_cause_effect',
  },
  {
    id: 'geography',
    name: 'Geography',
    category: 'Social Science',
    icon: 'globe',
    color: '#0284C7',
    defaultStrategy: 'spatial_process_impact',
  },
  {
    id: 'literature',
    name: 'Literature',
    category: 'Language & Literature',
    icon: 'book',
    color: '#E11D48',
    defaultStrategy: 'thematic_character_analysis',
  },
  {
    id: 'grammar',
    name: 'Grammar',
    category: 'Language & Literature',
    icon: 'text',
    color: '#9333EA',
    defaultStrategy: 'rule_pattern_contrastive',
  },
];

export const VALID_SUBJECT_IDS = [
  'mathematics',
  'physics',
  'chemistry',
  'biology',
  'history',
  'geography',
  'literature',
  'grammar',
] as const;

export type ValidSubjectId = (typeof VALID_SUBJECT_IDS)[number];
