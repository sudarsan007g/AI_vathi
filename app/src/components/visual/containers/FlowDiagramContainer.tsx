import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { FlowDiagramConfig } from '@ai-vathi/shared';
import { Palette, Radii, Typography } from '../../../theme/tokens';
import { useI18n } from '../../../hooks/useI18n';

interface Props {
  config: FlowDiagramConfig;
  caption?: string;
}

export function FlowDiagramContainer({ config, caption }: Props) {
  const { isTamil } = useI18n();
  const nodes = config.nodes || [];
  const edges = config.edges || [];

  return (
    <View style={styles.container}>
      {caption ? <Text style={[styles.caption, isTamil && styles.textTamil]}>{caption}</Text> : null}

      <View style={styles.canvas}>
        <View style={styles.header}>
          <Text style={styles.tag}>{isTamil ? 'செயல்முறை ஓட்டப்படம்' : 'PROCESS FLOW'}</Text>
        </View>

        <View style={styles.flowList}>
          {nodes.map((node, idx) => {
            const outgoing = edges.find((e) => e.from === node.id);
            return (
              <View key={node.id} style={styles.nodeGroup}>
                <View
                  style={[
                    styles.nodeBox,
                    node.type === 'start' && styles.nodeStart,
                    node.type === 'decision' && styles.nodeDecision,
                    node.type === 'end' && styles.nodeEnd,
                  ]}
                >
                  <Text style={styles.nodeIndex}>{idx + 1}</Text>
                  <Text style={[styles.nodeLabel, isTamil && styles.textTamil]}>{node.label}</Text>
                </View>

                {idx < nodes.length - 1 ? (
                  <View style={styles.edgeConnector}>
                    <Text style={styles.arrowDown}>↓</Text>
                    {outgoing?.label ? (
                      <Text style={styles.edgeLabel}>{outgoing.label}</Text>
                    ) : null}
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 8,
  },
  caption: {
    ...Typography.caption,
    color: Palette.textSecondary,
    marginBottom: 8,
    fontStyle: 'italic',
  },
  textTamil: {
    lineHeight: 22,
  },
  canvas: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    padding: 14,
  },
  header: {
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
  tag: {
    ...Typography.caption,
    color: Palette.subjectPhysics,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  flowList: {
    gap: 4,
  },
  nodeGroup: {
    alignItems: 'center',
  },
  nodeBox: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Palette.surfaceElevated,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    borderRadius: Radii.md,
    padding: 11,
  },
  nodeStart: {
    borderColor: Palette.brandPrimary,
  },
  nodeDecision: {
    borderColor: Palette.warning,
  },
  nodeEnd: {
    borderColor: Palette.success,
  },
  nodeIndex: {
    fontSize: 11,
    fontWeight: '800',
    color: Palette.textMuted,
    minWidth: 16,
  },
  nodeLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: Palette.textPrimary,
  },
  edgeConnector: {
    alignItems: 'center',
    paddingVertical: 3,
    gap: 1,
  },
  arrowDown: {
    fontSize: 14,
    fontWeight: '800',
    color: '#60A5FA',
  },
  edgeLabel: {
    fontSize: 11,
    color: Palette.textMuted,
  },
});

