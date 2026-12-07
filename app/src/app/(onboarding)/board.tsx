import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { usePreferences } from '../../stores/preferences';
import { useI18n } from '../../hooks/useI18n';
import { SUPPORTED_BOARDS, ValidBoardId } from '@ai-vathi/shared';
import { Palette, Typography, Radii } from '../../theme/tokens';
import { ScreenContainer } from '../../components/common/ScreenContainer';

const BOARD_LABELS_TA: Record<string, { shortName: string; name: string; description: string }> = {
  cbse: {
    shortName: 'CBSE',
    name: 'மத்திய இடைநிலைக் கல்வி வாரியம் (NCERT)',
    description: 'இந்தியா முழுவதும் பின்பற்றப்படும் NCERT தேசியப் பாடத்திட்டம்',
  },
  tn_state: {
    shortName: 'தமிழ்நாடு மாநில வாரியம்',
    name: 'சமச்சீர் கல்வி பாடத்திட்டம்',
    description: 'தமிழ்நாடு பள்ளிகளுக்கான சமச்சீர் கல்விப் பாடத்திட்டம்',
  },
};

export default function SelectBoardScreen() {
  const router = useRouter();
  const { preferences, setOnboardingBoardId } = usePreferences();
  const { isTamil } = useI18n();

  const handleSelect = async (boardId: ValidBoardId) => {
    await setOnboardingBoardId(boardId);
    router.push('/(onboarding)/language');
  };

  return (
    <ScreenContainer edges={['bottom', 'left', 'right']} contentContainerStyle={styles.container}>
      <View style={styles.stepIndicator}>
        <Text style={styles.stepTag}>{isTamil ? 'படி 2 / 3' : 'STEP 2 OF 3'}</Text>
        <Text style={styles.stepName}>{isTamil ? 'கல்வி வாரியம்' : 'CURRICULUM BOARD'}</Text>
      </View>

      <View style={styles.header}>
        <Text style={[styles.title, isTamil && styles.textTamil]}>
          {isTamil ? 'உங்கள் கல்வி வாரியத்தைத் தேர்ந்தெடுக்கவும்' : 'Select curriculum board'}
        </Text>
        <Text style={[styles.subtitle, isTamil && styles.textTamil]}>
          {isTamil
            ? 'உங்கள் பாடப்புத்தக முறைக்கு ஏற்ப விளக்கங்களை அளிக்க இது உதவும்.'
            : 'This aligns chapter definitions and notation with your school syllabus.'}
        </Text>
      </View>

      <View style={styles.boardList}>
        {SUPPORTED_BOARDS.map((board) => {
          const isSelected = preferences.boardId === board.id;
          const taInfo = BOARD_LABELS_TA[board.id];
          return (
            <TouchableOpacity
              key={board.id}
              activeOpacity={0.8}
              style={[styles.boardCard, isSelected && styles.boardCardSelected]}
              onPress={() => handleSelect(board.id as ValidBoardId)}
              accessibilityRole="button"
            >
              <View style={styles.boardTop}>
                <Text style={[styles.shortName, isSelected && styles.shortNameSelected]}>
                  {isTamil && taInfo ? taInfo.shortName : board.shortName}
                </Text>
                <View style={[styles.radioCircle, isSelected && styles.radioCircleSelected]}>
                  {isSelected ? <View style={styles.radioDot} /> : null}
                </View>
              </View>

              <Text style={[styles.fullName, isTamil && styles.textTamil]}>
                {isTamil && taInfo ? taInfo.name : board.name}
              </Text>
              <Text style={[styles.description, isTamil && styles.textTamil]}>
                {isTamil && taInfo ? taInfo.description : board.description}
              </Text>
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
    lineHeight: 25,
  },
  boardList: {
    gap: 14,
  },
  boardCard: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    padding: 18,
    borderWidth: 1.5,
    borderColor: Palette.border,
  },
  boardCardSelected: {
    borderColor: Palette.brandPrimary,
    backgroundColor: Palette.brandLight,
  },
  boardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginBottom: 6,
  },
  shortName: {
    fontSize: 18,
    fontWeight: '700',
    color: Palette.textPrimary,
    flex: 1,
  },
  shortNameSelected: {
    color: Palette.brandPrimary,
  },
  fullName: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.textSecondary,
    marginBottom: 8,
  },
  description: {
    fontSize: 13,
    color: Palette.textMuted,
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
