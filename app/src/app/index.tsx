import React, { useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  INPUT_LIMITS,
  SUPPORTED_BOARDS,
  SUPPORTED_CLASSES,
} from '@ai-vathi/shared';
import { usePreferences } from '../stores/preferences';
import { useSession } from '../stores/session';
import { useI18n } from '../hooks/useI18n';
import { Palette, Radii, Typography } from '../theme/tokens';
import { ScreenContainer } from '../components/common/ScreenContainer';
import { validateAndQueueLesson } from '../services/teachingService';

function getGreeting(isTamil: boolean): string {
  const hour = new Date().getHours();
  if (isTamil) {
    if (hour < 12) return 'இனிய காலை வணக்கம்';
    if (hour < 16) return 'இனிய மதிய வணக்கம்';
    return 'இனிய மாலை வணக்கம்';
  }
  if (hour < 12) return 'Good morning';
  if (hour < 16) return 'Good afternoon';
  return 'Good evening';
}

const SAMPLE_PROMPTS_EN = [
  {
    label: "Newton's 3rd Law (Physics)",
    text: "According to Newton's third law of motion, to every action there is always an equal and opposite reaction. Explain with force vectors and why they do not cancel out.",
  },
  {
    label: 'Area of a Triangle (Math)',
    text: 'Explain why the area of a triangle is 1/2 × base × height.',
  },
  {
    label: 'Metals & Acids (Chemistry)',
    text: 'Explain why metals react with dilute acids to produce salt and hydrogen gas.',
  },
  {
    label: 'Revolt of 1857 (History)',
    text: 'Explain the causes of the Revolt of 1857.',
  },
  {
    label: 'Noun vs Pronoun (Grammar)',
    text: 'Explain the difference between a noun and a pronoun with examples.',
  },
];

const SAMPLE_PROMPTS_TA = [
  {
    label: 'ஒளிச்சேர்க்கை (உயிரியல்)',
    text: 'ஒளிச்சேர்க்கை என்றால் என்ன? சூரிய ஒளி, நீர் மற்றும் கார்பன் டை ஆக்சைடு மூலம் தாவரங்கள் எவ்வாறு உணவு தயாரிக்கின்றன என்பதை விளக்குக.',
  },
  {
    label: 'முக்கோணத்தின் பரப்பளவு (கணிதம்)',
    text: 'ஒரு முக்கோணத்தின் பரப்பளவு ஏன் 1/2 × அடிப்பக்கம் × உயரம் என்பதைப் படிப்படியாக விளக்குக.',
  },
  {
    label: 'நியூட்டனின் மூன்றாம் விதி (இயற்பியல்)',
    text: 'நியூட்டனின் மூன்றாம் இயக்க விதி: ஒவ்வொரு வினைக்கும் சமமான எதிர்வினை உண்டு என்பதை உதாரணங்களுடன் விளக்குக.',
  },
];

