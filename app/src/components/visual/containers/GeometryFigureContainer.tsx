import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { GeometryFigureConfig } from '@ai-vathi/shared';
import { Palette, Typography, Radii } from '../../../theme/tokens';
import { useI18n } from '../../../hooks/useI18n';

interface Props {
  config: GeometryFigureConfig;
  caption?: string;
}

const FIGURE_SUMMARY: Record<
  GeometryFigureConfig['figureType'],
  { titleEn: string; titleTa: string; ruleLabelEn: string; ruleEn: string }
> = {
  triangle: {
    titleEn: 'TRIANGLE',
    titleTa: 'முக்கோணம்',
    ruleLabelEn: 'AREA RELATIONSHIP',
    ruleEn: 'Area = ½ × base × perpendicular height',
  },
  rectangle: {
    titleEn: 'RECTANGLE',
    titleTa: 'செவ்வகம்',
    ruleLabelEn: 'AREA & PERIMETER',
    ruleEn: 'Area = length × breadth · Perimeter = 2(l + b)',
  },
  circle: {
    titleEn: 'CIRCLE',
    titleTa: 'வட்டம்',
    ruleLabelEn: 'CIRCLE FORMULAS',
    ruleEn: 'Circumference = 2πr · Area = πr²',
  },
  quadrilateral: {
    titleEn: 'QUADRILATERAL',
    titleTa: 'நாற்கரம்',
    ruleLabelEn: 'ANGLE SUM PROPERTY',
    ruleEn: 'Sum of interior angles = 360°',
  },
  cylinder: {
    titleEn: 'CYLINDER',
    titleTa: 'உருளை',
    ruleLabelEn: 'VOLUME & SURFACE',
    ruleEn: 'Volume = πr²h · Curved Surface = 2πrh',
  },
  sphere: {
    titleEn: 'SPHERE',
    titleTa: 'கோளம்',
    ruleLabelEn: 'VOLUME & SURFACE',
    ruleEn: 'Surface Area = 4πr² · Volume = (4/3)πr³',
  },
};

