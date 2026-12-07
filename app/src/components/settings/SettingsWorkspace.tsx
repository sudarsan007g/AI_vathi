import React, { useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation, useRouter } from 'expo-router';
import {
  SUPPORTED_BOARDS,
  SUPPORTED_CLASSES,
  SUPPORTED_LANGUAGES,
  ValidBoardId,
  ValidClassLevel,
  ValidLanguage,
} from '@ai-vathi/shared';
import { usePreferences } from '../../stores/preferences';
import { clearLearningSession, useSession } from '../../stores/session';
import { clearLibraryData, useLibrary } from '../../stores/library';
import { useI18n } from '../../hooks/useI18n';
import { Palette, Radii, Typography } from '../../theme/tokens';
import { ScreenContainer } from '../common/ScreenContainer';

interface Props {
  inTab?: boolean;
}

export function SettingsWorkspace({ inTab = false }: Props) {
  const router = useRouter();
  const navigation = useNavigation();
  const { preferences, setClassLevel, setBoardId, setLanguage, clearPreferences } = usePreferences();
  const { currentLesson } = useSession();
  const { savedLessons, recentTopics, quizAttempts } = useLibrary();
  const { isTamil } = useI18n();
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const hasAnyStoredData =
    Boolean(currentLesson) ||
    savedLessons.length > 0 ||
    recentTopics.length > 0 ||
    quizAttempts.length > 0 ||
    preferences.isConfigured;

  const handleReturn = () => {
    setStatusNotice(null);
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  const handleConfirmClearAll = () => {
    Alert.alert(
      isTamil ? 'கற்றல் தரவுகளை அழிக்கவா?' : 'Clear Local Learning Data?',
      isTamil
        ? 'சேமிக்கப்பட்ட பாடங்கள், கற்றல் முன்னேற்றம், தேர்வு மதிப்பெண்கள் மற்றும் வகுப்பு அமைப்புகள் இந்தக் கருவியில் இருந்து அழிக்கப்படும்.'
        : 'This will remove your saved lessons, learning history, quiz scores, and study preferences from this device.',
      [
        {
          text: isTamil ? 'ரத்து செய்' : 'Cancel',
          style: 'cancel',
        },
        {
          text: isTamil ? 'அனைத்தையும் அழி' : 'Clear Data',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              await clearLearningSession();
              await clearLibraryData();
              await clearPreferences();
              setStatusNotice(
                isTamil
                  ? 'உள்ளூர் கற்றல் தரவுகள் அனைத்தும் அழிக்கப்பட்டன.'
                  : 'All local learning data on this device has been cleared.'
              );
            })();
          },
        },
      ]
    );
  };

  return (
    <ScreenContainer
      edges={inTab ? ['top', 'left', 'right'] : ['bottom', 'left', 'right']}
      contentContainerStyle={styles.container}
    >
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

      {statusNotice ? (
        <View style={styles.noticeCard}>
          <Text style={[styles.noticeText, isTamil && styles.textTamil]}>{statusNotice}</Text>
        </View>
      ) : null}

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
                onPress={() => {
                  setStatusNotice(null);
                  void setClassLevel(c.level as ValidClassLevel);
                }}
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
                onPress={() => {
                  setStatusNotice(null);
                  void setBoardId(b.id as ValidBoardId);
                }}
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
          {isTamil ? '3. விளக்க மொழி' : '3. TEACHING LANGUAGE'}
        </Text>
        <View style={styles.langRow}>
          {SUPPORTED_LANGUAGES.map((l) => {
            const isSelected = preferences.language === l.code;
            return (
              <TouchableOpacity
                key={l.code}
                style={[styles.langCard, isSelected && styles.langCardSelected]}
                onPress={() => {
                  setStatusNotice(null);
                  void setLanguage(l.code as ValidLanguage);
                }}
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

      {/* 4. Theme & Basic App Info */}
      <View style={styles.section}>
        <Text style={styles.sectionTag}>
          {isTamil ? '4. காட்சி & செயலி தகவல்' : '4. APPEARANCE & APP INFO'}
        </Text>
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>{isTamil ? 'தீம்' : 'Theme'}</Text>
            <Text style={styles.infoValue}>
              {isTamil ? 'அமைதி இருண்ட தீம் (Scholarly Dark)' : 'Scholarly Dark'}
            </Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>{isTamil ? 'செயலி' : 'Application'}</Text>
            <Text style={styles.infoValue}>AI Vathi v1.0.0</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>{isTamil ? 'தரவு சேமிப்பு' : 'Storage'}</Text>
            <Text style={styles.infoValue}>
              {isTamil ? 'கருவிக்குள் மட்டும் · கணக்கு தேவையில்லை' : 'On-device only · No login needed'}
            </Text>
          </View>
        </View>
      </View>

      {/* Guided Setup Revisit & Clear Local Data */}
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

        {hasAnyStoredData ? (
          <TouchableOpacity
            style={styles.clearBtn}
            activeOpacity={0.8}
            onPress={handleConfirmClearAll}
            accessibilityRole="button"
          >
            <Text style={styles.clearBtnText}>
              {isTamil ? 'அனைத்து உள்ளூர் கற்றல் தரவுகளையும் அழிக்கவும்' : 'Clear Local Learning Data'}
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <TouchableOpacity
        style={styles.doneBtn}
        activeOpacity={0.85}
        onPress={handleReturn}
        accessibilityRole="button"
      >
        <Text style={styles.doneBtnText}>
          {isTamil ? 'முடித்துத் திரும்பு' : 'Done & Return'}
        </Text>
      </TouchableOpacity>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 12,
    paddingBottom: 36,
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
  noticeCard: {
    backgroundColor: Palette.successBg,
    borderWidth: 1,
    borderColor: Palette.successBorder,
    borderRadius: Radii.md,
    padding: 12,
    marginBottom: 18,
  },
  noticeText: {
    fontSize: 13,
    color: Palette.textPrimary,
    fontWeight: '600',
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
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    paddingVertical: 10,
    paddingHorizontal: 14,
    minWidth: '30%',
    flexGrow: 1,
    alignItems: 'center',
  },
  classPillSelected: {
    backgroundColor: Palette.brandLight,
    borderColor: Palette.brandPrimary,
    borderWidth: 1.5,
  },
  classPillText: {
    fontSize: 14,
    fontWeight: '600',
    color: Palette.textSecondary,
  },
  classPillTextSelected: {
    color: Palette.textPrimary,
    fontWeight: '700',
  },
  boardsColumn: {
    gap: 10,
  },
  boardCard: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    padding: 14,
  },
  boardCardSelected: {
    backgroundColor: Palette.brandLight,
    borderColor: Palette.brandPrimary,
    borderWidth: 1.5,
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
    color: '#FFFFFF',
  },
  checkMark: {
    fontSize: 15,
    fontWeight: '800',
    color: Palette.brandPrimary,
  },
  boardDesc: {
    fontSize: 13,
    color: Palette.textSecondary,
  },
  langRow: {
    flexDirection: 'row',
    gap: 10,
  },
  langCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    padding: 12,
  },
  langCardSelected: {
    backgroundColor: Palette.brandLight,
    borderColor: Palette.brandPrimary,
    borderWidth: 1.5,
  },
  langBadge: {
    width: 34,
    height: 34,
    borderRadius: Radii.sm,
    backgroundColor: Palette.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langBadgeSelected: {
    backgroundColor: Palette.brandPrimary,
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
    color: '#FFFFFF',
  },
  langSub: {
    fontSize: 12,
    color: Palette.textMuted,
  },
  infoCard: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 12,
  },
  infoLabel: {
    fontSize: 13,
    color: Palette.textMuted,
    fontWeight: '600',
  },
  infoValue: {
    fontSize: 13,
    color: Palette.textPrimary,
    fontWeight: '600',
    textAlign: 'right',
    flexShrink: 1,
  },
  divider: {
    height: 1,
    backgroundColor: Palette.border,
  },
  utilitySection: {
    gap: 10,
    marginBottom: 16,
  },
  secondaryBtn: {
    backgroundColor: Palette.surfaceElevated,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    borderRadius: Radii.md,
    paddingVertical: 13,
    alignItems: 'center',
  },
  secondaryBtnText: {
    color: Palette.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  clearBtn: {
    backgroundColor: Palette.errorBg,
    borderWidth: 1,
    borderColor: Palette.errorBorder,
    borderRadius: Radii.md,
    paddingVertical: 13,
    alignItems: 'center',
  },
  clearBtnText: {
    color: Palette.error,
    fontSize: 13,
    fontWeight: '700',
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

