import { z } from 'zod';
import { SUPPORTED_VISUAL_TYPES } from '../constants/visual-types';

export const NumberLineConfigSchema = z.object({
  min: z.number(),
  max: z.number(),
  step: z.number().positive().optional().default(1),
  points: z.array(
    z.object({
      value: z.number(),
      label: z.string(),
      color: z.string().optional(),
    })
  ),
  intervals: z
    .array(
      z.object({
        start: z.number(),
        end: z.number(),
        label: z.string().optional(),
        color: z.string().optional(),
      })
    )
    .optional(),
});

export const TimelineConfigSchema = z.object({
  events: z
    .array(
      z.object({
        date: z.string(),
        title: z.string(),
        description: z.string().optional(),
        highlight: z.boolean().optional(),
      })
    )
    .min(2)
    .max(12),
  orientation: z.enum(['horizontal', 'vertical']).optional().default('vertical'),
});

export const BarChartConfigSchema = z.object({
  title: z.string().optional(),
  xLabel: z.string().optional(),
  yLabel: z.string().optional(),
  bars: z
    .array(
      z.object({
        label: z.string(),
        value: z.number(),
        color: z.string().optional(),
      })
    )
    .min(2)
    .max(10),
});

export const PieChartConfigSchema = z.object({
  title: z.string().optional(),
  slices: z
    .array(
      z.object({
        label: z.string(),
        value: z.number(),
        color: z.string().optional(),
      })
    )
    .min(2)
    .max(8),
});

export const FlowDiagramConfigSchema = z.object({
  nodes: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      type: z.enum(['start', 'process', 'decision', 'end']).optional(),
    })
  ),
  edges: z.array(
    z.object({
      from: z.string(),
      to: z.string(),
      label: z.string().optional(),
    })
  ),
  direction: z.enum(['top_down', 'left_right']).optional().default('top_down'),
});

export const ComparisonTableConfigSchema = z.object({
  headers: z.array(z.string()).min(2).max(5),
  rows: z
    .array(
      z.object({
        label: z.string(),
        values: z.array(z.string()),
      })
    )
    .min(1)
    .max(10),
  highlightDifferences: z.boolean().optional(),
});

export const ChemicalEquationConfigSchema = z.object({
  reactants: z.array(
    z.object({
      formula: z.string(),
      name: z.string().optional(),
      state: z.enum(['solid', 'liquid', 'gas', 'aqueous']).optional(),
      coefficient: z.number().optional().default(1),
    })
  ),
  products: z.array(
    z.object({
      formula: z.string(),
      name: z.string().optional(),
      state: z.enum(['solid', 'liquid', 'gas', 'aqueous']).optional(),
      coefficient: z.number().optional().default(1),
    })
  ),
  conditions: z.string().optional(),
  isBalanced: z.boolean().optional().default(true),
});

export const ForceArrowDiagramConfigSchema = z.object({
  objectLabel: z.string(),
  forces: z.array(
    z.object({
      direction: z.enum(['up', 'down', 'left', 'right']),
      magnitude: z.string(),
      label: z.string(),
      color: z.string().optional(),
    })
  ),
});

export const SimpleCircuitConfigSchema = z.object({
  components: z.array(
    z.object({
      id: z.string(),
      type: z.enum(['battery', 'bulb', 'switch', 'resistor', 'wire']),
      state: z.enum(['open', 'closed', 'glowing', 'off']).optional(),
      label: z.string().optional(),
    })
  ),
});

export const BiologicalProcessConfigSchema = z.object({
  title: z.string(),
  stages: z.array(
    z.object({
      stageNumber: z.number(),
      name: z.string(),
      description: z.string(),
      keyStructure: z.string().optional(),
    })
  ),
});

