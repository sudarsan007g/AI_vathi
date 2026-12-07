import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CauseEffectConfig } from '@ai-vathi/shared';
import { Palette, Radii, Typography } from '../../../theme/tokens';
import { useI18n } from '../../../hooks/useI18n';

interface Props {
  config: CauseEffectConfig;
  caption?: string;
}

export function CauseEffectContainer({ config, caption }: Props) {
  const { isTamil } = useI18n();

  return (
    <View style={styles.container}>
      {caption ? <Text style={[styles.caption, isTamil && styles.textTamil]}>{caption}</Text> : null}

      <View style={styles.canvas}>
        <Text style={styles.tag}>
          {isTamil ? 'காரணமும் விளைவும்' : 'CAUSE & CONSEQUENCE CHAIN'}
        </Text>

        <View style={styles.rootBox}>
          <Text style={styles.boxMeta}>{isTamil ? 'மூல காரணம்' : 'ROOT CAUSE'}</Text>
          <Text style={[styles.boxBody, isTamil && styles.textTamil]}>{config.rootCause}</Text>
        </View>

        {config.events.map((ev, idx) => (
          <View key={idx} style={styles.eventWrap}>
            <Text style={styles.arrowDown}>↓</Text>
            <View style={styles.eventBox}>
              <Text style={[styles.triggerText, isTamil && styles.textTamil]}>{ev.trigger}</Text>
              <Text style={[styles.consequenceText, isTamil && styles.textTamil]}>
                → {ev.consequence}
              </Text>
              {ev.significance ? (
                <Text style={styles.sigText}>{ev.significance}</Text>
              ) : null}
            </View>
          </View>
        ))}

        <Text style={styles.arrowDown}>↓</Text>
        <View style={styles.outcomeBox}>
          <Text style={styles.outcomeMeta}>{isTamil ? 'முக்கிய விளைவு' : 'OUTCOME'}</Text>
          <Text style={[styles.boxBody, isTamil && styles.textTamil]}>{config.ultimateOutcome}</Text>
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
  tag: {
    ...Typography.caption,
    color: Palette.subjectHistory,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginBottom: 12,
  },
  rootBox: {
    backgroundColor: Palette.warningBg,
    borderWidth: 1,
    borderColor: Palette.warningBorder,
    borderRadius: Radii.sm,
    padding: 10,
    gap: 3,
  },
  boxMeta: {
    fontSize: 9,
    fontWeight: '800',
    color: Palette.warning,
    letterSpacing: 0.7,
  },
  boxBody: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.textPrimary,
  },
  eventWrap: {
    alignItems: 'center',
  },
  arrowDown: {
    alignSelf: 'center',
    fontSize: 14,
    fontWeight: '800',
    color: Palette.subjectHistory,
    marginVertical: 3,
  },
  eventBox: {
    width: '100%',
    backgroundColor: Palette.surfaceElevated,
    borderRadius: Radii.sm,
    padding: 10,
    gap: 4,
  },
  triggerText: {
    fontSize: 13,
    fontWeight: '700',
    color: Palette.textPrimary,
  },
  consequenceText: {
    fontSize: 12,
    color: Palette.textSecondary,
  },
  sigText: {
    fontSize: 11,
    color: Palette.textMuted,
  },
  outcomeBox: {
    backgroundColor: Palette.successBg,
    borderWidth: 1,
    borderColor: Palette.successBorder,
    borderRadius: Radii.sm,
    padding: 10,
    gap: 3,
  },
  outcomeMeta: {
    fontSize: 9,
    fontWeight: '800',
    color: Palette.success,
    letterSpacing: 0.7,
  },
});