export default function HomeScreen() {
  const router = useRouter();
  const { preferences, isHydrated: prefsHydrated } = usePreferences();
  const {
    currentLesson,
    activeStepIndex,
    pendingDraftText,
    setPendingDraftText,
    isHydrated: sessionHydrated,
  } = useSession();
  const { isTamil } = useI18n();

  const [error, setError] = useState<string | null>(null);
  const inputText = pendingDraftText;

  const currentClassInfo = SUPPORTED_CLASSES.find((c) => c.level === preferences.classLevel);
  const currentBoardInfo = SUPPORTED_BOARDS.find((b) => b.id === preferences.boardId);
  const isOverLimit = inputText.length > INPUT_LIMITS.MAX_CHARS;
  const greeting = getGreeting(isTamil);
  const sampleList = isTamil ? SAMPLE_PROMPTS_TA : SAMPLE_PROMPTS_EN;

  const handleTeachMe = () => {
    const outcome = validateAndQueueLesson(inputText, preferences, isTamil);
    if (outcome.status === 'validation_error') {
      setError(outcome.message);
      return;
    }
    if (outcome.status === 'needs_onboarding') {
      setError(null);
      router.push('/(onboarding)/class');
      return;
    }
    setError(null);
    router.push('/(learn)/loading');
  };

  const handleLoadSample = (text: string) => {
    setPendingDraftText(text);
    setError(null);
  };

  if (!prefsHydrated || !sessionHydrated) {
    return (
      <ScreenContainer edges={['top', 'bottom', 'left', 'right']} scrollable={false} contentContainerStyle={styles.loadingWrap}>
        <ActivityIndicator size="large" color={Palette.brandPrimary} />
      </ScreenContainer>
    );
  }

  const totalSteps = currentLesson?.steps.length ?? 0;
  const currentStepNumber = totalSteps > 0 ? Math.min(activeStepIndex + 1, totalSteps) : 0;
  const progressPct = totalSteps > 0 ? Math.round((currentStepNumber / totalSteps) * 100) : 0;

  return (
    <ScreenContainer
      edges={['top', 'bottom', 'left', 'right']}
      keyboardAware
      keyboardVerticalOffset={0}
      contentContainerStyle={styles.container}
    >
      {/* Editorial Top Bar */}
      <View style={styles.topBar}>
        <View style={styles.brandCol}>
          <Text style={styles.wordmark}>AI VATHI</Text>
          <Text style={[styles.tagline, isTamil && styles.textTamil]}>
            {isTamil ? 'பள்ளிப் பாடங்களின் எளிய விளக்கம்' : 'School Learning Space'}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.profileBadge}
          activeOpacity={0.75}
          onPress={() =>
            router.push(preferences.isConfigured ? '/(settings)' : '/(onboarding)/class')
          }
          accessibilityRole="button"
          accessibilityLabel={isTamil ? 'அமைப்புகள்' : 'Study Preferences'}
        >
          <View
            style={[
              styles.profileDot,
              !preferences.isConfigured && styles.profileDotPending,
            ]}
          />
          <Text style={styles.profileBadgeText} numberOfLines={1}>
            {preferences.isConfigured && currentClassInfo && currentBoardInfo
              ? `${isTamil ? `வகுப்பு ${currentClassInfo.level}` : currentClassInfo.label} · ${currentBoardInfo.shortName} · ${preferences.language === 'ta' ? 'தமிழ்' : 'EN'}`
              : isTamil
              ? 'சுயவிவரம் அமைக்க'
              : 'Set up profile'}
          </Text>
          <Ionicons name="settings-outline" size={14} color={Palette.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* First-launch Onboarding Banner when preferences are incomplete */}
      {!preferences.isConfigured ? (
        <TouchableOpacity
          style={styles.onboardingBanner}
          activeOpacity={0.85}
          onPress={() => router.push('/(onboarding)/class')}
          accessibilityRole="button"
        >
          <View style={styles.onboardingTextCol}>
            <Text style={styles.onboardingTag}>
              {isTamil ? 'முதல் படி · தனிப்பயனாக்கம்' : 'GET STARTED · STUDY PROFILE'}
            </Text>
            <Text style={[styles.onboardingTitle, isTamil && styles.textTamil]}>
              {isTamil
                ? 'உங்கள் வகுப்பு (6–12), கல்வி வாரியம் மற்றும் மொழியைத் தேர்ந்தெடுக்கவும்'
                : 'Select your Class (6–12), Board & Language'}
            </Text>
            <Text style={[styles.onboardingSub, isTamil && styles.textTamil]}>
              {isTamil
                ? 'CBSE அல்லது சமச்சீர் கல்வி பாடத்திட்டத்திற்கு ஏற்ப விளக்கங்கள் தயாராகும்.'
                : 'Personalizes explanations for CBSE or TN Samacheer Kalvi textbooks.'}
            </Text>
          </View>
          <View style={styles.onboardingAction}>
            <Text style={styles.onboardingActionText}>
              {isTamil ? 'அமைக்க →' : 'Setup →'}
            </Text>
          </View>
        </TouchableOpacity>
      ) : null}

      {/* Hero Section */}
      <View style={styles.heroSection}>
        <Text style={styles.greetingText}>
          {greeting}
          {isTamil ? ', மாணவரே' : ', Student'}
        </Text>
        <Text style={[styles.heroHeadline, isTamil && styles.heroHeadlineTamil]}>
          {isTamil ? 'இன்று எதைப் புரிந்து கொள்ள விரும்புகிறீர்கள்?' : 'What are you trying to understand?'}
        </Text>
        <Text style={[styles.heroSubhead, isTamil && styles.textTamil]}>
          {isTamil
            ? 'பாடப்புத்தகப் பத்தி, கணிதச் சமன்பாடு, அறிவியல் விதி, கவிதை அல்லது கேள்வியை இங்கே ஒட்டவும்.'
            : 'Paste a textbook paragraph, math equation, science reaction, poem, or homework question.'}
        </Text>
      </View>

      {/* Study Desk — Primary Textbook Input */}
      <View style={[styles.studyDeskCard, isOverLimit && styles.studyDeskCardError]}>
        <TextInput
          multiline
          placeholder={
            isTamil
              ? 'எ.கா: நியூட்டனின் மூன்றாம் இயக்க விதி, ஒளிச்சேர்க்கை, அல்லது கணிதச் சமன்பாட்டை இங்கே ஒட்டவும்...'
              : 'Paste textbook content here (e.g. Newton’s Third Law, chemical reactions, algebra equations, poems, or history)...'
          }
          placeholderTextColor={Palette.textMuted}
          value={inputText}
          onChangeText={(text) => {
            setPendingDraftText(text);
            if (error) setError(null);
          }}
          style={[styles.deskInput, isTamil && styles.deskInputTamil]}
          textAlignVertical="top"
          autoCorrect={false}
        />

        {error ? (
          <View style={styles.errorNotice}>
            <Text style={[styles.errorText, isTamil && styles.textTamil]}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.deskFooter}>
          <View style={styles.counterCol}>
            <Text style={[styles.charCount, isOverLimit && styles.charCountError]}>
              {inputText.length.toLocaleString()} / {INPUT_LIMITS.MAX_CHARS.toLocaleString()}{' '}
              {isTamil ? 'எழுத்துக்கள்' : 'chars'}
            </Text>
            {inputText.length > 0 ? (
              <TouchableOpacity
                onPress={() => {
                  setPendingDraftText('');
                  setError(null);
                }}
                hitSlop={8}
              >
                <Text style={styles.clearLink}>{isTamil ? 'அழிக்க' : 'Clear'}</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          <TouchableOpacity
            activeOpacity={0.85}
            style={[
              styles.teachMeButton,
              (inputText.trim().length < INPUT_LIMITS.MIN_CHARS || isOverLimit) &&
                styles.teachMeButtonDisabled,
            ]}
            onPress={handleTeachMe}
            accessibilityRole="button"
          >
            <Text style={styles.teachMeButtonText}>
              {isTamil ? 'கற்றுக்கொடுங்கள் →' : 'Teach Me →'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Open Full Teach Me Screen */}
      <View style={styles.studioLinkRow}>
        <TouchableOpacity
          onPress={() => router.push('/(learn)/input')}
          activeOpacity={0.75}
          style={styles.studioLinkBtn}
        >
          <Ionicons name="create-outline" size={15} color={Palette.brandPrimary} />
          <Text style={styles.studioLinkText}>
            {isTamil ? 'விரிவான பாட உள்ளீட்டுத் திரைக்குச் செல்லவும்' : 'Open full Teach Me input workspace'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Sample Textbook Starters */}
      <View style={styles.samplesSection}>
        <Text style={styles.samplesLabel}>
          {isTamil ? 'மாதிரிப் பாடத்தை முயற்சிக்க:' : 'Try a textbook sample:'}
        </Text>
        <View style={styles.samplesWrap}>
          {sampleList.map((sample, idx) => (
            <TouchableOpacity
              key={idx}
              style={styles.sampleChip}
              activeOpacity={0.8}
              onPress={() => handleLoadSample(sample.text)}
            >
              <Text style={styles.sampleChipText}>{sample.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Continue Learning Section (Backed by Real Session Store) */}
      <View style={styles.sectionContainer}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            {isTamil ? 'கற்றலைத் தொடரவும்' : 'Continue learning'}
          </Text>
          {currentLesson ? (
            <Text style={styles.sectionMeta}>
              {isTamil ? 'சேமித்த பாடம்' : 'Saved lesson'}
            </Text>
          ) : null}
        </View>

        {currentLesson ? (
          <TouchableOpacity
            style={styles.continueCard}
            activeOpacity={0.82}
            onPress={() => router.push(`/(learn)/lesson/${currentLesson.id}`)}
            accessibilityRole="button"
          >
            <View style={styles.continueHeader}>
              <View style={styles.subjectIndicator}>
                <Text style={styles.subjectIndicatorText}>
                  {currentLesson.detectedSubject.toUpperCase()} ·{' '}
                  {isTamil ? `வகுப்பு ${currentLesson.classLevel}` : `CLASS ${currentLesson.classLevel}`}
                </Text>
              </View>
              <Text style={styles.stepProgressText}>
                {isTamil
                  ? `படி ${currentStepNumber} / ${totalSteps}`
                  : `Step ${currentStepNumber} of ${totalSteps}`}
              </Text>
            </View>

            <Text style={[styles.continueTitle, isTamil && styles.textTamil]}>
              {currentLesson.detectedConcept}
            </Text>
            <Text
              style={[styles.continueSnippet, isTamil && styles.textTamil]}
              numberOfLines={2}
            >
              {currentLesson.bigIdea.summary}
            </Text>

            <View style={styles.progressBarTrack}>
              <View style={[styles.progressBarFill, { width: `${progressPct}%` }]} />
            </View>
          </TouchableOpacity>
        ) : (
          <View style={styles.emptyContinueCard}>
            <Ionicons name="book-outline" size={20} color={Palette.textMuted} />
            <View style={styles.emptyTextCol}>
              <Text style={[styles.emptyTitle, isTamil && styles.textTamil]}>
                {isTamil ? 'தொடர வேண்டிய பாடம் இன்னும் இல்லை' : 'No saved lesson in progress yet'}
              </Text>
              <Text style={[styles.emptySub, isTamil && styles.textTamil]}>
                {isTamil
                  ? 'மேலே ஒரு பாடப்பகுதியை உள்ளிட்டு உங்கள் முதல் பாடத்தைத் தொடங்குங்கள்.'
                  : 'Paste a textbook topic above and tap Teach Me to start your first lesson.'}
              </Text>
            </View>
          </View>
        )}
      </View>

      {/* Educational Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerBrand}>
          {isTamil ? 'AI வாத்தி · பள்ளி மாணவர்களுக்கான கற்றல் துணை' : 'AI Vathi · Student Learning Companion'}
        </Text>
        <Text style={styles.footerNote}>
          {isTamil
            ? 'CBSE & தமிழ்நாடு சமச்சீர் கல்வி · வகுப்புகள் 6–12'
            : 'CBSE & Tamil Nadu Samacheer Kalvi · Classes 6–12'}
        </Text>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    paddingTop: 14,
    paddingBottom: 44,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
    marginBottom: 20,
  },
  brandCol: {
    flexShrink: 0,
  },
  wordmark: {
    fontSize: 17,
    fontWeight: '800',
    color: Palette.textPrimary,
    letterSpacing: 1.1,
  },
  tagline: {
    fontSize: 11,
    color: Palette.textMuted,
    marginTop: 2,
  },
  textTamil: {
    lineHeight: 24,
  },
  profileBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Palette.surface,
    paddingVertical: 8,
    paddingHorizontal: 10,
    minHeight: 40,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: 6,
    flexShrink: 1,
    maxWidth: '62%',
  },
  profileDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Palette.success,
  },
  profileDotPending: {
    backgroundColor: Palette.warning,
  },
  profileBadgeText: {
    color: Palette.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    flexShrink: 1,
  },
  onboardingBanner: {
    backgroundColor: Palette.brandLight,
    borderWidth: 1.5,
    borderColor: Palette.brandPrimary,
    borderRadius: Radii.lg,
    padding: 16,
    marginBottom: 20,
    gap: 12,
  },
  onboardingTextCol: {
    gap: 4,
  },
  onboardingTag: {
    fontSize: 10,
    fontWeight: '800',
    color: Palette.brandPrimary,
    letterSpacing: 0.8,
  },
  onboardingTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Palette.textPrimary,
    lineHeight: 22,
  },
  onboardingSub: {
    fontSize: 13,
    color: Palette.textSecondary,
    lineHeight: 19,
  },
  onboardingAction: {
    alignSelf: 'flex-start',
    backgroundColor: Palette.brandPrimary,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: Radii.sm,
  },
  onboardingActionText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  heroSection: {
    marginBottom: 18,
  },
  greetingText: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.brandPrimary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  heroHeadline: {
    fontSize: 25,
    lineHeight: 33,
    fontWeight: '700',
    color: Palette.textPrimary,
    letterSpacing: -0.3,
    marginBottom: 8,
  },
  heroHeadlineTamil: {
    fontSize: 22,
    lineHeight: 32,
  },
  heroSubhead: {
    fontSize: 14,
    lineHeight: 21,
    color: Palette.textSecondary,
  },
  studyDeskCard: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    borderWidth: 1.5,
    borderColor: Palette.borderStrong,
    padding: 14,
    marginBottom: 10,
  },
  studyDeskCardError: {
    borderColor: Palette.error,
  },
  deskInput: {
    color: Palette.textPrimary,
    fontSize: 15,
    lineHeight: 23,
    minHeight: 128,
    maxHeight: 220,
  },
  deskInputTamil: {
    lineHeight: 27,
  },
  errorNotice: {
    backgroundColor: Palette.errorBg,
    borderColor: Palette.errorBorder,
    borderWidth: 1,
    borderRadius: Radii.sm,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginTop: 8,
  },
  errorText: {
    color: '#FCA5A5',
    fontSize: 13,
    lineHeight: 19,
  },
  deskFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    paddingTop: 12,
    marginTop: 10,
  },
  counterCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  charCount: {
    fontSize: 12,
    color: Palette.textMuted,
  },
  charCountError: {
    color: Palette.error,
    fontWeight: '700',
  },
  clearLink: {
    fontSize: 12,
    color: Palette.error,
    fontWeight: '600',
  },
  teachMeButton: {
    backgroundColor: Palette.brandPrimary,
    paddingVertical: 11,
    paddingHorizontal: 18,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: Radii.md,
  },
  teachMeButtonDisabled: {
    backgroundColor: Palette.borderStrong,
    opacity: 0.65,
  },
  teachMeButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  studioLinkRow: {
    marginBottom: 20,
  },
  studioLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
  },
  studioLinkText: {
    color: Palette.brandPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  samplesSection: {
    marginBottom: 26,
    gap: 8,
  },
  samplesLabel: {
    fontSize: 12,
    color: Palette.textMuted,
    fontWeight: '600',
  },
  samplesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sampleChip: {
    backgroundColor: Palette.surface,
    paddingVertical: 8,
    paddingHorizontal: 11,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  sampleChipText: {
    fontSize: 12,
    color: Palette.textSecondary,
    fontWeight: '500',
  },
  sectionContainer: {
    marginBottom: 28,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: Typography.h3.fontSize,
    fontWeight: Typography.h3.fontWeight,
    color: Palette.textPrimary,
  },
  sectionMeta: {
    fontSize: Typography.caption.fontSize,
    color: Palette.textMuted,
  },
  continueCard: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  continueHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  subjectIndicator: {
    backgroundColor: Palette.surfaceSubtle,
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  subjectIndicatorText: {
    fontSize: 11,
    fontWeight: '700',
    color: Palette.subjectPhysics,
    letterSpacing: 0.4,
  },
  stepProgressText: {
    fontSize: 12,
    color: Palette.textMuted,
    fontWeight: '600',
  },
  continueTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Palette.textPrimary,
    marginBottom: 4,
  },
  continueSnippet: {
    fontSize: 13,
    color: Palette.textSecondary,
    lineHeight: 19,
    marginBottom: 12,
  },
  progressBarTrack: {
    height: 4,
    backgroundColor: Palette.border,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: Palette.brandPrimary,
    borderRadius: 2,
  },
  emptyContinueCard: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: Palette.border,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  emptyTextCol: {
    flex: 1,
    gap: 4,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.textPrimary,
  },
  emptySub: {
    fontSize: 13,
    color: Palette.textSecondary,
    lineHeight: 19,
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    paddingTop: 20,
    alignItems: 'center',
  },
  footerBrand: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.textMuted,
    marginBottom: 4,
    textAlign: 'center',
  },
  footerNote: {
    fontSize: 11,
    color: Palette.textMuted,
    textAlign: 'center',
  },
});
