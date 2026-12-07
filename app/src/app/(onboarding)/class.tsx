import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { usePreferences } from '../../stores/preferences';
import { useI18n } from '../../hooks/useI18n';
import { SUPPORTED_CLASSES, ValidClassLevel } from '@ai-vathi/shared';
import { Palette, Typography, Radii } from '../../theme/tokens';
import { ScreenContainer } from '../../components/common/ScreenContainer';

const CLASS_LABELS_TA: Record<number, { label: string; stage: string }> = {
  6: { label: 'வகுப்பு 6', stage: 'நடுநிலைப் பள்ளி' },
  7: { label: 'வகுப்பு 7', stage: 'நடுநிலைப் பள்ளி' },
  8: { label: 'வகுப்பு 8', stage: 'நடுநிலைப் பள்ளி' },
  9: { label: 'வகுப்பு 9', stage: 'உயர்நிலைப் பள்ளி' },
  10: { label: 'வகுப்பு 10', stage: 'உயர்நிலைப் பள்ளி' },
  11: { label: 'வகுப்பு 11', stage: 'மேல்நிலைப் பள்ளி' },
  12: { label: 'வகுப்பு 12', stage: 'மேல்நிலைப் பள்ளி' },
};

export default function SelectClassScreen() {
  const router = useRouter();
  const { preferences, setOnboardingClassLevel } = usePreferences();
  const { isTamil } = useI18n();

  const handleSelect = async (level: ValidClassLevel) => {
    await setOnboardingClassLevel(level);
    router.push('/(onboarding)/board');
  };

  return (
    <ScreenContainer edges={['bottom', 'left', 'right']} contentContainerStyle={styles.container}>
      <View style={styles.stepIndicator}>
        <Text style={styles.stepTag}>{isTamil ? 'படி 1 / 3' : 'STEP 1 OF 3'}</Text>
        <Text style={styles.stepName}>{isTamil ? 'வகுப்பு நிலை' : 'GRADE LEVEL'}</Text>
      </View>

      <View style={styles.header}>
        <Text style={[styles.title, isTamil && styles.textTamil]}>
          {isTamil ? 'நீங்கள் எந்த வகுப்பில் படிக்கிறீர்கள்?' : 'Select your class'}
        </Text>
        <Text style={[styles.subtitle, isTamil && styles.textTamil]}>
          {isTamil
            ? 'உங்கள் வகுப்புக்கு ஏற்ப எளிய நடையில் பாடங்களை விளக்குவோம்.'
            : 'We adjust vocabulary, mathematical depth, and textbook examples to match your grade.'}
        </Text>
      </View>

      <View style={styles.classList}>
        {SUPPORTED_CLASSES.map((item) => {
          const isSelected = preferences.classLevel === item.level;
          const taInfo = CLASS_LABELS_TA[item.level];
          return (
            <TouchableOpacity
              key={item.level}
              activeOpacity={0.8}
              style={[styles.classRow, isSelected && styles.classRowSelected]}
              onPress={() => handleSelect(item.level as ValidClassLevel)}
              accessibilityRole="button"
            >
              <View style={styles.leftGroup}>
                <View style={[styles.numberBox, isSelected && styles.numberBoxSelected]}>
                  <Text style={[styles.numberText, isSelected && styles.numberTextSelected]}>
                    {item.level}
                  </Text>
                </View>
                <View style={styles.labelCol}>
                  <Text style={[styles.classTitle, isSelected && styles.classTitleSelected]}>
                    {isTamil && taInfo ? taInfo.label : item.label}
                  </Text>
                  <Text style={styles.stageText}>
                    {isTamil && taInfo ? taInfo.stage : item.stage} · {item.ageGroup}
                  </Text>
                </View>
              </View>

              <View style={[styles.radioCircle, isSelected && styles.radioCircleSelected]}>
                {isSelected ? <View style={styles.radioDot} /> : null}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 12,
    paddingBottom: 40,
  },
  stepIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  stepTag: {
    fontSize: 11,
    fontWeight: '800',
    color: Palette.brandPrimary,
    letterSpacing: 0.8,
  },
  stepName: {
    fontSize: 11,
    fontWeight: '700',
    color: Palette.textMuted,
    letterSpacing: 0.8,
  },
  header: {
    marginBottom: 22,
  },
  title: {
    fontSize: Typography.h1.fontSize,
    lineHeight: Typography.h1.lineHeight,
    fontWeight: Typography.h1.fontWeight,
    color: Palette.textPrimary,
    letterSpacing: -0.3,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: Palette.textSecondary,
    lineHeight: 21,
  },
  textTamil: {
    lineHeight: 26,
  },
  classList: {
    gap: 10,
  },
  classRow: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.md,
    paddingVertical: 14,
    paddingHorizontal: 16,
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.5,
    borderColor: Palette.border,
  },
  classRowSelected: {
    borderColor: Palette.brandPrimary,
    backgroundColor: Palette.brandLight,
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    flex: 1,
  },
  labelCol: {
    flex: 1,
  },
  numberBox: {
    width: 38,
    height: 38,
    borderRadius: Radii.sm,
    backgroundColor: Palette.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Palette.border,
  },
  numberBoxSelected: {
    backgroundColor: Palette.brandPrimary,
    borderColor: Palette.brandPrimary,
  },
  numberText: {
    fontSize: 16,
    fontWeight: '700',
    color: Palette.textSecondary,
  },
  numberTextSelected: {
    color: '#FFFFFF',
  },
  classTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Palette.textPrimary,
    marginBottom: 2,
  },
  classTitleSelected: {
    color: Palette.brandPrimary,
  },
  stageText: {
    fontSize: 12,
    color: Palette.textMuted,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: Palette.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  radioCircleSelected: {
    borderColor: Palette.brandPrimary,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Palette.brandPrimary,
  },
});
