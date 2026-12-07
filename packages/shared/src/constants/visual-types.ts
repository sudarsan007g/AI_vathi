export const SUPPORTED_VISUAL_TYPES = [
  'number_line',
  'timeline',
  'bar_chart',
  'pie_chart',
  'flow_diagram',
  'comparison_table',
  'chemical_equation',
  'force_arrow_diagram',
  'simple_circuit',
  'biological_process',
  'geometry_figure',
  'coordinate_graph',
  'story_sequence',
  'cause_effect',
  'venn_diagram',
] as const;

export type VisualType = (typeof SUPPORTED_VISUAL_TYPES)[number];

export interface VisualTypeMetadata {
  id: VisualType;
  title: string;
  description: string;
  applicableSubjects: string[];
}

export const VISUAL_TYPES_METADATA: Record<VisualType, VisualTypeMetadata> = {
  number_line: {
    id: 'number_line',
    title: 'Number Line',
    description: 'Visual representations of fractions, integers, decimals, and inequalities',
    applicableSubjects: ['mathematics'],
  },
  timeline: {
    id: 'timeline',
    title: 'Chronological Timeline',
    description: 'Order of historical events, dynasties, and scientific milestones',
    applicableSubjects: ['history', 'physics', 'literature'],
  },
  bar_chart: {
    id: 'bar_chart',
    title: 'Bar Chart',
    description: 'Comparison of discrete quantities or geographical data',
    applicableSubjects: ['mathematics', 'geography', 'physics'],
  },
  pie_chart: {
    id: 'pie_chart',
    title: 'Pie Chart',
    description: 'Component distributions, budget proportions, atmospheric composition',
    applicableSubjects: ['mathematics', 'geography', 'chemistry'],
  },
  flow_diagram: {
    id: 'flow_diagram',
    title: 'Flow Diagram / Concept Map',
    description: 'Step-by-step algorithms, decision flows, and cycle pathways',
    applicableSubjects: ['biology', 'chemistry', 'physics', 'grammar'],
  },
  comparison_table: {
    id: 'comparison_table',
    title: 'Comparison Table',
    description: 'Structured comparison of two or more entities side-by-side',
    applicableSubjects: ['biology', 'chemistry', 'physics', 'history', 'grammar'],
  },
  chemical_equation: {
    id: 'chemical_equation',
    title: 'Chemical Equation Diagram',
    description: 'Reactants transforming into products with state symbols and coefficients',
    applicableSubjects: ['chemistry'],
  },
  force_arrow_diagram: {
    id: 'force_arrow_diagram',
    title: 'Force / Vector Arrow Diagram',
    description: 'Free-body diagrams showing magnitude and direction of forces',
    applicableSubjects: ['physics'],
  },
  simple_circuit: {
    id: 'simple_circuit',
    title: 'Simple Electric Circuit',
    description: 'Schematic diagrams with batteries, bulbs, switches, and resistors',
    applicableSubjects: ['physics'],
  },
  biological_process: {
    id: 'biological_process',
    title: 'Biological Process Map',
    description: 'Inputs, biological structures, and outputs (e.g. photosynthesis, digestion)',
    applicableSubjects: ['biology'],
  },
  geometry_figure: {
    id: 'geometry_figure',
    title: 'Geometry Figure',
    description: '2D/3D shapes with labeled sides, vertices, angles, and measurements',
    applicableSubjects: ['mathematics'],
  },
  coordinate_graph: {
    id: 'coordinate_graph',
    title: 'Coordinate Graph',
    description: 'Cartesian coordinate plots, functions, and slope visualizations',
    applicableSubjects: ['mathematics', 'physics'],
  },
  story_sequence: {
    id: 'story_sequence',
    title: 'Narrative Story Sequence',
    description: 'Plot arc: exposition, rising action, climax, falling action, resolution',
    applicableSubjects: ['literature'],
  },
  cause_effect: {
    id: 'cause_effect',
    title: 'Cause and Effect Chain',
    description: 'Cascading events and causal relationships',
    applicableSubjects: ['history', 'geography', 'biology'],
  },
  venn_diagram: {
    id: 'venn_diagram',
    title: 'Venn Diagram',
    description: 'Sets, overlapping properties, similarities and differences',
    applicableSubjects: ['mathematics', 'grammar', 'biology'],
  },
};
