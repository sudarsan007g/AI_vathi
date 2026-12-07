import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  ScrollViewInstance,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  AdaptiveController,
  AdaptiveMode,
  SUPPORTED_BOARDS,
} from '@ai-vathi/shared';
import { useSession } from '../../../stores/session';
import { useLibrary } from '../../../stores/library';
import { useI18n } from '../../../hooks/useI18n';
import { Palette, Radii } from '../../../theme/tokens';
import { getSubjectAccentColor } from '../../../theme/subjectColors';
import {
  buildLessonKeyTakeaways,
  getSubjectDisplayName,
  getSubjectLessonLabels,
} from '../../../utils/learningHelpers';
import { ScreenContainer } from '../../../components/common/ScreenContainer';
import { FormattedText } from '../../../components/common/FormattedText';
import { ContentBlocksRenderer } from '../../../components/lesson/ContentBlocksRenderer';
import { VisualDispatcher } from '../../../components/visual/VisualDispatcher';

const MODE_LABELS: Record<AdaptiveMode, { en: string; ta: string }> = {
  standard: { en: 'Standard Explanation', ta: 'வழக்கமான விளக்கம்' },
  simplified: { en: 'Simplified Everyday Terms', ta: 'எளிய நடையில் விளக்கம்' },
  analogy_focused: { en: 'Analogy-Based View', ta: 'உவமை வழி விளக்கம்' },
  visual_focused: { en: 'Visual Mental Model', ta: 'காட்சிப் பார்வை விளக்கம்' },
  worked_example_focused: { en: 'Worked Example Walkthrough', ta: 'செயல்முறை உதாரணம்' },
  prerequisite: { en: 'Prerequisite Foundations', ta: 'அடிப்படை முன்-அறிவு' },
};

