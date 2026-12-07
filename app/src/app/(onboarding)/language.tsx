import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { usePreferences } from '../../stores/preferences';
import { useSession } from '../../stores/session';
import { useI18n } from '../../hooks/useI18n';
import { SUPPORTED_LANGUAGES, ValidLanguage } from '@ai-vathi/shared';
import { Palette, Typography, Radii } from '../../theme/tokens';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { validateAndQueueLesson } from '../../services/teachingService';

export default function SelectLanguageScreen() {
  const router = useRouter();
  const { preferences, completeOnboarding } = usePreferences();
  const { pendingDraftText } = useSession();
  const { isTamil } = useI18n();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSelect = async (lang: ValidLanguage) => {
    if (preferences.classLevel === null || preferences.boardId === null) {
      setErrorMsg(
        isTamil
          ? 'முதலில் வகுப்பு மற்றும் கல்வி வாரியத்தைத் தேர்வு செய்யவும்.'
          : 'Please select your Class and Board before completing setup.'
      );
      router.replace('/(onboarding)/class');
      return;
    }

    const updated = await completeOnboarding(lang);
    if (!updated.isConfigured) {
      setErrorMsg('Please select valid preferences.');
      return;
    }

    if (pendingDraftText.trim()) {
      const result = validateAndQueueLesson(pendingDraftText, updated, lang === 'ta');
      if (result.status === 'queued') {
        router.replace('/(learn)/loading');
        return;
      }
    }

    router.replace('/(learn)/input');
  };

  return (
    <ScreenContainer edges={['bottom', 'left', 'right']} contentContainerStyle={styles.container}>
      <View style={styles.stepIndicator}>
        <Text style={styles.stepTag}>{isTamil ? 'படி 3 / 3' : 'STEP 3 OF 3'}</Text>
        <Text style={styles.stepName}>{isTamil ? 'கற்றல் மொழி' : 'LEARNING LANGUAGE'}</Text>
      </View>

      <View style={styles.header}>
        <Text style={[styles.title, isTamil && styles.textTamil]}>
          {isTamil ? 'எந்த மொழியில் கற்க விரும்புகிறீர்கள்?' : 'Select learning language'}
        </Text>
        <Text style={[styles.subtitle, isTamil && styles.textTamil]}>
          {isTamil
            ? 'பாடங்களை எளிய ஆங்கிலம் அல்லது தெளிவான தமிழில் விளக்கலாம்.'
            : 'Lessons and step-by-step analogies can be explained in clear school English or Tamil (தமிழ்).'}
        </Text>
      </View>

      {errorMsg ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{errorMsg}</Text>
        </View>
      ) : null}

      <View style={styles.langList}>
        {SUPPORTED_LANGUAGES.map((lang) => {
          const isSelected = preferences.language === lang.code;
          return (
            <TouchableOpacity
              key={lang.code}
              activeOpacity={0.8}
              style={[styles.langCard, isSelected && styles.langCardSelected]}
              onPress={() => handleSelect(lang.code as ValidLanguage)}
              accessibilityRole="button"
            >
              <View style={styles.langLeft}>
                <View style={[styles.langBadge, isSelected && styles.langBadgeSelected]}>
                  <Text style={[styles.langBadgeText, isSelected && styles.langBadgeTextSelected]}>
                    {lang.code === 'ta' ? 'த' : 'EN'}
                  </Text>
                </View>
                <View style={styles.langCopy}>
                  <Text style={[styles.langName, isSelected && styles.langNameSelected]}>
                    {lang.name} ({lang.nativeName})
                  </Text>
                  <Text style={[styles.langTagline, isSelected && styles.textTamil]}>
                    {lang.tagline}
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
    lineHeight: 24,
  },
  errorBox: {
    backgroundColor: Palette.errorBg,
    borderColor: Palette.errorBorder,
    borderWidth: 1,
    borderRadius: Radii.sm,
    padding: 12,
    marginBottom: 14,
  },
  errorText: {
    color: '#FCA5A5',
    fontSize: 13,
  },
  langList: {
    gap: 14,
  },
  langCard: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    padding: 18,
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.5,
    borderColor: Palette.border,
  },
  langCardSelected: {
    borderColor: Palette.brandPrimary,
    backgroundColor: Palette.brandLight,
  },
  langLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    flex: 1,
  },
  langBadge: {
    width: 42,
    height: 42,
    borderRadius: Radii.sm,
    backgroundColor: Palette.surfaceSubtle,
    borderWidth: 1,
    borderColor: Palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langBadgeSelected: {
    backgroundColor: Palette.brandPrimary,
    borderColor: Palette.brandPrimary,
  },
  langBadgeText: {
    fontSize: 15,
    fontWeight: '800',
    color: Palette.textSecondary,
  },
  langBadgeTextSelected: {
    color: '#FFFFFF',
  },
  langCopy: {
    flex: 1,
  },
  langName: {
    fontSize: 16,
    fontWeight: '700',
    color: Palette.textPrimary,
    marginBottom: 2,
  },
  langNameSelected: {
    color: Palette.brandPrimary,
  },
  langTagline: {
    fontSize: 13,
    color: Palette.textSecondary,
    lineHeight: 19,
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
