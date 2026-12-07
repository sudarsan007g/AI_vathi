import React from 'react';
import { View, StyleSheet } from 'react-native';
import {
  VisualBlock,
  ForceArrowDiagramConfigSchema,
  GeometryFigureConfigSchema,
  ChemicalEquationConfigSchema,
  ComparisonTableConfigSchema,
  TimelineConfigSchema,
  BiologicalProcessConfigSchema,
  CoordinateGraphConfigSchema,
} from '@ai-vathi/shared';
import { ForceArrowDiagramContainer } from './containers/ForceArrowDiagramContainer';
import { GeometryFigureContainer } from './containers/GeometryFigureContainer';
import { ChemicalEquationContainer } from './containers/ChemicalEquationContainer';
import { ComparisonTableContainer } from './containers/ComparisonTableContainer';
import { TimelineContainer } from './containers/TimelineContainer';
import { BiologicalProcessContainer } from './containers/BiologicalProcessContainer';
import { CoordinateGraphContainer } from './containers/CoordinateGraphContainer';
import { FallbackVisualContainer } from './containers/FallbackVisualContainer';

interface Props {
  block: VisualBlock;
}

export function VisualDispatcher({ block }: Props) {
  const { visualType, config, caption } = block;

  const renderContent = () => {
    switch (visualType) {
      case 'force_arrow_diagram': {
        const parsed = ForceArrowDiagramConfigSchema.safeParse(config);
        return parsed.success ? (
          <ForceArrowDiagramContainer config={parsed.data} caption={caption} />
        ) : (
          <FallbackVisualContainer visualType={visualType} config={config} caption={caption} />
        );
      }
      case 'geometry_figure': {
        const parsed = GeometryFigureConfigSchema.safeParse(config);
        return parsed.success ? (
          <GeometryFigureContainer config={parsed.data} caption={caption} />
        ) : (
          <FallbackVisualContainer visualType={visualType} config={config} caption={caption} />
        );
      }
      case 'chemical_equation': {
        const parsed = ChemicalEquationConfigSchema.safeParse(config);
        return parsed.success ? (
          <ChemicalEquationContainer config={parsed.data} caption={caption} />
        ) : (
          <FallbackVisualContainer visualType={visualType} config={config} caption={caption} />
        );
      }
      case 'comparison_table': {
        const parsed = ComparisonTableConfigSchema.safeParse(config);
        return parsed.success ? (
          <ComparisonTableContainer config={parsed.data} caption={caption} />
        ) : (
          <FallbackVisualContainer visualType={visualType} config={config} caption={caption} />
        );
      }
      case 'timeline': {
        const parsed = TimelineConfigSchema.safeParse(config);
        return parsed.success ? (
          <TimelineContainer config={parsed.data} caption={caption} />
        ) : (
          <FallbackVisualContainer visualType={visualType} config={config} caption={caption} />
        );
      }
      case 'biological_process': {
        const parsed = BiologicalProcessConfigSchema.safeParse(config);
        return parsed.success ? (
          <BiologicalProcessContainer config={parsed.data} caption={caption} />
        ) : (
          <FallbackVisualContainer visualType={visualType} config={config} caption={caption} />
        );
      }
      case 'coordinate_graph': {
        const parsed = CoordinateGraphConfigSchema.safeParse(config);
        return parsed.success ? (
          <CoordinateGraphContainer config={parsed.data} caption={caption} />
        ) : (
          <FallbackVisualContainer visualType={visualType} config={config} caption={caption} />
        );
      }
      default:
        return <FallbackVisualContainer visualType={visualType} config={config} caption={caption} />;
    }
  };

  return <View style={styles.wrapper}>{renderContent()}</View>;
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
});
