import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Rect, Text as SvgText } from 'react-native-svg';
import { CoordinateGraphConfig } from '@ai-vathi/shared';
import { Palette, Radii, Typography } from '../../../theme/tokens';
import { useI18n } from '../../../hooks/useI18n';

interface Props {
  config: CoordinateGraphConfig;
  caption?: string;
}

export function CoordinateGraphContainer({ config, caption }: Props) {
  const { isTamil } = useI18n();
  const points = config.points || [];
  const lines = config.lines || [];

  const width = 280;
  const height = 180;
  const pad = 22;
  const xRange = Math.max(1, config.xMax - config.xMin);
  const yRange = Math.max(1, config.yMax - config.yMin);

  const mapX = (x: number) =>
    Math.min(width - pad, Math.max(pad, pad + ((x - config.xMin) / xRange) * (width - 2 * pad)));
  const mapY = (y: number) =>
    Math.min(height - pad, Math.max(pad, height - pad - ((y - config.yMin) / yRange) * (height - 2 * pad)));

  const xAxisY = mapY(0);
  const yAxisX = mapX(0);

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

        <View style={styles.svgFrame}>
          <Svg width="100%" height={180} viewBox={`0 0 ${width} ${height}`}>
            {/* Grid frame */}
            <Rect
              x={pad}
              y={pad}
              width={width - 2 * pad}
              height={height - 2 * pad}
              fill={Palette.surfaceSubtle}
              stroke={Palette.border}
              strokeWidth={1}
            />
            {[0.25, 0.5, 0.75].map((ratio, idx) => {
              const gx = pad + ratio * (width - 2 * pad);
              const gy = pad + ratio * (height - 2 * pad);
              return (
                <React.Fragment key={idx}>
                  <Line x1={gx} y1={pad} x2={gx} y2={height - pad} stroke={Palette.border} strokeWidth={0.8} />
                  <Line x1={pad} y1={gy} x2={width - pad} y2={gy} stroke={Palette.border} strokeWidth={0.8} />
                </React.Fragment>
              );
            })}

            {/* Axes */}
            {config.yMin <= 0 && config.yMax >= 0 ? (
              <Line
                x1={pad}
                y1={xAxisY}
                x2={width - pad}
                y2={xAxisY}
                stroke={Palette.borderStrong}
                strokeWidth={1.8}
              />
            ) : null}
            {config.xMin <= 0 && config.xMax >= 0 ? (
              <Line
                x1={yAxisX}
                y1={pad}
                x2={yAxisX}
                y2={height - pad}
                stroke={Palette.borderStrong}
                strokeWidth={1.8}
              />
            ) : null}

            {/* Lines (y = slope*x + intercept) */}
            {lines.map((ln, idx) => {
              const slope = ln.slope ?? 1;
              const intercept = ln.intercept ?? 0;
              const x1 = config.xMin;
              const y1 = slope * x1 + intercept;
              const x2 = config.xMax;
              const y2 = slope * x2 + intercept;
              return (
                <Line
                  key={`line-${idx}`}
                  x1={mapX(x1)}
                  y1={mapY(y1)}
                  x2={mapX(x2)}
                  y2={mapY(y2)}
                  stroke={ln.color || Palette.subjectMath}
                  strokeWidth={2.2}
                />
              );
            })}

            {/* Plotted Points */}
            {points.map((pt, idx) => {
              const cx = mapX(pt.x);
              const cy = mapY(pt.y);
              return (
                <React.Fragment key={`pt-${idx}`}>
                  <Circle cx={cx} cy={cy} r={4.5} fill={Palette.warning} stroke="#FFFFFF" strokeWidth={1.2} />
                  <SvgText
                    x={cx + 7}
                    y={Math.max(pad + 10, cy - 5)}
                    fill={Palette.textPrimary}
                    fontSize={10}
                    fontWeight="bold"
                  >
                    {pt.label || `(${pt.x},${pt.y})`}
                  </SvgText>
                </React.Fragment>
              );
            })}
          </Svg>
        </View>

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
    flexDirection: 'row',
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
    fontSize: 11,
    color: Palette.textMuted,
    fontWeight: '600',
  },
  svgFrame: {
    borderRadius: Radii.sm,
    overflow: 'hidden',
    marginBottom: 12,
  },
  summaryList: {
    gap: 6,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: Palette.surfaceElevated,
    borderRadius: Radii.sm,
    paddingVertical: 6,
    paddingHorizontal: 10,
    gap: 8,
  },
  summaryKey: {
    fontSize: 11,
    color: Palette.textMuted,
    fontWeight: '700',
  },
  summaryVal: {
    fontSize: 12,
    color: Palette.textPrimary,
    fontWeight: '600',
    flexShrink: 1,
    textAlign: 'right',
  },
});
