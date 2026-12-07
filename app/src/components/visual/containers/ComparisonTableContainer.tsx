import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ComparisonTableConfig } from '@ai-vathi/shared';
import { Palette, Typography, Radii } from '../../../theme/tokens';
import { useI18n } from '../../../hooks/useI18n';

interface Props {
  config: ComparisonTableConfig;
  caption?: string;
}

export function ComparisonTableContainer({ config, caption }: Props) {
  const { isTamil } = useI18n();
  const headers = config.headers || [];
  const rows = config.rows || [];

  return (
    <View style={styles.container}>
      {caption ? <Text style={[styles.caption, isTamil && styles.textTamil]}>{caption}</Text> : null}

      <View style={styles.canvas}>
        <View style={styles.header}>
          <Text style={styles.tag}>{isTamil ? 'ஒப்பீட்டு அட்டவணை' : 'COMPARISON TABLE'}</Text>
          <Text style={styles.badge}>
            {rows.length} {isTamil ? 'வரிசைகள்' : 'ROWS'}
          </Text>
        </View>

        <View style={styles.rowsList}>
          {rows.map((row, rowIdx) => (
            <View key={rowIdx} style={styles.rowCard}>
              <Text style={[styles.rowLabel, isTamil && styles.textTamil]}>
                {headers[0] ? `${headers[0]}: ` : ''}
                {row.label}
              </Text>
              <View style={styles.valuesList}>
                {row.values.map((val, colIdx) => {
                  const headerLabel = headers[colIdx + 1] || `Column ${colIdx + 1}`;
                  return (
                    <View key={colIdx} style={styles.valueBlock}>
                      <Text style={styles.colHeader}>{headerLabel}</Text>
                      <Text style={[styles.colValue, isTamil && styles.textTamil]}>{val}</Text>
                    </View>
                  );
                })}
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
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
  tag: {
    ...Typography.caption,
    color: Palette.brandPrimary,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  badge: {
    color: Palette.textMuted,
    fontSize: 10,
    fontWeight: '700',
  },
  rowsList: {
    gap: 10,
  },
  rowCard: {
    backgroundColor: Palette.surfaceElevated,
    borderRadius: Radii.sm,
    padding: 12,
    borderLeftWidth: 3,
    borderLeftColor: Palette.brandPrimary,
    gap: 8,
  },
  rowLabel: {
    color: Palette.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  valuesList: {
    gap: 6,
  },
  valueBlock: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.sm,
    padding: 8,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  colHeader: {
    fontSize: 10,
    fontWeight: '700',
    color: Palette.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 2,
  },
  colValue: {
    fontSize: 13,
    color: Palette.textSecondary,
    lineHeight: 19,
  },
});

