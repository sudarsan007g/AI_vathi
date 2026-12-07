import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Text as SvgText } from 'react-native-svg';
import { VennDiagramConfig } from '@ai-vathi/shared';
import { Palette, Radii, Typography } from '../../../theme/tokens';
import { useI18n } from '../../../hooks/useI18n';

interface Props {
  config: VennDiagramConfig;
  caption?: string;
}

export function VennDiagramContainer({ config, caption }: Props) {
  const { isTamil } = useI18n();

  return (
    <View style={styles.container}>
      {caption ? <Text style={[styles.caption, isTamil && styles.textTamil]}>{caption}</Text> : null}

      <View style={styles.canvas}>
        <View style={styles.header}>
          <Text style={styles.tag}>{isTamil ? 'வென் வரைபடம்' : 'VENN DIAGRAM'}</Text>
        </View>

        <View style={styles.svgFrame}>
          <Svg width="100%" height={126} viewBox="0 0 280 126">
            <Circle
              cx={108}
              cy={64}
              r={48}
              fill="rgba(56, 189, 248, 0.16)"
              stroke={Palette.subjectMath}
              strokeWidth={2}
            />
            <Circle
              cx={172}
              cy={64}
              r={48}
              fill="rgba(16, 185, 129, 0.16)"
              stroke={Palette.success}
              strokeWidth={2}
            />
            <SvgText x={80} y={66} fill={Palette.textPrimary} fontSize={10} fontWeight="bold" textAnchor="middle">
              {config.setA.title.slice(0, 12)}
            </SvgText>
            <SvgText x={140} y={66} fill={Palette.warning} fontSize={10} fontWeight="bold" textAnchor="middle">
              {isTamil ? 'பொது' : 'Both'}
            </SvgText>
            <SvgText x={200} y={66} fill={Palette.textPrimary} fontSize={10} fontWeight="bold" textAnchor="middle">
              {config.setB.title.slice(0, 12)}
            </SvgText>
          </Svg>
        </View>

        <View style={styles.setsGrid}>
          <View style={styles.setBox}>
            <Text style={styles.setTitle}>{config.setA.title}</Text>
            {config.setA.items.map((item, idx) => (
              <Text key={idx} style={styles.setItem}>
                • {item}
              </Text>
            ))}
          </View>
          <View style={[styles.setBox, styles.sharedBox]}>
            <Text style={styles.sharedTitle}>{isTamil ? 'பொதுவானவை' : 'Common'}</Text>
            {config.intersection.map((item, idx) => (
              <Text key={idx} style={styles.setItem}>
                • {item}
              </Text>
            ))}
          </View>
          <View style={styles.setBox}>
            <Text style={[styles.setTitle, { color: Palette.success }]}>{config.setB.title}</Text>
            {config.setB.items.map((item, idx) => (
              <Text key={idx} style={styles.setItem}>
                • {item}
              </Text>
            ))}
          </View>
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
  svgFrame: {
    backgroundColor: Palette.surfaceSubtle,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Palette.border,
    marginBottom: 10,
  },
  setsGrid: {
    gap: 8,
  },
  setBox: {
    backgroundColor: Palette.surfaceElevated,
    borderRadius: Radii.sm,
    padding: 10,
    gap: 3,
  },
  sharedBox: {
    backgroundColor: Palette.warningBg,
    borderWidth: 1,
    borderColor: Palette.warningBorder,
  },
  setTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.subjectMath,
  },
  sharedTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.warning,
  },
  setItem: {
    fontSize: 12,
    color: Palette.textPrimary,
    lineHeight: 18,
  },
});

