import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { CoordinateGraphConfig } from '@ai-vathi/shared';
import { Palette, Typography, Radii } from '../../../theme/tokens';
import { useI18n } from '../../../hooks/useI18n';

interface Props {
  config: CoordinateGraphConfig;
  caption?: string;
}

export function CoordinateGraphContainer({ config, caption }: Props) {
  const { isTamil } = useI18n();
  const points = config.points || [];
  const lines = config.lines || [];

  const xRange = Math.max(1, config.xMax - config.xMin);
  const yRange = Math.max(1, config.yMax - config.yMin);

  const toPercentX = (x: number) => Math.min(94, Math.max(6, ((x - config.xMin) / xRange) * 100));
  const toPercentY = (y: number) => Math.min(92, Math.max(8, ((config.yMax - y) / yRange) * 100));

  const xAxisTop = toPercentY(0);
  const yAxisLeft = toPercentX(0);

  return (
    <View style={styles.container}>
      {caption ? <Text style={[styles.caption, isTamil && styles.textTamil]}>{caption}</Text> : null}

      <View style={styles.canvas}>
        <View style={styles.header}>
          <Text style={styles.tag}>{isTamil ? 'ஆயத்தொலைவு வரைபடம்' : 'COORDINATE GRAPH'}</Text>
          <Text style={styles.rangeText}>
            x: [{config.xMin}, {config.xMax}] · y: [{config.yMin}, {config.yMax}]
          </Text>
        </View>

        {/* Plot Area */}
        <View style={styles.plotBox}>
          {/* X-axis & Y-axis when 0 lies inside bounds */}
          {config.yMin <= 0 && config.yMax >= 0 ? (
            <View style={[styles.xAxis, { top: `${xAxisTop}%` }]} />
          ) : null}
          {config.xMin <= 0 && config.xMax >= 0 ? (
            <View style={[styles.yAxis, { left: `${yAxisLeft}%` }]} />
          ) : null}

          {points.map((pt, idx) => {
            const leftPct = toPercentX(pt.x);
            const topPct = toPercentY(pt.y);
            return (
              <View
                key={idx}
                style={[
                  styles.pointMarkerWrap,
                  {
                    left: `${leftPct}%`,
                    top: `${topPct}%`,
                  },
                ]}
              >
                <View style={styles.pointDot} />
                <Text style={styles.pointLabel}>{pt.label || `(${pt.x}, ${pt.y})`}</Text>
              </View>
            );
          })}
        </View>

        {/* Equations & Plotted Coordinates Summary */}
        <View style={styles.summaryList}>
          {lines.map((ln, idx) => (
            <View key={`line-${idx}`} style={styles.summaryRow}>
              <Text style={styles.summaryKey}>{isTamil ? 'சமன்பாடு' : 'Line'}</Text>
              <Text style={styles.summaryVal}>
                {ln.equation || `y = ${ln.slope ?? 1}x + ${ln.intercept ?? 0}`}
              </Text>
            </View>
          ))}
          {points.length > 0 ? (
            <View style={styles.summaryRow}>
              <Text style={styles.summaryKey}>{isTamil ? 'புள்ளிகள்' : 'Plotted Points'}</Text>
              <Text style={styles.summaryVal}>
                {points.map((p) => p.label || `(${p.x}, ${p.y})`).join(' · ')}
              </Text>
            </View>
          ) : null}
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
    lineHeight: 21,
  },
  canvas: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    padding: 14,
  },
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
  tag: {
    ...Typography.caption,
    color: Palette.subjectMath,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  rangeText: {
    color: Palette.textMuted,
    fontSize: 10,
    fontWeight: '600',
  },
  plotBox: {
    width: '100%',
    height: 170,
    backgroundColor: Palette.surfaceElevated,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Palette.border,
    position: 'relative',
    overflow: 'hidden',
    marginBottom: 12,
  },
  xAxis: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1.5,
    backgroundColor: Palette.borderStrong,
  },
  yAxis: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1.5,
    backgroundColor: Palette.borderStrong,
  },
  pointMarkerWrap: {
    position: 'absolute',
    transform: [{ translateX: -6 }, { translateY: -6 }],
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  pointDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Palette.subjectMath,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  pointLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Palette.textPrimary,
    backgroundColor: Palette.surface,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
  },
  summaryList: {
    gap: 6,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
  summaryKey: {
    fontSize: 12,
    color: Palette.textMuted,
  },
  summaryVal: {
    fontSize: 12,
    color: Palette.textPrimary,
    fontWeight: '600',
    flexShrink: 1,
    textAlign: 'right',
  },
});