export default function LessonViewerScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    currentLesson,
    currentQuiz,
    currentPlan,
    activeStepIndex,
    setActiveStepIndex,
    adaptiveSession,
    setAdaptiveSession,
    setAdaptedStep,
    isHydrated,
  } = useSession();
  const {
    isHydrated: libraryHydrated,
    isLessonSaved,
    toggleSaveLesson,
    markLessonCompleted,
    findStoredLessonById,
    openStoredLesson,
  } = useLibrary();
  const { isTamil } = useI18n();

  const scrollRef = useRef<ScrollViewInstance | null>(null);
  const [adaptiveController] = useState(() => new AdaptiveController());
  const [isAdapting, setIsAdapting] = useState(false);

  const storedMatch =
    !currentLesson || currentLesson.id !== id
      ? id
        ? findStoredLessonById(id)
        : null
      : null;

  useEffect(() => {
    if (isHydrated && libraryHydrated && storedMatch && (!currentLesson || currentLesson.id !== id)) {
      openStoredLesson(storedMatch.lesson, storedMatch.quiz, storedMatch.plan);
    }
  }, [isHydrated, libraryHydrated, storedMatch, currentLesson, id, openStoredLesson]);

  const lesson =
    currentLesson && currentLesson.id === id
      ? currentLesson
      : storedMatch?.lesson ?? null;

  const totalStepsCount = lesson?.steps.length ?? 0;
  const boundedIndexForEffect =
    totalStepsCount > 0 ? Math.min(Math.max(0, activeStepIndex), totalStepsCount - 1) : 0;

  useEffect(() => {
    if (lesson && totalStepsCount > 0 && boundedIndexForEffect === totalStepsCount - 1) {
      markLessonCompleted(lesson.id);
    }
  }, [lesson, totalStepsCount, boundedIndexForEffect, markLessonCompleted]);

  if (!isHydrated || !libraryHydrated) {
    return (
      <ScreenContainer edges={['bottom', 'left', 'right']} scrollable={false} contentContainerStyle={styles.centerWrap}>
        <ActivityIndicator size="large" color={Palette.brandPrimary} />
      </ScreenContainer>
    );
  }

  if (!lesson) {
    return (
      <ScreenContainer edges={['bottom', 'left', 'right']} scrollable={false} contentContainerStyle={styles.centerWrap}>
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTag}>{isTamil ? 'பாடம் கிடைக்கவில்லை' : 'LESSON UNAVAILABLE'}</Text>
          <Text style={[styles.emptyTitle, isTamil && styles.textTamil]}>
            {isTamil ? 'இந்தப் பாடம் சேமிப்பில் இல்லை' : 'This lesson is not currently loaded'}
          </Text>
          <Text style={[styles.emptySub, isTamil && styles.textTamil]}>
            {isTamil
              ? 'முகப்பு அல்லது பாட உள்ளீட்டுத் திரைக்குச் சென்று புதிய பாடத்தைத் தொடங்கவும்.'
              : 'Go to Teach Me or Home to paste textbook content and generate a lesson.'}
          </Text>
          <View style={styles.emptyActions}>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => router.replace('/(learn)/input')}
            >
              <Text style={styles.primaryBtnText}>
                {isTamil ? 'புதிய பாடம் தொடங்க' : 'Open Teach Me'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={() => router.replace('/')}
            >
              <Text style={styles.secondaryBtnText}>{isTamil ? 'முகப்பு' : 'Home'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScreenContainer>
    );
  }

  const steps = lesson.steps || [];
  const boundedIndex = steps.length > 0 ? Math.min(Math.max(0, activeStepIndex), steps.length - 1) : 0;
  const currentStep = steps[boundedIndex];
  const boardInfo = SUPPORTED_BOARDS.find((b) => b.id === lesson.board);
  const boardShort = boardInfo ? boardInfo.shortName : lesson.board.toUpperCase();
  const subjectLabels = getSubjectLessonLabels(lesson.detectedSubject, isTamil);
  const subjectAccent = getSubjectAccentColor(lesson.detectedSubject);
  const takeaways = buildLessonKeyTakeaways(lesson);
  const activeQuizForLesson =
    currentQuiz && currentQuiz.lessonId === lesson.id
      ? currentQuiz
      : storedMatch?.quiz ?? null;
  const saved = isLessonSaved(lesson.id);

  const currentAdaptedStep =
    currentStep && adaptiveSession?.lessonId === lesson.id
      ? adaptiveSession.adaptedSteps?.[currentStep.order]
      : undefined;

  const activeMode: AdaptiveMode = currentAdaptedStep?.mode || 'standard';

  const handleAdaptMode = async (requestedMode?: AdaptiveMode) => {
    if (!currentStep || isAdapting) return;
    setIsAdapting(true);
    try {
      const baseSession =
        adaptiveSession && adaptiveSession.lessonId === lesson.id
          ? adaptiveSession
          : adaptiveController.initSession(lesson, currentStep.order);

      const targetMode =
        requestedMode ||
        (activeMode === 'standard' ? 'simplified' : adaptiveController.getNextMode(activeMode));

      const { session: updatedSess, adaptedStep } = await adaptiveController.adaptStep(
        baseSession,
        lesson,
        currentStep.order,
        targetMode
      );
      setAdaptiveSession(updatedSess);
      setAdaptedStep(currentStep.order, adaptedStep);
    } finally {
      setIsAdapting(false);
    }
  };

  const handleResetAdaptation = () => {
    if (!currentStep || !adaptiveSession || adaptiveSession.lessonId !== lesson.id) return;
    const reset = adaptiveController.resetStep(adaptiveSession, currentStep.order);
    setAdaptiveSession(reset);
  };

  const goToStep = (nextIdx: number) => {
    if (nextIdx < 0 || nextIdx >= steps.length) return;
    setActiveStepIndex(nextIdx);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const quizCount =
    activeQuizForLesson && activeQuizForLesson.lessonId === lesson.id
      ? activeQuizForLesson.questions.length
      : 0;

  return (
    <ScreenContainer
      edges={['bottom', 'left', 'right']}
      scrollRef={scrollRef}
      contentContainerStyle={styles.container}
    >
      {/* Top Meta Row */}
      <View style={styles.topMetaRow}>
        <View style={styles.metaPill}>
          <Text style={[styles.subjectMeta, { color: subjectAccent }]}>
            {getSubjectDisplayName(lesson.detectedSubject, isTamil).toUpperCase()} ·{' '}
            {isTamil ? `வகுப்பு ${lesson.classLevel}` : `CLASS ${lesson.classLevel}`} · {boardShort}
          </Text>
        </View>
        <View style={styles.topActionsRow}>
          <TouchableOpacity
            style={[styles.saveChip, saved && styles.saveChipActive]}
            onPress={() => toggleSaveLesson(lesson, activeQuizForLesson, currentPlan ?? storedMatch?.plan ?? null)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={saved ? 'Remove from Saved Lessons' : 'Save Lesson'}
          >
            <Ionicons
              name={saved ? 'bookmark' : 'bookmark-outline'}
              size={14}
              color={saved ? '#FFFFFF' : '#60A5FA'}
            />
            <Text style={[styles.saveChipText, saved && styles.saveChipTextActive]}>
              {saved ? (isTamil ? 'சேமிக்கப்பட்டது' : 'Saved') : isTamil ? 'சேமி' : 'Save'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.homeChip}
            onPress={() => router.replace('/')}
            hitSlop={8}
          >
            <Text style={styles.homeChipText}>{isTamil ? 'முகப்பு' : 'Home'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Chapter Title & Concept */}
      <View style={styles.chapterHeader}>
        <Text style={styles.topicSubtitle}>{lesson.detectedTopic}</Text>
        <Text style={[styles.conceptTitle, isTamil && styles.conceptTitleTamil]}>
          {lesson.detectedConcept}
        </Text>
        {lesson.groundingMode === 'document_grounded' ? (
          <View style={styles.groundedPill}>
            <Ionicons name="shield-checkmark-outline" size={14} color="#34D399" />
            <Text style={styles.groundedPillText}>
              {isTamil
                ? 'உங்கள் பாடநூல் ஆதாரங்களின் அடிப்படையில் உருவாக்கப்பட்டது'
                : 'Grounded in your uploaded study material'}
            </Text>
          </View>
        ) : null}
      </View>

      {/* 1. SUBJECT-ADAPTED BIG IDEA */}
      <View style={styles.bigIdeaSection}>
        <View style={styles.sectionTagRow}>
          <Text style={styles.sectionCategoryTag}>1</Text>
          <Text style={styles.sectionLabel}>{subjectLabels.bigIdeaTag}</Text>
        </View>
        <Text style={[styles.bigIdeaHeading, isTamil && styles.textTamil]}>
          {lesson.bigIdea.title}
        </Text>
        <FormattedText
          text={lesson.bigIdea.summary}
          style={[styles.bigIdeaText, isTamil && styles.textTamil]}
        />
      </View>

      {/* 2. SUBJECT-ADAPTED STEP BREAKDOWN */}
      {currentStep ? (
        <>
          <View style={styles.stepProgressContainer}>
            <View style={styles.stepProgressTop}>
              <Text style={styles.stepProgressTitle}>
                {isTamil
                  ? `2. ${subjectLabels.stepsTag} · படி ${boundedIndex + 1} / ${steps.length}`
                  : `2. ${subjectLabels.stepsTag} · STEP ${boundedIndex + 1} OF ${steps.length}`}
              </Text>
              <TouchableOpacity
                onPress={() =>
                  activeMode === 'standard' ? handleAdaptMode('simplified') : handleResetAdaptation()
                }
                disabled={isAdapting}
                style={[
                  styles.simplifyToggle,
                  activeMode !== 'standard' && styles.simplifyToggleActive,
                ]}
              >
                <Text
                  style={[
                    styles.simplifyToggleText,
                    activeMode !== 'standard' && styles.simplifyToggleTextActive,
                  ]}
                >
                  {activeMode !== 'standard'
                    ? isTamil
                      ? '✓ எளிய விளக்கம்'
                      : '✓ Simpler Active'
                    : isTamil
                    ? 'எளிமையாக விளக்கு'
                    : 'Explain Simpler'}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.stepTrack}>
              {steps.map((_, idx) => (
                <TouchableOpacity
                  key={idx}
                  onPress={() => goToStep(idx)}
                  style={[
                    styles.stepSegment,
                    idx === boundedIndex && styles.stepSegmentCurrent,
                    idx < boundedIndex && styles.stepSegmentPast,
                  ]}
                  accessibilityLabel={`Step ${idx + 1}`}
                />
              ))}
            </View>
          </View>

          <View style={styles.stepBody}>
            <Text style={[styles.stepHeading, isTamil && styles.textTamil]}>
              {currentStep.order}. {currentStep.title}
            </Text>

            {currentAdaptedStep ? (
              <View style={styles.adaptedBox}>
                <View style={styles.adaptedHeader}>
                  <Text style={styles.adaptedLabel}>
                    {isTamil
                      ? MODE_LABELS[currentAdaptedStep.mode].ta
                      : MODE_LABELS[currentAdaptedStep.mode].en}
                  </Text>
                  <TouchableOpacity onPress={handleResetAdaptation} hitSlop={8}>
                    <Text style={styles.resetText}>
                      {isTamil ? 'வழக்கமானது' : 'Standard view'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <FormattedText
                  text={currentAdaptedStep.explanation}
                  style={[styles.adaptedBody, isTamil && styles.textTamil]}
                />

                {currentAdaptedStep.supplementaryBlock ? (
                  <View style={styles.suppWrap}>
                    <ContentBlocksRenderer blocks={[currentAdaptedStep.supplementaryBlock]} />
                  </View>
                ) : null}
              </View>
            ) : null}

            {/* Step Content Blocks (includes Text, Highlights, Equations, and 3. See It Visuals) */}
            <ContentBlocksRenderer blocks={currentStep.blocks} />

            {/* Key Terms Vocabulary */}
            {currentStep.keyTerms && currentStep.keyTerms.length > 0 ? (
              <View style={styles.vocabPlate}>
                <Text style={styles.vocabPlateTag}>
                  {isTamil ? 'முக்கியக் கலைச்சொற்கள்' : 'KEY VOCABULARY'}
                </Text>
                {currentStep.keyTerms.map((term, tIdx) => (
                  <View key={tIdx} style={styles.vocabEntry}>
                    <Text style={styles.vocabWord}>{term.term}</Text>
                    <Text style={[styles.vocabDef, isTamil && styles.textTamil]}>
                      {term.definition}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}

            {/* Step Pagination Controls */}
            <View style={styles.stepActions}>
              <TouchableOpacity
                onPress={() => goToStep(boundedIndex - 1)}
                disabled={boundedIndex === 0}
                style={[styles.stepBtn, boundedIndex === 0 && styles.stepBtnDisabled]}
              >
                <Text
                  style={[
                    styles.stepBtnText,
                    boundedIndex === 0 && styles.stepBtnTextDisabled,
                  ]}
                >
                  {isTamil ? '← முந்தைய படி' : '← Previous'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => goToStep(boundedIndex + 1)}
                disabled={boundedIndex === steps.length - 1}
                style={[
                  styles.stepBtnNext,
                  boundedIndex === steps.length - 1 && styles.stepBtnDisabled,
                ]}
              >
                <Text style={styles.stepBtnNextText}>
                  {boundedIndex === steps.length - 1
                    ? isTamil
                      ? 'இறுதிப் படி'
                      : 'Last Step'
                    : isTamil
                    ? 'அடுத்த படி →'
                    : 'Next Step →'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </>
      ) : null}

      {/* 3. EXAMPLES */}
      {lesson.examples && lesson.examples.length > 0 ? (
        <View style={styles.editorialSection}>
          <Text style={styles.editorialSectionTag}>{`3. ${subjectLabels.examplesTag}`}</Text>
          {lesson.examples.map((eg, idx) => (
            <View key={idx} style={styles.workedExampleBox}>
              <Text style={[styles.workedExampleTitle, isTamil && styles.textTamil]}>
                {eg.title}
              </Text>
              <ContentBlocksRenderer blocks={eg.blocks} />
            </View>
          ))}
        </View>
      ) : null}

      {/* 4. ANALOGIES */}
      {lesson.analogies && lesson.analogies.length > 0 ? (
        <View style={styles.editorialSection}>
          <Text style={styles.editorialSectionTag}>{`4. ${subjectLabels.analogyTag}`}</Text>
          <View style={styles.analogyList}>
            {lesson.analogies.map((an, idx) => (
              <View key={idx} style={styles.analogyBox}>
                <Text style={[styles.analogyTitle, isTamil && styles.textTamil]}>
                  {an.analogy}
                </Text>
                <FormattedText
                  text={an.explanation}
                  style={[styles.analogyText, isTamil && styles.textTamil]}
                />
                {an.visual ? (
                  <View style={styles.analogyVisualWrap}>
                    <VisualDispatcher block={an.visual} />
                  </View>
                ) : null}
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {/* Subject-Specific Sections (when provided by engine) */}
      {lesson.subjectSections && lesson.subjectSections.length > 0 ? (
        <View style={styles.editorialSection}>
          {lesson.subjectSections.map((sec, idx) => (
            <View key={idx} style={styles.workedExampleBox}>
              <Text style={styles.sectionSubTag}>{sec.sectionType.replace(/_/g, ' ').toUpperCase()}</Text>
              <Text style={[styles.workedExampleTitle, isTamil && styles.textTamil]}>
                {sec.title}
              </Text>
              <ContentBlocksRenderer blocks={sec.blocks} />
            </View>
          ))}
        </View>
      ) : null}

      {/* Real-World Connection, Key Takeaways & Chapter Recap */}
      {lesson.realWorldConnection ? (
        <View style={styles.realWorldBox}>
          <Text style={styles.realWorldTag}>{subjectLabels.realWorldTag}</Text>
          <FormattedText
            text={lesson.realWorldConnection}
            style={[styles.summaryText, isTamil && styles.textTamil]}
          />
        </View>
      ) : null}

      {takeaways.length > 0 ? (
        <View style={styles.takeawaysSection}>
          <Text style={styles.takeawaysTag}>{subjectLabels.takeawaysTag}</Text>
          <View style={styles.takeawaysList}>
            {takeaways.map((point, idx) => (
              <View key={idx} style={styles.takeawayRow}>
                <Text style={styles.takeawayDot}>•</Text>
                <FormattedText
                  text={point}
                  style={[styles.takeawayText, isTamil && styles.textTamil]}
                />
              </View>
            ))}
          </View>
        </View>
      ) : null}

      <View style={styles.summarySection}>
        <Text style={styles.summaryTag}>{isTamil ? 'பாடச் சுருக்கம்' : 'CHAPTER RECAP'}</Text>
        <FormattedText
          text={lesson.summary}
          style={[styles.summaryText, isTamil && styles.textTamil]}
        />
      </View>

      {/* Verified Source Citations (when Lesson is Document-Grounded) */}
      {lesson.citations && lesson.citations.length > 0 ? (
        <View style={styles.citationsSection}>
          <Text style={styles.citationsTag}>
            {isTamil
              ? `சரிபார்க்கப்பட்ட பாடநூல் ஆதாரங்கள் (${lesson.citations.length})`
              : `VERIFIED SOURCE CITATIONS (${lesson.citations.length})`}
          </Text>
          {lesson.citations.map((cit) => (
            <TouchableOpacity
              key={cit.citationId}
              style={styles.citationCard}
              activeOpacity={0.82}
              onPress={() =>
                router.push({
                  pathname: '/(materials)/reader/[id]',
                  params: {
                    id: cit.documentId,
                    page: cit.pageStart !== null ? String(cit.pageStart) : '1',
                    highlight: cit.excerpt,
                  },
                })
              }
            >
              <View style={styles.citationRow}>
                <Text style={styles.citationMeta} numberOfLines={1}>
                  {cit.documentTitle}
                  {cit.chapter ? ` · ${cit.chapter}` : ''}
                  {cit.pageStart !== null ? ` · Page ${cit.pageStart}` : ''}
                </Text>
                <Text style={styles.citationOpenLink}>
                  {isTamil ? 'திற →' : 'Read Page →'}
                </Text>
              </View>
              <Text style={styles.citationExcerpt} numberOfLines={2}>
                “{cit.excerpt}”
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : null}

      {/* STILL CONFUSED? — Adaptive Teaching Controls */}
      <View style={styles.confusedCard}>
        <View style={styles.confusedTopRow}>
          <Text style={styles.confusedTag}>
            {isTamil ? 'இன்னும் குழப்பமாக உள்ளதா?' : 'STILL CONFUSED?'}
          </Text>
          <Text style={styles.activeModeBadge}>
            {isTamil ? MODE_LABELS[activeMode].ta : MODE_LABELS[activeMode].en}
          </Text>
        </View>
        <Text style={[styles.confusedTitle, isTamil && styles.textTamil]}>
          {isTamil
            ? 'இதே கருத்தை வேறொரு எளிய கோணத்தில் கற்கலாம்'
            : 'Explore this step through a different teaching approach'}
        </Text>

        {lesson.adaptiveMetadata?.prerequisiteConcepts &&
        lesson.adaptiveMetadata.prerequisiteConcepts.length > 0 ? (
          <View style={styles.prereqWrap}>
            <Text style={styles.prereqLabel}>
              {isTamil ? 'அடிப்படைப் பாடங்கள்:' : 'Helpful background:'}
            </Text>
            <View style={styles.prereqChips}>
              {lesson.adaptiveMetadata.prerequisiteConcepts.map((item, pIdx) => (
                <View key={pIdx} style={styles.prereqChip}>
                  <Text style={styles.prereqChipText}>{item}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        <View style={styles.adaptiveBtnRow}>
          <TouchableOpacity
            style={styles.adaptiveBtn}
            onPress={() => handleAdaptMode()}
            disabled={isAdapting}
            activeOpacity={0.8}
          >
            <Text style={styles.adaptiveBtnText}>
              {isAdapting
                ? isTamil
                  ? 'தயாராகிறது...'
                  : 'Adapting...'
                : activeMode === 'standard'
                ? isTamil
                  ? 'எளிய நடையில் விளக்குக'
                  : 'Explain Simpler'
                : isTamil
                ? 'வேறு விதமாக விளக்குக →'
                : 'Try Another Angle →'}
            </Text>
          </TouchableOpacity>

          {activeMode !== 'standard' ? (
            <TouchableOpacity
              style={styles.adaptiveResetBtn}
              onPress={handleResetAdaptation}
            >
              <Text style={styles.adaptiveResetText}>
                {isTamil ? 'மீட்டமை' : 'Reset'}
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* 7. CHECK YOUR UNDERSTANDING (Quiz) & 8. ASK VATHI */}
      <View style={styles.actionsBar}>
        <TouchableOpacity
          style={styles.askVathiAction}
          activeOpacity={0.82}
          onPress={() => router.push(`/(learn)/ask-vathi/${lesson.id}`)}
          accessibilityRole="button"
        >
          <View style={styles.actionTextCol}>
            <Text style={[styles.askActionHeading, isTamil && styles.textTamil]}>
              {isTamil ? 'வாத்தியிடம் சந்தேகம் கேளுங்கள்' : 'Ask Vathi about this lesson'}
            </Text>
            <Text style={[styles.askActionSubtitle, isTamil && styles.textTamil]}>
              {isTamil
                ? 'இந்தப் பாடம் தொடர்பான கேள்விகளுக்கு விளக்கம் பெறுங்கள்'
                : 'Get context-aware answers tied to this chapter'}
            </Text>
          </View>
          <Text style={styles.actionArrow}>→</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.quizAction}
          activeOpacity={0.85}
          onPress={() => router.push(`/(learn)/quiz/${lesson.id}`)}
          accessibilityRole="button"
        >
          <View style={styles.actionTextCol}>
            <Text style={[styles.quizActionHeading, isTamil && styles.textTamil]}>
              {isTamil ? 'உங்கள் புரிதலைச் சோதிக்கவும்' : 'Check Your Understanding'}
            </Text>
            <Text style={[styles.quizActionSubtitle, isTamil && styles.textTamil]}>
              {quizCount > 0
                ? isTamil
                  ? `${quizCount} கேள்விகள் கொண்ட விரைவுத் தேர்வு`
                  : `${quizCount}-question concept check with explanations`
                : isTamil
                ? 'பாடத் தேர்வைத் திறக்கவும்'
                : 'Open concept quiz'}
            </Text>
          </View>
          <Text style={styles.quizActionArrow}>
            {isTamil ? 'தொடங்கு →' : 'Start Quiz →'}
          </Text>
        </TouchableOpacity>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  centerWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  emptyCard: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: 20,
    width: '100%',
    maxWidth: 460,
    gap: 10,
  },
  emptyTag: {
    fontSize: 10,
    fontWeight: '800',
    color: Palette.warning,
    letterSpacing: 0.8,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Palette.textPrimary,
  },
  emptySub: {
    fontSize: 14,
    color: Palette.textSecondary,
    lineHeight: 21,
  },
  emptyActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 6,
  },
  primaryBtn: {
    backgroundColor: Palette.brandPrimary,
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: Radii.sm,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  secondaryBtn: {
    backgroundColor: Palette.surfaceElevated,
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
  },
  secondaryBtnText: {
    color: Palette.textPrimary,
    fontWeight: '600',
    fontSize: 13,
  },
  container: {
    paddingTop: 8,
    paddingBottom: 56,
  },
  topMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  metaPill: {
    backgroundColor: Palette.surface,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  subjectMeta: {
    fontSize: 11,
    fontWeight: '700',
    color: Palette.textSecondary,
    letterSpacing: 0.6,
  },
  homeChip: {
    backgroundColor: Palette.surface,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  homeChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.textSecondary,
  },
  chapterHeader: {
    marginBottom: 22,
  },
  topicSubtitle: {
    fontSize: 12,
    color: Palette.brandPrimary,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 5,
  },
  conceptTitle: {
    fontSize: 24,
    lineHeight: 32,
    fontWeight: '700',
    color: Palette.textPrimary,
    letterSpacing: -0.3,
  },
  conceptTitleTamil: {
    fontSize: 22,
    lineHeight: 32,
  },
  textTamil: {
    lineHeight: 27,
  },
  bigIdeaSection: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    padding: 18,
    borderWidth: 1.5,
    borderColor: Palette.borderStrong,
    marginBottom: 24,
  },
  sectionTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  sectionCategoryTag: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
    backgroundColor: Palette.brandPrimary,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
    overflow: 'hidden',
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Palette.textMuted,
    letterSpacing: 0.6,
  },
  bigIdeaHeading: {
    fontSize: 17,
    lineHeight: 25,
    fontWeight: '700',
    color: Palette.textPrimary,
    marginBottom: 8,
  },
  bigIdeaText: {
    fontSize: 15,
    lineHeight: 24,
    color: Palette.textSecondary,
  },
  stepProgressContainer: {
    marginBottom: 14,
  },
  stepProgressTop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  stepProgressTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: Palette.textMuted,
    letterSpacing: 0.7,
    flexShrink: 1,
  },
  simplifyToggle: {
    backgroundColor: Palette.surface,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
  },
  simplifyToggleActive: {
    backgroundColor: Palette.successBg,
    borderColor: Palette.successBorder,
  },
  simplifyToggleText: {
    color: Palette.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  simplifyToggleTextActive: {
    color: Palette.success,
  },
  stepTrack: {
    flexDirection: 'row',
    gap: 6,
  },
  stepSegment: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: Palette.border,
  },
  stepSegmentCurrent: {
    backgroundColor: Palette.brandPrimary,
  },
  stepSegmentPast: {
    backgroundColor: '#1E3A8A',
  },
  stepBody: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    padding: 18,
    borderWidth: 1,
    borderColor: Palette.border,
    marginBottom: 24,
  },
  stepHeading: {
    fontSize: 19,
    lineHeight: 27,
    fontWeight: '700',
    color: Palette.textPrimary,
    marginBottom: 14,
  },
  adaptedBox: {
    backgroundColor: Palette.successBg,
    borderColor: Palette.successBorder,
    borderWidth: 1,
    borderRadius: Radii.md,
    padding: 14,
    marginBottom: 16,
  },
  adaptedHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  adaptedLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: Palette.success,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    flex: 1,
  },
  resetText: {
    fontSize: 12,
    color: Palette.textSecondary,
    fontWeight: '600',
  },
  adaptedBody: {
    fontSize: 14,
    lineHeight: 22,
    color: '#D1FAE5',
  },
  suppWrap: {
    marginTop: 10,
  },
  vocabPlate: {
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    paddingTop: 14,
    marginTop: 16,
    gap: 8,
  },
  vocabPlateTag: {
    fontSize: 10,
    fontWeight: '800',
    color: Palette.textMuted,
    letterSpacing: 0.8,
  },
  vocabEntry: {
    backgroundColor: Palette.surfaceSubtle,
    borderRadius: Radii.sm,
    padding: 10,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: 2,
  },
  vocabWord: {
    fontSize: 13,
    fontWeight: '700',
    color: Palette.textPrimary,
  },
  vocabDef: {
    fontSize: 13,
    lineHeight: 19,
    color: Palette.textSecondary,
  },
  stepActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    paddingTop: 16,
    marginTop: 18,
  },
  stepBtn: {
    flex: 1,
    paddingVertical: 12,
    minHeight: 44,
    borderRadius: Radii.sm,
    backgroundColor: Palette.surfaceSubtle,
    borderWidth: 1,
    borderColor: Palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnDisabled: {
    opacity: 0.4,
  },
  stepBtnText: {
    color: Palette.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  stepBtnTextDisabled: {
    color: Palette.textMuted,
  },
  stepBtnNext: {
    flex: 1,
    paddingVertical: 12,
    minHeight: 44,
    borderRadius: Radii.sm,
    backgroundColor: Palette.brandPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnNextText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  editorialSection: {
    marginBottom: 24,
  },
  editorialSectionTag: {
    fontSize: 11,
    fontWeight: '800',
    color: Palette.textMuted,
    letterSpacing: 0.7,
    marginBottom: 10,
  },
  workedExampleBox: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.md,
    padding: 16,
    borderWidth: 1,
    borderColor: Palette.border,
    marginBottom: 10,
    gap: 10,
  },
  sectionSubTag: {
    fontSize: 10,
    fontWeight: '800',
    color: Palette.brandPrimary,
    letterSpacing: 0.7,
  },
  workedExampleTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Palette.textPrimary,
  },
  analogyList: {
    gap: 10,
  },
  analogyBox: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.md,
    padding: 16,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  analogyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.warning,
    marginBottom: 6,
  },
  analogyText: {
    fontSize: 14,
    lineHeight: 22,
    color: Palette.textSecondary,
  },
  analogyVisualWrap: {
    marginTop: 10,
  },
  realWorldBox: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.md,
    padding: 16,
    borderWidth: 1,
    borderColor: Palette.border,
    marginBottom: 20,
  },
  realWorldTag: {
    fontSize: 10,
    fontWeight: '800',
    color: Palette.subjectChemistry,
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  summarySection: {
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    marginBottom: 20,
  },
  summaryTag: {
    fontSize: 11,
    fontWeight: '800',
    color: Palette.textMuted,
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  summaryText: {
    fontSize: 14,
    lineHeight: 22,
    color: Palette.textSecondary,
  },
  confusedCard: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    marginBottom: 20,
    gap: 10,
  },
  confusedTag: {
    fontSize: 10,
    fontWeight: '800',
    color: Palette.brandPrimary,
    letterSpacing: 0.8,
  },
  confusedTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.textPrimary,
    lineHeight: 22,
  },
  prereqWrap: {
    gap: 6,
  },
  prereqLabel: {
    fontSize: 12,
    color: Palette.textMuted,
    fontWeight: '600',
  },
  prereqChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  prereqChip: {
    backgroundColor: Palette.surfaceElevated,
    borderRadius: Radii.sm,
    paddingVertical: 4,
    paddingHorizontal: 9,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  prereqChipText: {
    fontSize: 12,
    color: Palette.textSecondary,
  },
  adaptiveBtnRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 2,
  },
  adaptiveBtn: {
    backgroundColor: Palette.surfaceElevated,
    borderWidth: 1,
    borderColor: Palette.brandPrimary,
    borderRadius: Radii.sm,
    paddingVertical: 10,
    paddingHorizontal: 14,
    minHeight: 44,
    justifyContent: 'center',
  },
  adaptiveBtnText: {
    color: Palette.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  adaptiveResetBtn: {
    backgroundColor: Palette.surfaceSubtle,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.sm,
    paddingVertical: 10,
    paddingHorizontal: 14,
    minHeight: 44,
    justifyContent: 'center',
  },
  adaptiveResetText: {
    color: Palette.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  actionsBar: {
    gap: 12,
  },
  askVathiAction: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  actionTextCol: {
    flex: 1,
  },
  askActionHeading: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.textPrimary,
    marginBottom: 2,
  },
  askActionSubtitle: {
    fontSize: 12,
    color: Palette.textMuted,
    lineHeight: 18,
  },
  actionArrow: {
    fontSize: 18,
    fontWeight: '700',
    color: Palette.brandPrimary,
  },
  quizAction: {
    backgroundColor: Palette.brandPrimary,
    borderRadius: Radii.lg,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  quizActionHeading: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  quizActionSubtitle: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.85)',
    lineHeight: 18,
  },
  quizActionArrow: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  topActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  saveChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.brandPrimary,
    borderRadius: Radii.sm,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  saveChipActive: {
    backgroundColor: Palette.brandPrimary,
    borderColor: Palette.brandPrimary,
  },
  saveChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#60A5FA',
  },
  saveChipTextActive: {
    color: '#FFFFFF',
  },
  takeawaysSection: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    borderRadius: Radii.lg,
    padding: 16,
    marginBottom: 16,
    gap: 10,
  },
  takeawaysTag: {
    fontSize: 11,
    fontWeight: '800',
    color: Palette.success,
    letterSpacing: 0.7,
  },
  takeawaysList: {
    gap: 8,
  },
  takeawayRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  takeawayDot: {
    color: Palette.success,
    fontWeight: '800',
    fontSize: 15,
    lineHeight: 22,
  },
  takeawayText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 21,
    color: Palette.textPrimary,
  },
  confusedTopRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
  },
  activeModeBadge: {
    fontSize: 10,
    fontWeight: '700',
    color: '#60A5FA',
    backgroundColor: Palette.brandLight,
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: Radii.full,
  },
  groundedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.35)',
    borderRadius: Radii.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  groundedPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#34D399',
  },
  citationsSection: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    borderRadius: Radii.lg,
    padding: 16,
    marginBottom: 16,
    gap: 10,
  },
  citationsTag: {
    fontSize: 11,
    fontWeight: '800',
    color: '#60A5FA',
    letterSpacing: 0.7,
  },
  citationCard: {
    backgroundColor: Palette.surfaceSubtle,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    padding: 11,
    gap: 5,
  },
  citationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  citationMeta: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: '#93C5FD',
  },
  citationOpenLink: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.success,
  },
  citationExcerpt: {
    fontSize: 12.5,
    lineHeight: 18,
    color: Palette.textSecondary,
  },
});
