import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BarChartConfig } from '@ai-vathi/shared';
import { Palette, Radii, Typography } from '../../../theme/tokens';
import { useI18n } from '../../../hooks/useI18n';

interface Props {
  config: BarChartConfig;
  caption?: string;
}

export function BarChartContainer({ config, caption }: Props) {
  const { isTamil } = useI18n();
  const bars = config.bars || [];
  const maxVal = Math.max(1, ...bars.map((b) => Math.abs(b.value)));

  return (
    <View style={styles.container}>
      {caption ? <Text style={[styles.caption, isTamil && styles.textTamil]}>{caption}</Text> : null}

      <View style={styles.canvas}>
        <View style={styles.header}>
          <Text style={styles.tag}>{config.title || (isTamil ? 'பட்டை விளக்கப்படம்' : 'BAR CHART')}</Text>
          {config.yLabel ? <Text style={styles.axisMeta}>{config.yLabel}</Text> : null}
        </View>

        <View style={styles.barsCol}>
          {bars.map((bar, idx) => {
            const pct = Math.max(6, Math.round((Math.abs(bar.value) / maxVal) * 100));
            return (
              <View key={idx} style={styles.barRow}>
                <View style={styles.labelRow}>
                  <Text style={[styles.barLabel, isTamil && styles.textTamil]}>{bar.label}</Text>
                  <Text style={styles.barValue}>{bar.value}</Text>
                </View>
                <View style={styles.track}>
                  <View
                    style={[
                      styles.fill,
                      {
                        width: `${pct}%`,
                        backgroundColor: bar.color || Palette.brandPrimary,
                      },
                    ]}
                  />
                </View>
              </View>
            );
          })}
        </View>

        {config.xLabel ? <Text style={styles.xAxisCaption}>{config.xLabel}</Text> : null}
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
    textTransform: 'uppercase',
  },
  axisMeta: {
    fontSize: 11,
    color: Palette.textMuted,
  },
  barsCol: {
    gap: 10,
  },
  barRow: {
    gap: 5,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  barLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.textPrimary,
  },
  barValue: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.textSecondary,
  },
  track: {
    height: 10,
    backgroundColor: Palette.surfaceElevated,
    borderRadius: Radii.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: Radii.full,
  },
  xAxisCaption: {
    fontSize: 11,
    color: Palette.textMuted,
    marginTop: 10,
    textAlign: 'center',
  },
});

