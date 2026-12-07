import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { BiologicalProcessConfig } from '@ai-vathi/shared';
import { Palette, Typography, Radii } from '../../../theme/tokens';
import { useI18n } from '../../../hooks/useI18n';

interface Props {
  config: BiologicalProcessConfig;
  caption?: string;
}

export function BiologicalProcessContainer({ config, caption }: Props) {
  const { isTamil } = useI18n();
  const stages = config.stages || [];

  return (
    <View style={styles.container}>
      {caption ? <Text style={[styles.caption, isTamil && styles.textTamil]}>{caption}</Text> : null}

      <View style={styles.canvas}>
        <View style={styles.header}>
          <Text style={styles.tag}>{config.title.toUpperCase()}</Text>
          <Text style={styles.badge}>{isTamil ? 'உயிரியல் செயல்முறை' : 'BIOLOGICAL PROCESS'}</Text>
        </View>

        <View style={styles.stagesList}>
          {stages.map((stg, idx) => (
            <React.Fragment key={idx}>
              <View style={styles.stageCard}>
                <View style={styles.stageTop}>
                  <View style={styles.stepNumBadge}>
                    <Text style={styles.stepNumText}>{stg.stageNumber}</Text>
                  </View>
                  <Text style={[styles.stageName, isTamil && styles.textTamil]}>{stg.name}</Text>
                </View>

                <Text style={[styles.stageDesc, isTamil && styles.textTamil]}>{stg.description}</Text>

                {stg.keyStructure ? (
                  <View style={styles.structureChip}>
                    <Text style={styles.structureText}>
                      {isTamil ? 'முக்கிய அமைப்பு: ' : 'Site / Structure: '}
                      {stg.keyStructure}
                    </Text>
                  </View>
                ) : null}
              </View>
              {idx < stages.length - 1 ? <Text style={styles.flowArrow}>↓</Text> : null}
            </React.Fragment>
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
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
    marginBottom: 14,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
  tag: {
    ...Typography.caption,
    color: Palette.subjectBiology,
    fontWeight: '700',
    letterSpacing: 0.5,
    flexShrink: 1,
  },
  badge: {
    color: Palette.textMuted,
    fontSize: 10,
    fontWeight: '700',
  },
  stagesList: {
    gap: 4,
  },
  stageCard: {
    backgroundColor: Palette.surfaceElevated,
    borderRadius: Radii.sm,
    padding: 12,
    borderLeftWidth: 3,
    borderLeftColor: Palette.subjectBiology,
    gap: 6,
  },
  stageTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepNumBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Palette.subjectBiology,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumText: {
    color: Palette.textInverse,
    fontSize: 11,
    fontWeight: '800',
  },
  stageName: {
    flex: 1,
    color: Palette.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  stageDesc: {
    color: Palette.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
  structureChip: {
    alignSelf: 'flex-start',
    backgroundColor: Palette.surface,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Palette.border,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginTop: 2,
  },
  structureText: {
    color: Palette.subjectBiology,
    fontSize: 11,
    fontWeight: '600',
  },
  flowArrow: {
    textAlign: 'center',
    color: Palette.subjectBiology,
    fontSize: 16,
    fontWeight: '700',
    marginVertical: 2,
  },
});