export function GeometryFigureContainer({ config, caption }: Props) {
  const { isTamil } = useI18n();
  const dimensions = config.dimensions || {};
  const labels = config.labels || {};
  const info = FIGURE_SUMMARY[config.figureType];

  return (
    <View style={styles.container}>
      {caption ? <Text style={[styles.caption, isTamil && styles.textTamil]}>{caption}</Text> : null}

      <View style={styles.canvas}>
        <View style={styles.header}>
          <Text style={styles.figureType}>
            {isTamil ? info.titleTa : info.titleEn} {isTamil ? 'வடிவம்' : 'GEOMETRY'}
          </Text>
          <Text style={styles.coordinateBadge}>
            {isTamil ? 'வடிவியல் மாதிரி' : 'EUCLIDEAN MODEL'}
          </Text>
        </View>

        <View style={styles.figureCard}>
          {/* Schematic diagram adapted to figureType */}
          <View style={styles.schematicBox}>
            {config.figureType === 'circle' || config.figureType === 'sphere' ? (
              <View style={styles.circleShape}>
                <View style={styles.radiusLine} />
                <Text style={styles.shapeCenterLabel}>
                  r = {dimensions.radius ?? dimensions.r ?? 'r'}
                </Text>
              </View>
            ) : config.figureType === 'rectangle' || config.figureType === 'quadrilateral' ? (
              <View style={styles.rectShape}>
                <Text style={styles.shapeCenterLabel}>
                  {dimensions.length ?? dimensions.base ?? 'l'} ×{' '}
                  {dimensions.breadth ?? dimensions.width ?? dimensions.height ?? 'b'}
                </Text>
              </View>
            ) : (
              <>
                <View style={styles.triangleApex}>
                  <Text style={styles.vertexLabel}>Apex</Text>
                </View>
                <View style={styles.altitudeLine}>
                  <Text style={styles.altitudeText}>
                    h = {dimensions.height ?? dimensions.h ?? 'h'}
                  </Text>
                </View>
                <View style={styles.triangleBase}>
                  <Text style={styles.baseLabel}>
                    Base (b = {dimensions.base ?? dimensions.b ?? 'b'})
                  </Text>
                </View>
              </>
            )}
          </View>

          <View style={styles.dimensionsSummary}>
            <Text style={styles.summaryTitle}>
              {isTamil ? 'அளவுகள் மற்றும் விவரங்கள்' : 'PROPERTIES & LABELS'}
            </Text>

            {Object.entries(dimensions).map(([key, val], idx) => (
              <View key={`dim-${idx}`} style={styles.dimRow}>
                <Text style={styles.dimKey}>{key}</Text>
                <Text style={styles.dimVal}>{String(val)}</Text>
              </View>
            ))}

            {Object.entries(labels).map(([key, value], idx) => (
              <View key={`lbl-${idx}`} style={styles.dimRow}>
                <Text style={styles.dimKey}>{key}</Text>
                <Text style={styles.dimVal}>{String(value)}</Text>
              </View>
            ))}

            {config.highlightAngle ? (
              <View style={styles.dimRow}>
                <Text style={styles.dimKey}>Angle</Text>
                <Text style={styles.dimVal}>{config.highlightAngle}</Text>
              </View>
            ) : null}

            <View style={styles.formulaCallout}>
              <Text style={styles.formulaTag}>{info.ruleLabelEn}</Text>
              <Text style={styles.formulaMath}>{info.ruleEn}</Text>
            </View>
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
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
    marginBottom: 14,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
  figureType: {
    ...Typography.caption,
    color: Palette.brandPrimary,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  coordinateBadge: {
    ...Typography.caption,
    color: Palette.textMuted,
    fontSize: 10,
    letterSpacing: 0.8,
  },
  figureCard: {
    gap: 14,
  },
  schematicBox: {
    width: '100%',
    height: 144,
    backgroundColor: Palette.surfaceElevated,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Palette.border,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  circleShape: {
    width: 104,
    height: 104,
    borderRadius: 52,
    borderWidth: 2,
    borderColor: Palette.brandPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 'auto',
  },
  radiusLine: {
    width: '48%',
    height: 2,
    backgroundColor: Palette.warning,
    alignSelf: 'flex-end',
    marginBottom: 4,
  },
  rectShape: {
    width: '78%',
    height: 92,
    borderWidth: 2,
    borderColor: Palette.brandPrimary,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 'auto',
  },
  shapeCenterLabel: {
    ...Typography.caption,
    color: Palette.textPrimary,
    fontWeight: '700',
  },
  triangleApex: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    backgroundColor: Palette.surface,
    borderRadius: Radii.sm,
  },
  vertexLabel: {
    ...Typography.caption,
    color: Palette.brandPrimary,
    fontWeight: '700',
    fontSize: 11,
  },
  altitudeLine: {
    borderLeftWidth: 1,
    borderLeftColor: Palette.warning,
    borderStyle: 'dashed',
    height: 54,
    justifyContent: 'center',
    paddingLeft: 8,
  },
  altitudeText: {
    ...Typography.caption,
    color: Palette.warning,
    fontSize: 11,
  },
  triangleBase: {
    width: '82%',
    borderTopWidth: 2,
    borderTopColor: Palette.brandPrimary,
    alignItems: 'center',
    paddingTop: 4,
  },
  baseLabel: {
    ...Typography.caption,
    color: Palette.textPrimary,
    fontWeight: '600',
    fontSize: 11,
  },
  dimensionsSummary: {
    width: '100%',
  },
  summaryTitle: {
    ...Typography.caption,
    color: Palette.textMuted,
    fontSize: 10,
    fontWeight: '700',
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  dimRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
  dimKey: {
    ...Typography.caption,
    color: Palette.textSecondary,
    flexShrink: 0,
  },
  dimVal: {
    ...Typography.caption,
    color: Palette.textPrimary,
    fontWeight: '600',
    flexShrink: 1,
    textAlign: 'right',
  },
  formulaCallout: {
    marginTop: 10,
    padding: 10,
    backgroundColor: Palette.surfaceElevated,
    borderRadius: Radii.sm,
    borderLeftWidth: 2,
    borderLeftColor: Palette.brandPrimary,
  },
  formulaTag: {
    ...Typography.caption,
    color: Palette.textMuted,
    fontSize: 9,
    fontWeight: '700',
  },
  formulaMath: {
    ...Typography.body,
    color: Palette.brandPrimary,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700',
    marginTop: 2,
  },
});
