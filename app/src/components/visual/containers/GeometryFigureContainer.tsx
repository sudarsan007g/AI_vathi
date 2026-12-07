import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Ellipse, Line, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { GeometryFigureConfig } from '@ai-vathi/shared';
import { Palette, Radii, Typography } from '../../../theme/tokens';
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

  const renderSvgFigure = () => {
    switch (config.figureType) {
      case 'circle':
      case 'sphere': {
        const radiusVal = dimensions.radius ?? dimensions.r ?? 'r';
        return (
          <Svg width="100%" height={150} viewBox="0 0 260 150">
            <Circle
              cx={130}
              cy={75}
              r={52}
              fill="rgba(56, 189, 248, 0.12)"
              stroke={Palette.subjectMath}
              strokeWidth={2.5}
            />
            {config.figureType === 'sphere' ? (
              <Ellipse
                cx={130}
                cy={75}
                rx={52}
                ry={18}
                fill="none"
                stroke={Palette.subjectMath}
                strokeWidth={1.5}
                strokeDasharray="4,4"
              />
            ) : null}
            <Line
              x1={130}
              y1={75}
              x2={182}
              y2={75}
              stroke={Palette.warning}
              strokeWidth={2}
            />
            <Circle cx={130} cy={75} r={3.5} fill={Palette.textPrimary} />
            <SvgText x={152} y={67} fill={Palette.textPrimary} fontSize={12} fontWeight="bold">
              r = {radiusVal}
            </SvgText>
          </Svg>
        );
      }

      case 'rectangle':
      case 'quadrilateral': {
        const lenVal = dimensions.length ?? dimensions.base ?? 'l';
        const brdVal = dimensions.breadth ?? dimensions.width ?? dimensions.height ?? 'b';
        return (
          <Svg width="100%" height={145} viewBox="0 0 260 145">
            {config.figureType === 'quadrilateral' ? (
              <Polygon
                points="55,30 215,38 195,112 40,108"
                fill="rgba(56, 189, 248, 0.12)"
                stroke={Palette.subjectMath}
                strokeWidth={2.5}
              />
            ) : (
              <>
                <Rect
                  x={45}
                  y={28}
                  width={170}
                  height={82}
                  rx={3}
                  fill="rgba(56, 189, 248, 0.12)"
                  stroke={Palette.subjectMath}
                  strokeWidth={2.5}
                />
                <Rect x={45} y={98} width={12} height={12} fill="none" stroke={Palette.warning} strokeWidth={1.5} />
              </>
            )}
            <SvgText x={130} y={128} fill={Palette.textPrimary} fontSize={12} fontWeight="bold" textAnchor="middle">
              l = {lenVal}
            </SvgText>
            <SvgText x={225} y={74} fill={Palette.warning} fontSize={12} fontWeight="bold">
              b = {brdVal}
            </SvgText>
          </Svg>
        );
      }

      case 'cylinder': {
        const rVal = dimensions.radius ?? dimensions.r ?? 'r';
        const hVal = dimensions.height ?? dimensions.h ?? 'h';
        return (
          <Svg width="100%" height={155} viewBox="0 0 260 155">
            <Ellipse
              cx={120}
              cy={34}
              rx={52}
              ry={14}
              fill="rgba(56, 189, 248, 0.18)"
              stroke={Palette.subjectMath}
              strokeWidth={2.2}
            />
            <Line x1={68} y1={34} x2={68} y2={116} stroke={Palette.subjectMath} strokeWidth={2.2} />
            <Line x1={172} y1={34} x2={172} y2={116} stroke={Palette.subjectMath} strokeWidth={2.2} />
            <Ellipse
              cx={120}
              cy={116}
              rx={52}
              ry={14}
              fill="rgba(56, 189, 248, 0.08)"
              stroke={Palette.subjectMath}
              strokeWidth={2.2}
            />
            <Line x1={120} y1={34} x2={172} y2={34} stroke={Palette.warning} strokeWidth={1.8} />
            <SvgText x={144} y={29} fill={Palette.textPrimary} fontSize={11} fontWeight="bold">
              r={rVal}
            </SvgText>
            <SvgText x={182} y={78} fill={Palette.warning} fontSize={12} fontWeight="bold">
              h = {hVal}
            </SvgText>
          </Svg>
        );
      }

      case 'triangle':
      default: {
        const baseVal = dimensions.base ?? dimensions.b ?? 'b';
        const hVal = dimensions.height ?? dimensions.h ?? 'h';
        return (
          <Svg width="100%" height={155} viewBox="0 0 260 155">
            <Polygon
              points="40,122 220,122 142,26"
              fill="rgba(56, 189, 248, 0.14)"
              stroke={Palette.subjectMath}
              strokeWidth={2.5}
            />
            {/* Altitude line */}
            <Line
              x1={142}
              y1={26}
              x2={142}
              y2={122}
              stroke={Palette.warning}
              strokeWidth={2}
              strokeDasharray="5,4"
            />
            {/* Right-angle marker */}
            <Rect x={142} y={110} width={12} height={12} fill="none" stroke={Palette.warning} strokeWidth={1.5} />
            <SvgText x={150} y={80} fill={Palette.warning} fontSize={12} fontWeight="bold">
              h = {hVal}
            </SvgText>
            <SvgText x={130} y={142} fill={Palette.textPrimary} fontSize={12} fontWeight="bold" textAnchor="middle">
              base (b) = {baseVal}
            </SvgText>
          </Svg>
        );
      }
    }
  };

  return (
    <View style={styles.container}>
      {caption ? <Text style={[styles.caption, isTamil && styles.textTamil]}>{caption}</Text> : null}

      <View style={styles.canvas}>
        <View style={styles.header}>
          <Text style={styles.figureType}>
            {isTamil ? info.titleTa : info.titleEn} {isTamil ? 'வடிவம்' : 'GEOMETRY'}
          </Text>
          <Text style={styles.coordinateBadge}>
            {isTamil ? 'வடிவியல் மாதிரி' : 'SVG VECTOR MODEL'}
          </Text>
        </View>

        <View style={styles.figureCard}>
          <View style={styles.svgFrame}>{renderSvgFigure()}</View>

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
    color: Palette.subjectMath,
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
  svgFrame: {
    backgroundColor: Palette.surfaceSubtle,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.sm,
    padding: 8,
    alignItems: 'center',
  },
  dimensionsSummary: {
    gap: 8,
  },
  summaryTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: Palette.textMuted,
    letterSpacing: 0.7,
  },
  dimRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Palette.surfaceElevated,
    borderRadius: Radii.sm,
    paddingVertical: 7,
    paddingHorizontal: 10,
  },
  dimKey: {
    fontSize: 12,
    color: Palette.textSecondary,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  dimVal: {
    fontSize: 13,
    color: Palette.textPrimary,
    fontWeight: '700',
  },
  formulaCallout: {
    backgroundColor: Palette.brandLight,
    borderLeftWidth: 3,
    borderLeftColor: Palette.subjectMath,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: Radii.sm,
    marginTop: 2,
  },
  formulaTag: {
    fontSize: 9,
    fontWeight: '800',
    color: Palette.subjectMath,
    letterSpacing: 0.6,
    marginBottom: 2,
  },
  formulaMath: {
    fontSize: 13,
    fontWeight: '700',
    color: Palette.textPrimary,
  },
});
