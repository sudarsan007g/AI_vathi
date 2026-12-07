import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  INPUT_LIMITS,
  SUPPORTED_BOARDS,
  SUPPORTED_CLASSES,
  SUPPORTED_SUBJECTS,
  ValidSubjectId,
} from '@ai-vathi/shared';
import { usePreferences } from '../../stores/preferences';
import { useSession } from '../../stores/session';
import { useLibrary } from '../../stores/library';
import { useDocuments } from '../../stores/documents';
import { useI18n } from '../../hooks/useI18n';
import { Palette, Radii, Typography } from '../../theme/tokens';
import { getSubjectAccentColor } from '../../theme/subjectColors';
import { getSubjectDisplayName, getSubjectStarterPrompt } from '../../utils/learningHelpers';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { validateAndQueueLesson } from '../../services/teachingService';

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
    text: 'Explain metals reacting with dilute acids to produce salt and hydrogen gas.',
  },
  {
    label: 'Revolt of 1857 (History)',
    text: 'Explain the causes of the Revolt of 1857.',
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
  const {
    recentTopics,
    savedLessons,
    metrics,
    openStoredLesson,
    isHydrated: libraryHydrated,
  } = useLibrary();
  const { documents, recentDocuments } = useDocuments();
  const { isTamil } = useI18n();

  const [error, setError] = useState<string | null>(null);
  const inputText = pendingDraftText;
  const hasAutoPromptedOnboardingRef = useRef(false);

  useEffect(() => {
    if (preferences.isConfigured) {
      hasAutoPromptedOnboardingRef.current = false;
    }
  }, [preferences.isConfigured]);

  useFocusEffect(
    useCallback(() => {
      if (!prefsHydrated) return;
      if (!preferences.isConfigured && !hasAutoPromptedOnboardingRef.current) {
        hasAutoPromptedOnboardingRef.current = true;
        router.replace('/(onboarding)/class');
      }
    }, [prefsHydrated, preferences.isConfigured, router])
  );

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

  const handleExploreSubject = (subject: ValidSubjectId) => {
    setPendingDraftText(getSubjectStarterPrompt(subject, isTamil));
    setError(null);
    router.push('/(tabs)/learn');
  };

  if (!prefsHydrated || !sessionHydrated || !libraryHydrated || !preferences.isConfigured) {
    return (
      <ScreenContainer
        edges={['top', 'left', 'right']}
        scrollable={false}
        contentContainerStyle={styles.loadingWrap}
      >
        <ActivityIndicator size="large" color={Palette.brandPrimary} />
      </ScreenContainer>
    );
  }

  const totalSteps = currentLesson?.steps.length ?? 0;
  const currentStepNumber = totalSteps > 0 ? Math.min(activeStepIndex + 1, totalSteps) : 0;
  const progressPct = totalSteps > 0 ? Math.round((currentStepNumber / totalSteps) * 100) : 0;

  return (
    <ScreenContainer
      edges={['top', 'left', 'right']}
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
            router.push(preferences.isConfigured ? '/(tabs)/settings' : '/(onboarding)/class')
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
              ? `${isTamil ? `வகுப்பு ${currentClassInfo.level}` : currentClassInfo.label} · ${currentBoardInfo.id === 'tn_state' ? (isTamil ? 'சமச்சீர்' : 'TN') : currentBoardInfo.shortName} · ${preferences.language === 'ta' ? 'தமிழ்' : 'EN'}`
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
          {isTamil ? 'இன்று எதைப் புரிந்து கொள்ள விரும்புகிறீர்கள்?' : 'What do you want to understand?'}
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

      {/* Continue Learning Card (Active Session) */}
      {currentLesson ? (
        <View style={styles.sectionContainer}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              {isTamil ? 'கற்றலைத் தொடரவும்' : 'Continue learning'}
            </Text>
            <Text style={styles.sectionMeta}>
              {isTamil ? 'நடப்புப் பாடம்' : 'Active lesson'}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.continueCard}
            activeOpacity={0.82}
            onPress={() => router.push(`/(learn)/lesson/${currentLesson.id}`)}
            accessibilityRole="button"
          >
            <View style={styles.continueHeader}>
              <Text
                style={[
                  styles.subjectIndicatorText,
                  { color: getSubjectAccentColor(currentLesson.detectedSubject) },
                ]}
              >
                {getSubjectDisplayName(currentLesson.detectedSubject, isTamil).toUpperCase()} ·{' '}
                {isTamil ? `வகுப்பு ${currentLesson.classLevel}` : `CLASS ${currentLesson.classLevel}`}
              </Text>
              <Text style={styles.stepProgressText}>
                {isTamil
                  ? `படி ${currentStepNumber} / ${totalSteps}`
                  : `Step ${currentStepNumber} of ${totalSteps}`}
              </Text>
            </View>

            <Text style={[styles.continueTitle, isTamil && styles.textTamil]}>
              {currentLesson.detectedConcept}
            </Text>
            <Text style={[styles.continueSnippet, isTamil && styles.textTamil]} numberOfLines={2}>
              {currentLesson.bigIdea.summary}
            </Text>

            <View style={styles.progressBarTrack}>
              <View style={[styles.progressBarFill, { width: `${progressPct}%` }]} />
            </View>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Upload Textbook / Study Material Entry CTA */}
      <View style={styles.materialCtaRow}>
        <TouchableOpacity
          style={styles.materialAddCard}
          activeOpacity={0.85}
          onPress={() => router.push('/(materials)/add')}
        >
          <Ionicons name="add-circle-outline" size={20} color="#FFFFFF" />
          <View style={{ flex: 1 }}>
            <Text style={[styles.materialAddTitle, isTamil && styles.textTamil]}>
              {isTamil ? '+ பாடப்பொருள் சேர்' : '+ Add Study Material'}
            </Text>
            <Text style={styles.materialAddSub}>
              {isTamil ? 'PDF, DOCX, பக்கம் படம்' : 'PDF textbooks, DOCX, page photos'}
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.materialLibBtn}
          activeOpacity={0.85}
          onPress={() => router.push('/(tabs)/materials')}
        >
          <Ionicons name="documents-outline" size={18} color="#93C5FD" />
          <Text style={styles.materialLibCount}>{documents.length}</Text>
          <Text style={styles.materialLibLabel}>{isTamil ? 'நூலகம்' : 'Materials'}</Text>
        </TouchableOpacity>
      </View>

      {/* Recently Opened Documents */}
      {(recentDocuments.length > 0 ? recentDocuments : documents).length > 0 ? (
        <View style={styles.sectionContainer}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              {isTamil ? 'பாடநூல்கள்' : 'Recent Study Materials'}
            </Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/materials')} hitSlop={8}>
              <Text style={styles.sectionLink}>{isTamil ? 'அனைத்தும் →' : 'All materials →'}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.recentList}>
            {(recentDocuments.length > 0 ? recentDocuments : documents).slice(0, 3).map((doc) => {
              const accent = getSubjectAccentColor(doc.subject);
              return (
                <TouchableOpacity
                  key={doc.id}
                  style={styles.recentCard}
                  activeOpacity={0.82}
                  onPress={() => router.push(`/(materials)/${doc.id}`)}
                >
                  <View style={styles.recentTop}>
                    <Text style={[styles.recentSubject, { color: accent }]}>
                      {doc.documentType.toUpperCase()} · {getSubjectDisplayName(doc.subject, isTamil).toUpperCase()} ·{' '}
                      {isTamil ? `வகுப்பு ${doc.classLevel}` : `CLASS ${doc.classLevel}`}
                    </Text>
                    <Text style={styles.completedBadge}>
                      {doc.status === 'completed'
                        ? doc.pageCount !== null
                          ? `${doc.pageCount}p`
                          : 'DOCX'
                        : `${doc.progressPct}%`}
                    </Text>
                  </View>
                  <Text style={[styles.recentTitle, isTamil && styles.textTamil]} numberOfLines={1}>
                    {doc.title}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      ) : null}

      {/* Recently Studied Topics (Real Local History Only — No Fake History) */}
      {recentTopics.length > 0 ? (
        <View style={styles.sectionContainer}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              {isTamil ? 'சமீபத்தில் படித்தவை' : 'Recently studied'}
            </Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/progress')} hitSlop={8}>
              <Text style={styles.sectionLink}>{isTamil ? 'அனைத்தும் →' : 'View progress →'}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.recentList}>
            {recentTopics.slice(0, 3).map((item) => {
              const accent = getSubjectAccentColor(item.subject);
              return (
                <TouchableOpacity
                  key={item.lessonId}
                  style={styles.recentCard}
                  activeOpacity={0.82}
                  onPress={() => {
                    openStoredLesson(item.lesson, item.quiz ?? null, item.plan ?? null);
                    router.push(`/(learn)/lesson/${item.lessonId}`);
                  }}
                >
                  <View style={styles.recentTop}>
                    <Text style={[styles.recentSubject, { color: accent }]}>
                      {getSubjectDisplayName(item.subject, isTamil).toUpperCase()} ·{' '}
                      {isTamil ? `வகுப்பு ${item.classLevel}` : `CLASS ${item.classLevel}`}
                    </Text>
                    {item.completed ? (
                      <Text style={styles.completedBadge}>
                        {isTamil ? '✓ முடிந்தது' : '✓ Completed'}
                      </Text>
                    ) : null}
                  </View>
                  <Text style={[styles.recentTitle, isTamil && styles.textTamil]} numberOfLines={1}>
                    {item.concept}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      ) : null}

      {/* Explore Subjects (Opens Teach Me cleanly without fake history) */}
      <View style={styles.sectionContainer}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            {isTamil ? 'பாடங்களை ஆராயுங்கள்' : 'Explore subjects'}
          </Text>
          <Text style={styles.sectionMeta}>
            {isTamil ? 'தொடங்க தட்டவும்' : 'Tap to prepare a topic'}
          </Text>
        </View>

        <View style={styles.subjectsGrid}>
          {SUPPORTED_SUBJECTS.map((subj) => {
            const subjectId = subj.id as ValidSubjectId;
            const accent = getSubjectAccentColor(subjectId);
            return (
              <TouchableOpacity
                key={subj.id}
                style={styles.subjectTile}
                activeOpacity={0.8}
                onPress={() => handleExploreSubject(subjectId)}
              >
                <View style={[styles.subjectTileBar, { backgroundColor: accent }]} />
                <Text style={[styles.subjectTileName, isTamil && styles.textTamil]}>
                  {getSubjectDisplayName(subjectId, isTamil)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Saved & Progress Quick Shortcuts */}
      <View style={styles.summaryGrid}>
        <TouchableOpacity
          style={styles.summaryTile}
          activeOpacity={0.82}
          onPress={() => router.push('/(tabs)/saved')}
        >
          <Ionicons name="bookmark-outline" size={18} color="#60A5FA" />
          <Text style={styles.summaryValue}>{savedLessons.length}</Text>
          <Text style={[styles.summaryLabel, isTamil && styles.textTamil]}>
            {isTamil ? 'சேமித்த பாடங்கள்' : 'Saved Lessons'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.summaryTile}
          activeOpacity={0.82}
          onPress={() => router.push('/(tabs)/progress')}
        >
          <Ionicons name="bar-chart-outline" size={18} color={Palette.success} />
          <Text style={styles.summaryValue}>
            {metrics.averageQuizScore !== null
              ? `${metrics.averageQuizScore}%`
              : metrics.lessonsCompletedCount}
          </Text>
          <Text style={[styles.summaryLabel, isTamil && styles.textTamil]}>
            {metrics.averageQuizScore !== null
              ? isTamil
                ? 'சராசரி மதிப்பெண்'
                : 'Avg Quiz Score'
              : isTamil
              ? 'முடித்த பாடங்கள்'
              : 'Lessons Done'}
          </Text>
        </TouchableOpacity>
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
    paddingTop: 12,
    paddingBottom: 28,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
    marginBottom: 18,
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
    paddingVertical: 7,
    paddingHorizontal: 9,
    minHeight: 38,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: 5,
    flexShrink: 1,
    maxWidth: '66%',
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
    fontSize: 11,
    fontWeight: '600',
    flexShrink: 1,
  },
  onboardingBanner: {
    backgroundColor: Palette.brandLight,
    borderWidth: 1.5,
    borderColor: Palette.brandPrimary,
    borderRadius: Radii.lg,
    padding: 16,
    marginBottom: 18,
    gap: 12,
  },
  onboardingTextCol: {
    gap: 4,
  },
  onboardingTag: {
    fontSize: 10,
    fontWeight: '800',
    color: '#60A5FA',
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
    marginBottom: 16,
  },
  greetingText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#60A5FA',
    marginBottom: 4,
  },
  heroHeadline: {
    fontSize: Typography.h1.fontSize,
    lineHeight: Typography.h1.lineHeight,
    fontWeight: Typography.h1.fontWeight,
    color: Palette.textPrimary,
    letterSpacing: -0.4,
    marginBottom: 6,
  },
  heroHeadlineTamil: {
    fontSize: 21,
    lineHeight: 30,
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
    marginBottom: 16,
  },
  studyDeskCardError: {
    borderColor: Palette.error,
  },
  deskInput: {
    color: Palette.textPrimary,
    fontSize: 15,
    lineHeight: 23,
    minHeight: 108,
    padding: 0,
  },
  deskInputTamil: {
    lineHeight: 26,
  },
  errorNotice: {
    backgroundColor: Palette.errorBg,
    borderLeftWidth: 3,
    borderLeftColor: Palette.error,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: Radii.sm,
    marginTop: 10,
  },
  errorText: {
    color: Palette.error,
    fontSize: 13,
    lineHeight: 18,
  },
  deskFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    paddingTop: 12,
    marginTop: 12,
    gap: 12,
  },
  counterCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexShrink: 1,
  },
  charCount: {
    fontSize: 12,
    color: Palette.textMuted,
    fontWeight: '500',
  },
  charCountError: {
    color: Palette.error,
    fontWeight: '700',
  },
  clearLink: {
    fontSize: 12,
    color: Palette.textSecondary,
    fontWeight: '600',
  },
  teachMeButton: {
    backgroundColor: Palette.brandPrimary,
    paddingVertical: 11,
    paddingHorizontal: 18,
    borderRadius: Radii.md,
    minHeight: 42,
    justifyContent: 'center',
  },
  teachMeButtonDisabled: {
    backgroundColor: Palette.surfaceElevated,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  teachMeButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  samplesSection: {
    marginBottom: 22,
  },
  samplesLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Palette.textMuted,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  samplesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sampleChip: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.full,
    paddingVertical: 7,
    paddingHorizontal: 12,
  },
  sampleChipText: {
    color: Palette.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  sectionContainer: {
    marginBottom: 22,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Palette.textPrimary,
  },
  sectionMeta: {
    fontSize: 11,
    fontWeight: '600',
    color: Palette.textMuted,
  },
  sectionLink: {
    fontSize: 12,
    fontWeight: '700',
    color: '#60A5FA',
  },
  continueCard: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    borderRadius: Radii.lg,
    padding: 16,
  },
  continueHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  subjectIndicatorText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
    flexShrink: 1,
  },
  stepProgressText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.textMuted,
  },
  continueTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Palette.textPrimary,
    marginBottom: 6,
  },
  continueSnippet: {
    fontSize: 13,
    lineHeight: 20,
    color: Palette.textSecondary,
    marginBottom: 12,
  },
  progressBarTrack: {
    height: 4,
    backgroundColor: Palette.surfaceElevated,
    borderRadius: Radii.full,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: Palette.brandPrimary,
    borderRadius: Radii.full,
  },
  recentList: {
    gap: 8,
  },
  materialCtaRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },
  materialAddCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Palette.brandPrimary,
    borderRadius: Radii.lg,
    padding: 14,
  },
  materialAddTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  materialAddSub: {
    fontSize: 11.5,
    color: 'rgba(255,255,255,0.82)',
    marginTop: 1,
  },
  materialLibBtn: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    borderRadius: Radii.lg,
    paddingHorizontal: 14,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 82,
  },
  materialLibCount: {
    fontSize: 15,
    fontWeight: '800',
    color: Palette.textPrimary,
    marginTop: 2,
  },
  materialLibLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#93C5FD',
  },
  recentCard: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    padding: 12,
    gap: 4,
  },
  recentTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  recentSubject: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  completedBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: Palette.success,
  },
  recentTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: Palette.textPrimary,
  },
  subjectsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  subjectTile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    paddingVertical: 10,
    paddingHorizontal: 12,
    minWidth: '47%',
    flexGrow: 1,
  },
  subjectTileBar: {
    width: 4,
    height: 16,
    borderRadius: 2,
  },
  subjectTileName: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.textPrimary,
  },
  summaryGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 24,
  },
  summaryTile: {
    flex: 1,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    padding: 14,
    gap: 6,
  },
  summaryValue: {
    fontSize: 22,
    fontWeight: '800',
    color: Palette.textPrimary,
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.textSecondary,
  },
  footer: {
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    alignItems: 'center',
    gap: 4,
  },
  footerBrand: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.textSecondary,
  },
  footerNote: {
    fontSize: 11,
    color: Palette.textMuted,
  },
});

