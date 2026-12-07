import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Palette, Typography, Radii } from '../../../theme/tokens';
import { useI18n } from '../../../hooks/useI18n';

interface Props {
  visualType: string;
  config: unknown;
  caption?: string;
}

export function FallbackVisualContainer({ visualType, caption }: Props) {
  const { isTamil } = useI18n();
  const formattedType = visualType.replace(/_/g, ' ').toUpperCase();

  return (
    <View style={styles.container}>
      {caption ? <Text style={[styles.caption, isTamil && styles.textTamil]}>{caption}</Text> : null}

      <View style={styles.canvas}>
        <View style={styles.header}>
          <Text style={styles.typeTitle}>{formattedType}</Text>
          <Text style={styles.badge}>
            {isTamil ? 'காட்சி இல்லை' : 'DIAGRAM UNAVAILABLE'}
          </Text>
        </View>

        <View style={styles.noticeBox}>
          <Text style={[styles.noticeTitle, isTamil && styles.textTamil]}>
            {isTamil
              ? 'இந்தக் கருத்துக்கான ஊடாடும் படம் இந்தக் காட்சியில் கிடைக்கவில்லை'
              : `Interactive ${formattedType.toLowerCase()} diagram is unavailable`}
          </Text>
          <Text style={[styles.noticeSub, isTamil && styles.textTamil]}>
            {isTamil
              ? 'தவறான படத்தைக் காட்டுவதற்குப் பதிலாக, கீழே உள்ள பாட விளக்கங்கள் மற்றும் எடுத்துக்காட்டுகளைப் பின்பற்றவும்.'
              : 'Follow the step-by-step text explanation and worked examples above instead of an unverified visual.'}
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
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
  typeTitle: {
    ...Typography.caption,
    color: Palette.textSecondary,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  badge: {
    color: Palette.warning,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  noticeBox: {
    backgroundColor: Palette.surfaceElevated,
    padding: 14,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  noticeTitle: {
    fontSize: 13,
    color: Palette.textPrimary,
    fontWeight: '600',
    marginBottom: 4,
  },
  noticeSub: {
    fontSize: 12,
    color: Palette.textSecondary,
    lineHeight: 18,
  },
});