export const GeometryFigureConfigSchema = z.object({
  figureType: z.enum(['triangle', 'rectangle', 'circle', 'quadrilateral', 'cylinder', 'sphere']),
  labels: z.record(z.string(), z.string()).optional(),
  dimensions: z.record(z.string(), z.number()).optional(),
  highlightAngle: z.string().optional(),
});

export const CoordinateGraphConfigSchema = z.object({
  xMin: z.number(),
  xMax: z.number(),
  yMin: z.number(),
  yMax: z.number(),
  points: z
    .array(
      z.object({
        x: z.number(),
        y: z.number(),
        label: z.string().optional(),
      })
    )
    .optional(),
  lines: z
    .array(
      z.object({
        slope: z.number().optional(),
        intercept: z.number().optional(),
        equation: z.string().optional(),
        color: z.string().optional(),
      })
    )
    .optional(),
});

export const StorySequenceConfigSchema = z.object({
  steps: z.array(
    z.object({
      arcStage: z.enum(['exposition', 'rising_action', 'climax', 'falling_action', 'resolution']),
      title: z.string(),
      description: z.string(),
    })
  ),
});

export const CauseEffectConfigSchema = z.object({
  rootCause: z.string(),
  events: z.array(
    z.object({
      trigger: z.string(),
      consequence: z.string(),
      significance: z.string().optional(),
    })
  ),
  ultimateOutcome: z.string(),
});

export const VennDiagramConfigSchema = z.object({
  setA: z.object({
    title: z.string(),
    items: z.array(z.string()),
  }),
  setB: z.object({
    title: z.string(),
    items: z.array(z.string()),
  }),
  intersection: z.array(z.string()),
});

export const GenericVisualConfigSchema = z.record(z.string(), z.unknown());

export type NumberLineConfig = z.infer<typeof NumberLineConfigSchema>;
export type TimelineConfig = z.infer<typeof TimelineConfigSchema>;
export type BarChartConfig = z.infer<typeof BarChartConfigSchema>;
export type PieChartConfig = z.infer<typeof PieChartConfigSchema>;
export type FlowDiagramConfig = z.infer<typeof FlowDiagramConfigSchema>;
export type ComparisonTableConfig = z.infer<typeof ComparisonTableConfigSchema>;
export type ChemicalEquationConfig = z.infer<typeof ChemicalEquationConfigSchema>;
export type ForceArrowDiagramConfig = z.infer<typeof ForceArrowDiagramConfigSchema>;
export type SimpleCircuitConfig = z.infer<typeof SimpleCircuitConfigSchema>;
export type BiologicalProcessConfig = z.infer<typeof BiologicalProcessConfigSchema>;
export type GeometryFigureConfig = z.infer<typeof GeometryFigureConfigSchema>;
export type CoordinateGraphConfig = z.infer<typeof CoordinateGraphConfigSchema>;
export type StorySequenceConfig = z.infer<typeof StorySequenceConfigSchema>;
export type CauseEffectConfig = z.infer<typeof CauseEffectConfigSchema>;
export type VennDiagramConfig = z.infer<typeof VennDiagramConfigSchema>;

export const VisualBlockSchema = z.object({
  type: z.literal('visual'),
  visualType: z.enum(SUPPORTED_VISUAL_TYPES),
  caption: z.string().max(200).optional(),
  config: z.union([
    NumberLineConfigSchema,
    TimelineConfigSchema,
    BarChartConfigSchema,
    PieChartConfigSchema,
    FlowDiagramConfigSchema,
    ComparisonTableConfigSchema,
    ChemicalEquationConfigSchema,
    ForceArrowDiagramConfigSchema,
    SimpleCircuitConfigSchema,
    BiologicalProcessConfigSchema,
    GeometryFigureConfigSchema,
    CoordinateGraphConfigSchema,
    StorySequenceConfigSchema,
    CauseEffectConfigSchema,
    VennDiagramConfigSchema,
    GenericVisualConfigSchema,
  ]),
});

export type VisualBlock = z.infer<typeof VisualBlockSchema>;
