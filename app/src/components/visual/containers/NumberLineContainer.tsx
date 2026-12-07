import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Rect, Text as SvgText } from 'react-native-svg';
import { NumberLineConfig } from '@ai-vathi/shared';
import { Palette, Radii, Typography } from '../../../theme/tokens';
import { useI18n } from '../../../hooks/useI18n';

interface Props {
  config: NumberLineConfig;
  caption?: string;
}

export function NumberLineContainer({ config, caption }: Props) {
  const { isTamil } = useI18n();
  const min = config.min;
  const max = config.max > min ? config.max : min + 1;
  const range = max - min;
  const pad = 26;
  const width = 280;
  const axisY = 58;

  const mapX = (val: number) => {
    const clamped = Math.min(max, Math.max(min, val));
    return pad + ((clamped - min) / range) * (width - 2 * pad);
  };

  const step = config.step && config.step > 0 ? config.step : Math.max(1, Math.round(range / 5));
  const ticks: number[] = [];
  for (let v = min; v <= max && ticks.length < 15; v += step) {
    ticks.push(Number(v.toFixed(2)));
  }

  return (
    <View style={styles.container}>
      {caption ? <Text style={[styles.caption, isTamil && styles.textTamil]}>{caption}</Text> : null}

      <View style={styles.canvas}>
        <View style={styles.header}>
          <Text style={styles.tag}>{isTamil ? 'எண் கோடு' : 'NUMBER LINE'}</Text>
          <Text style={styles.rangeText}>
            [{min}, {max}]
          </Text>
        </View>

        <View style={styles.svgWrap}>
          <Svg width="100%" height={104} viewBox={`0 0 ${width} 104`}>
            <Line
              x1={pad - 8}
              y1={axisY}
              x2={width - pad + 8}
              y2={axisY}
              stroke={Palette.borderStrong}
              strokeWidth={2.2}
            />

            {config.intervals?.map((interval, idx) => {
              const x1 = mapX(interval.start);
              const x2 = mapX(interval.end);
              const left = Math.min(x1, x2);
              const w = Math.max(4, Math.abs(x2 - x1));
              return (
                <React.Fragment key={`int-${idx}`}>
                  <Rect
                    x={left}
                    y={axisY - 5}
                    width={w}
                    height={10}
                    rx={4}
                    fill={interval.color || Palette.brandPrimary}
                    opacity={0.45}
                  />
                  {interval.label ? (
                    <SvgText
                      x={left + w / 2}
                      y={axisY - 12}
                      fill={Palette.textSecondary}
                      fontSize={9}
                      textAnchor="middle"
                    >
                      {interval.label}
                    </SvgText>
                  ) : null}
                </React.Fragment>
              );
            })}

            {ticks.map((tick, idx) => {
              const x = mapX(tick);
              return (
                <React.Fragment key={`tick-${idx}`}>
                  <Line x1={x} y1={axisY - 5} x2={x} y2={axisY + 5} stroke={Palette.textMuted} strokeWidth={1.2} />
                  <SvgText x={x} y={axisY + 19} fill={Palette.textMuted} fontSize={9} textAnchor="middle">
                    {tick}
                  </SvgText>
                </React.Fragment>
              );
            })}

            {config.points.map((pt, idx) => {
              const x = mapX(pt.value);
              const color = pt.color || Palette.warning;
              return (
                <React.Fragment key={`pt-${idx}`}>
                  <Circle cx={x} cy={axisY} r={5} fill={color} stroke="#FFFFFF" strokeWidth={1.3} />
                  <SvgText x={x} y={axisY - 14} fill={Palette.textPrimary} fontSize={10} fontWeight="bold" textAnchor="middle">
                    {pt.label}
                  </SvgText>
                </React.Fragment>
              );
            })}
          </Svg>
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
    marginBottom: 10,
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
  svgWrap: {
    backgroundColor: Palette.surfaceSubtle,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Palette.border,
  },
});

