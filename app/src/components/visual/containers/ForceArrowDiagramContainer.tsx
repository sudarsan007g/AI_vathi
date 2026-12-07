import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ForceArrowDiagramConfig } from '@ai-vathi/shared';
import { Palette, Typography, Radii } from '../../../theme/tokens';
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

        <View style={styles.footer}>
          <Text style={styles.footerNote}>
            {isTamil
              ? `${forces.length} விசைகள் அம்புக்குறி திசைகளில் காட்டப்பட்டுள்ளன.`
              : `${forces.length} force vector${forces.length === 1 ? '' : 's'} acting in the indicated directions.`}
          </Text>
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
  objectBadge: {
    ...Typography.caption,
    color: Palette.brandPrimary,
    fontWeight: '700',
    letterSpacing: 0.6,
    flexShrink: 1,
  },
  diagramType: {
    ...Typography.caption,
    color: Palette.textMuted,
    fontSize: 10,
    letterSpacing: 0.8,
  },
  vectorsList: {
    gap: 10,
  },
  vectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Palette.surfaceElevated,
    padding: 10,
    borderRadius: Radii.sm,
    borderLeftWidth: 3,
    borderLeftColor: Palette.brandPrimary,
  },
  arrowBox: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Palette.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  arrowGlyph: {
    color: Palette.brandPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  vectorDetails: {
    flex: 1,
  },
  vectorLabel: {
    ...Typography.body,
    color: Palette.textPrimary,
    fontWeight: '600',
    fontSize: 13,
    lineHeight: 19,
  },
  vectorMagnitude: {
    ...Typography.caption,
    color: Palette.textSecondary,
    marginTop: 2,
  },
  magnitudeHighlight: {
    color: Palette.brandPrimary,
    fontWeight: '700',
  },
  footer: {
    marginTop: 12,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
  },
  footerNote: {
    ...Typography.caption,
    color: Palette.textMuted,
    fontSize: 11,
    textAlign: 'center',
  },
});
