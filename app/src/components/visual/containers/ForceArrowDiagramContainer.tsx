import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { ForceArrowDiagramConfig } from '@ai-vathi/shared';
import { Palette, Radii, Typography } from '../../../theme/tokens';
import { useI18n } from '../../../hooks/useI18n';

interface Props {
  config: ForceArrowDiagramConfig;
  caption?: string;
}

export function ForceArrowDiagramContainer({ config, caption }: Props) {
  const { isTamil } = useI18n();
  const forces = config.forces || [];

  const getArrowGlyph = (dir: ForceArrowDiagramConfig['forces'][number]['direction']) => {
    switch (dir) {
      case 'left':
        return '←';
      case 'right':
        return '→';
      case 'up':
        return '↑';
      case 'down':
        return '↓';
    }
  };

  return (
    <View style={styles.container}>
      {caption ? <Text style={[styles.caption, isTamil && styles.textTamil]}>{caption}</Text> : null}

      <View style={styles.canvas}>
        <View style={styles.header}>
          <Text style={styles.objectBadge}>{config.objectLabel.toUpperCase()}</Text>
          <Text style={styles.diagramType}>
            {isTamil ? 'விசை திசை விளக்கம்' : 'FORCE VECTOR DIAGRAM'}
          </Text>
        </View>

        {/* Free-body SVG Vector Canvas */}
        <View style={styles.svgFrame}>
          <Svg width="100%" height={156} viewBox="0 0 280 156">
            <Rect
              x={94}
              y={54}
              width={92}
              height={48}
              rx={6}
              fill={Palette.surfaceElevated}
              stroke={Palette.subjectPhysics}
              strokeWidth={2}
            />
            <SvgText
              x={140}
              y={82}
              fill={Palette.textPrimary}
              fontSize={9.5}
              fontWeight="bold"
              textAnchor="middle"
            >
              {config.objectLabel.slice(0, 15)}
            </SvgText>

            {forces.map((force, idx) => {
              const strokeColor = force.color || Palette.warning;
              if (force.direction === 'left') {
                return (
                  <React.Fragment key={idx}>
                    <Line x1={94} y1={78} x2={34} y2={78} stroke={strokeColor} strokeWidth={2.5} />
                    <Polygon points="34,78 44,72 44,84" fill={strokeColor} />
                    <SvgText x={28} y={66} fill={Palette.textPrimary} fontSize={10} fontWeight="bold">
                      {force.magnitude}
                    </SvgText>
                  </React.Fragment>
                );
              }
              if (force.direction === 'right') {
                return (
                  <React.Fragment key={idx}>
                    <Line x1={186} y1={78} x2={246} y2={78} stroke={strokeColor} strokeWidth={2.5} />
                    <Polygon points="246,78 236,72 236,84" fill={strokeColor} />
                    <SvgText x={212} y={66} fill={Palette.textPrimary} fontSize={10} fontWeight="bold">
                      {force.magnitude}
                    </SvgText>
                  </React.Fragment>
                );
              }
              if (force.direction === 'up') {
                return (
                  <React.Fragment key={idx}>
                    <Line x1={140} y1={54} x2={140} y2={14} stroke={strokeColor} strokeWidth={2.5} />
                    <Polygon points="140,14 134,24 146,24" fill={strokeColor} />
                    <SvgText x={152} y={28} fill={Palette.textPrimary} fontSize={10} fontWeight="bold">
                      {force.magnitude}
                    </SvgText>
                  </React.Fragment>
                );
              }
              return (
                <React.Fragment key={idx}>
                  <Line x1={140} y1={102} x2={140} y2={142} stroke={strokeColor} strokeWidth={2.5} />
                  <Polygon points="140,142 134,132 146,132" fill={strokeColor} />
                  <SvgText x={152} y={136} fill={Palette.textPrimary} fontSize={10} fontWeight="bold">
                    {force.magnitude}
                  </SvgText>
                </React.Fragment>
              );
            })}
          </Svg>
        </View>

        <View style={styles.vectorsList}>
          {forces.map((force, idx) => (
            <View key={idx} style={styles.vectorRow}>
              <View style={styles.arrowBox}>
                <Text style={styles.arrowGlyph}>{getArrowGlyph(force.direction)}</Text>
              </View>
              <View style={styles.vectorDetails}>
                <Text style={[styles.vectorLabel, isTamil && styles.textTamil]}>{force.label}</Text>
                <Text style={styles.vectorMagnitude}>
                  {isTamil ? 'அளவு / திசை: ' : 'Magnitude: '}
                  <Text style={styles.magnitudeHighlight}>{force.magnitude}</Text>
                  {' · '}
                  {force.direction.toUpperCase()}
                </Text>
              </View>
            </View>
          ))}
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
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
  objectBadge: {
    fontSize: 11,
    fontWeight: '800',
    color: Palette.subjectPhysics,
    letterSpacing: 0.7,
  },
  diagramType: {
    ...Typography.caption,
    color: Palette.textMuted,
    fontSize: 10,
    letterSpacing: 0.8,
  },
  svgFrame: {
    backgroundColor: Palette.surfaceSubtle,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Palette.border,
    marginBottom: 12,
  },
  vectorsList: {
    gap: 8,
  },
  vectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Palette.surfaceElevated,
    borderRadius: Radii.sm,
    padding: 10,
  },
  arrowBox: {
    width: 32,
    height: 32,
    borderRadius: Radii.sm,
    backgroundColor: Palette.brandLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowGlyph: {
    fontSize: 16,
    fontWeight: '800',
    color: '#60A5FA',
  },
  vectorDetails: {
    flex: 1,
    gap: 2,
  },
  vectorLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.textPrimary,
  },
  vectorMagnitude: {
    fontSize: 11,
    color: Palette.textSecondary,
  },
  magnitudeHighlight: {
    color: Palette.warning,
    fontWeight: '700',
  },
});
