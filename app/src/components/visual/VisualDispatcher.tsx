import React from 'react';
import { StyleSheet, View } from 'react-native';
import {
  BarChartConfigSchema,
  BiologicalProcessConfigSchema,
  CauseEffectConfigSchema,
  ChemicalEquationConfigSchema,
  ComparisonTableConfigSchema,
  CoordinateGraphConfigSchema,
  FlowDiagramConfigSchema,
  ForceArrowDiagramConfigSchema,
  GeometryFigureConfigSchema,
  NumberLineConfigSchema,
  TimelineConfigSchema,
  VennDiagramConfigSchema,
  VisualBlock,
} from '@ai-vathi/shared';
import { z } from 'zod';
import { ForceArrowDiagramContainer } from './containers/ForceArrowDiagramContainer';
import { GeometryFigureContainer } from './containers/GeometryFigureContainer';
import { ChemicalEquationContainer } from './containers/ChemicalEquationContainer';
import { ComparisonTableContainer } from './containers/ComparisonTableContainer';
import { TimelineContainer } from './containers/TimelineContainer';
import { BiologicalProcessContainer } from './containers/BiologicalProcessContainer';
import { CoordinateGraphContainer } from './containers/CoordinateGraphContainer';
import { NumberLineContainer } from './containers/NumberLineContainer';
import { BarChartContainer } from './containers/BarChartContainer';
import { FlowDiagramContainer } from './containers/FlowDiagramContainer';
import { CauseEffectContainer } from './containers/CauseEffectContainer';
import { VennDiagramContainer } from './containers/VennDiagramContainer';
import { FallbackVisualContainer } from './containers/FallbackVisualContainer';

/**
 * Contract for registering visual diagram renderers (static SVG, interactive diagrams,
 * or future validated visual modules). Every entry validates config with Zod before rendering.
 */
export interface VisualRendererEntry<T = unknown> {
  schema: z.ZodType<T>;
  render: (config: T, caption?: string) => React.ReactNode;
}

const VISUAL_RENDERERS: Partial<Record<VisualBlock['visualType'], VisualRendererEntry>> = {
  force_arrow_diagram: {
    schema: ForceArrowDiagramConfigSchema,
    render: (config, caption) => (
      <ForceArrowDiagramContainer
        config={config as z.infer<typeof ForceArrowDiagramConfigSchema>}
        caption={caption}
      />
    ),
  },
  geometry_figure: {
    schema: GeometryFigureConfigSchema,
    render: (config, caption) => (
      <GeometryFigureContainer
        config={config as z.infer<typeof GeometryFigureConfigSchema>}
        caption={caption}
      />
    ),
  },
  chemical_equation: {
    schema: ChemicalEquationConfigSchema,
    render: (config, caption) => (
      <ChemicalEquationContainer
        config={config as z.infer<typeof ChemicalEquationConfigSchema>}
        caption={caption}
      />
    ),
  },
  comparison_table: {
    schema: ComparisonTableConfigSchema,
    render: (config, caption) => (
      <ComparisonTableContainer
        config={config as z.infer<typeof ComparisonTableConfigSchema>}
        caption={caption}
      />
    ),
  },
  timeline: {
    schema: TimelineConfigSchema,
    render: (config, caption) => (
      <TimelineContainer
        config={config as z.infer<typeof TimelineConfigSchema>}
        caption={caption}
      />
    ),
  },
  biological_process: {
    schema: BiologicalProcessConfigSchema,
    render: (config, caption) => (
      <BiologicalProcessContainer
        config={config as z.infer<typeof BiologicalProcessConfigSchema>}
        caption={caption}
      />
    ),
  },
  coordinate_graph: {
    schema: CoordinateGraphConfigSchema,
    render: (config, caption) => (
      <CoordinateGraphContainer
        config={config as z.infer<typeof CoordinateGraphConfigSchema>}
        caption={caption}
      />
    ),
  },
  number_line: {
    schema: NumberLineConfigSchema,
    render: (config, caption) => (
      <NumberLineContainer
        config={config as z.infer<typeof NumberLineConfigSchema>}
        caption={caption}
      />
    ),
  },
  bar_chart: {
    schema: BarChartConfigSchema,
    render: (config, caption) => (
      <BarChartContainer
        config={config as z.infer<typeof BarChartConfigSchema>}
        caption={caption}
      />
    ),
  },
  flow_diagram: {
    schema: FlowDiagramConfigSchema,
    render: (config, caption) => (
      <FlowDiagramContainer
        config={config as z.infer<typeof FlowDiagramConfigSchema>}
        caption={caption}
      />
    ),
  },
  cause_effect: {
    schema: CauseEffectConfigSchema,
    render: (config, caption) => (
      <CauseEffectContainer
        config={config as z.infer<typeof CauseEffectConfigSchema>}
        caption={caption}
      />
    ),
  },
  venn_diagram: {
    schema: VennDiagramConfigSchema,
    render: (config, caption) => (
      <VennDiagramContainer
        config={config as z.infer<typeof VennDiagramConfigSchema>}
        caption={caption}
      />
    ),
  },
};

interface Props {
  block: VisualBlock;
}

export function VisualDispatcher({ block }: Props) {
  const { visualType, config, caption } = block;
  const entry = VISUAL_RENDERERS[visualType];

  if (!entry) {
    return (
      <View style={styles.wrapper}>
        <FallbackVisualContainer visualType={visualType} config={config} caption={caption} />
      </View>
    );
  }

  const parsed = entry.schema.safeParse(config);
  return (
    <View style={styles.wrapper}>
      {parsed.success ? (
        entry.render(parsed.data, caption)
      ) : (
        <FallbackVisualContainer visualType={visualType} config={config} caption={caption} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
});
