import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { usePreferences } from '../../stores/preferences';
import { useSession } from '../../stores/session';
import { useI18n } from '../../hooks/useI18n';
import {
  SUPPORTED_CLASSES,
  SUPPORTED_BOARDS,
  SUPPORTED_LANGUAGES,
  ValidClassLevel,
  ValidBoardId,
  ValidLanguage,
} from '@ai-vathi/shared';
import { Palette, Typography, Radii } from '../../theme/tokens';
import { ScreenContainer } from '../../components/common/ScreenContainer';

export default function SettingsScreen() {
  const router = useRouter();
  const { preferences, setClassLevel, setBoardId, setLanguage } = usePreferences();
  const { currentLesson, clearLearningSession } = useSession();
  const { isTamil } = useI18n();

  const handleReturn = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  return (
    <ScreenContainer edges={['bottom', 'left', 'right']} contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.title, isTamil && styles.textTamil]}>
          {isTamil ? 'கற்றல் அமைப்புகள்' : 'Study Preferences'}
        </Text>
        <Text style={[styles.subtitle, isTamil && styles.textTamil]}>
          {isTamil
            ? 'உங்கள் வகுப்பு, கல்வி வாரியம் மற்றும் மொழித் தேர்வுகளை எப்போது வேண்டுமானாலும் மாற்றலாம்.'
            : 'Configure your grade level, curriculum board, and preferred learning language.'}
        </Text>
      </View>

      {/* 1. Grade Level Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTag}>
          {isTamil ? '1. வகுப்பு நிலை' : '1. GRADE LEVEL'}
        </Text>
        <View style={styles.classGrid}>
          {SUPPORTED_CLASSES.map((c) => {
            const isSelected = preferences.classLevel === c.level;
            return (
              <TouchableOpacity
                key={c.level}
                style={[styles.classPill, isSelected && styles.classPillSelected]}
                onPress={() => setClassLevel(c.level as ValidClassLevel)}
                accessibilityRole="button"
              >
                <Text style={[styles.classPillText, isSelected && styles.classPillTextSelected]}>
                  {isTamil ? `வகுப்பு ${c.level}` : c.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* 2. Curriculum Board Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTag}>
          {isTamil ? '2. கல்வி வாரியம்' : '2. CURRICULUM BOARD'}
        </Text>
        <View style={styles.boardsColumn}>
          {SUPPORTED_BOARDS.map((b) => {
            const isSelected = preferences.boardId === b.id;
            const boardShort =
              isTamil && b.id === 'tn_state' ? 'தமிழ்நாடு மாநில வாரியம்' : b.shortName;
            const boardDesc =
              isTamil && b.id === 'tn_state'
                ? 'சமச்சீர் கல்வி பாடத்திட்டம்'
                : isTamil && b.id === 'cbse'
                ? 'மத்திய இடைநிலைக் கல்வி வாரியம் (NCERT)'
                : b.name;

            return (
              <TouchableOpacity
                key={b.id}
                style={[styles.boardCard, isSelected && styles.boardCardSelected]}
                onPress={() => setBoardId(b.id as ValidBoardId)}
                accessibilityRole="button"
              >
                <View style={styles.boardCardHeader}>
                  <Text style={[styles.boardName, isSelected && styles.boardNameSelected]}>
                    {boardShort}
                  </Text>
                  {isSelected ? <Text style={styles.checkMark}>✓</Text> : null}
                </View>
                <Text style={[styles.boardDesc, isTamil && styles.textTamil]}>{boardDesc}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* 3. Language Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTag}>
          {isTamil ? '3. கற்றல் மொழி' : '3. LEARNING LANGUAGE'}
        </Text>
        <View style={styles.langGrid}>
          {SUPPORTED_LANGUAGES.map((l) => {
            const isSelected = preferences.language === l.code;
            return (
              <TouchableOpacity
                key={l.code}
                style={[styles.langCard, isSelected && styles.langCardSelected]}
                onPress={() => setLanguage(l.code as ValidLanguage)}
                accessibilityRole="button"
              >
                <View style={[styles.langBadge, isSelected && styles.langBadgeSelected]}>
                  <Text style={[styles.langBadgeText, isSelected && styles.langBadgeTextSelected]}>
                    {l.code === 'ta' ? 'த' : 'EN'}
                  </Text>
                </View>
                <View style={styles.langCopy}>
                  <Text style={[styles.langText, isSelected && styles.langTextSelected]}>
                    {l.name}
                  </Text>
                  <Text style={styles.langSub}>{l.nativeName}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Guided Setup Revisit & Session Management */}
      <View style={styles.utilitySection}>
        <TouchableOpacity
          style={styles.secondaryBtn}
          activeOpacity={0.8}
          onPress={() => router.push('/(onboarding)/class')}
        >
          <Text style={styles.secondaryBtnText}>
            {isTamil ? 'வழிகாட்டப்பட்ட அமைப்பை மீண்டும் திறக்கவும்' : 'Revisit Setup Guide (Class · Board · Language)'}
          </Text>
        </TouchableOpacity>

        {currentLesson ? (
          <TouchableOpacity
            style={styles.clearBtn}
            activeOpacity={0.8}
            onPress={() => void clearLearningSession()}
          >
            <Text style={styles.clearBtnText}>
              {isTamil ? 'சேமிக்கப்பட்ட பாடத்தை அழிக்கவும்' : 'Clear Saved Active Lesson'}
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <TouchableOpacity
        style={styles.doneBtn}
        activeOpacity={0.85}
        onPress={handleReturn}
      >
        <Text style={styles.doneBtnText}>
          {isTamil ? 'சேமித்து முகப்புக்குத் திரும்பு' : 'Done & Return'}
        </Text>
      </TouchableOpacity>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 12,
    paddingBottom: 48,
  },
  header: {
    marginBottom: 24,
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
  section: {
    marginBottom: 24,
  },
  sectionTag: {
    fontSize: 11,
    fontWeight: '800',
    color: Palette.textMuted,
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  classGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  classPill: {
    backgroundColor: Palette.surface,
    paddingVertical: 11,
    paddingHorizontal: 14,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: Radii.sm,
    borderWidth: 1.5,
    borderColor: Palette.border,
  },
  classPillSelected: {
    borderColor: Palette.brandPrimary,
    backgroundColor: Palette.brandLight,
  },
  classPillText: {
    color: Palette.textSecondary,
    fontWeight: '600',
    fontSize: 13,
  },
  classPillTextSelected: {
    color: Palette.brandPrimary,
    fontWeight: '700',
  },
  boardsColumn: {
    gap: 10,
  },
  boardCard: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.md,
    padding: 14,
    borderWidth: 1.5,
    borderColor: Palette.border,
  },
  boardCardSelected: {
    borderColor: Palette.brandPrimary,
    backgroundColor: Palette.brandLight,
  },
  boardCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  boardName: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.textPrimary,
  },
  boardNameSelected: {
    color: Palette.brandPrimary,
  },
  checkMark: {
    color: Palette.brandPrimary,
    fontWeight: '800',
    fontSize: 15,
  },
  boardDesc: {
    fontSize: 12,
    color: Palette.textMuted,
  },
  langGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  langCard: {
    flex: 1,
    minWidth: 148,
    backgroundColor: Palette.surface,
    borderRadius: Radii.md,
    padding: 14,
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1.5,
    borderColor: Palette.border,
  },
  langCardSelected: {
    borderColor: Palette.brandPrimary,
    backgroundColor: Palette.brandLight,
  },
  langBadge: {
    width: 34,
    height: 34,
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
    fontSize: 13,
    fontWeight: '800',
    color: Palette.textSecondary,
  },
  langBadgeTextSelected: {
    color: '#FFFFFF',
  },
  langCopy: {
    flex: 1,
  },
  langText: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.textPrimary,
  },
  langTextSelected: {
    color: Palette.brandPrimary,
  },
  langSub: {
    fontSize: 12,
    color: Palette.textMuted,
  },
  utilitySection: {
    gap: 10,
    marginBottom: 16,
  },
  secondaryBtn: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    borderRadius: Radii.md,
    paddingVertical: 13,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  secondaryBtnText: {
    color: Palette.textPrimary,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  clearBtn: {
    backgroundColor: Palette.errorBg,
    borderWidth: 1,
    borderColor: Palette.errorBorder,
    borderRadius: Radii.md,
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  clearBtnText: {
    color: '#FCA5A5',
    fontSize: 13,
    fontWeight: '600',
  },
  doneBtn: {
    backgroundColor: Palette.brandPrimary,
    paddingVertical: 15,
    borderRadius: Radii.md,
    alignItems: 'center',
  },
  doneBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
