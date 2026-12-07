import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSession } from '../../../stores/session';
import { recordQuizAttempt, useLibrary } from '../../../stores/library';
import { useI18n } from '../../../hooks/useI18n';
import { Palette, Radii, Typography } from '../../../theme/tokens';
import { buildQuizRevisionSummary } from '../../../utils/learningHelpers';
import { ScreenContainer } from '../../../components/common/ScreenContainer';
import { FormattedText } from '../../../components/common/FormattedText';

function buildSubjectAwareFeedback(
  percentage: number,
  concept: string | undefined,
  isTamil: boolean
): string {
  const topicLabel = concept || (isTamil ? 'இந்தப் பாடம்' : 'this concept');
  if (percentage >= 80) {
    return isTamil
      ? `சிறப்பான புரிதல்! "${topicLabel}" பாடத்தின் முக்கியக் கருத்துகளைத் தெளிவாகப் புரிந்து கொண்டுள்ளீர்கள்.`
      : `Strong understanding! You have mastered the key ideas in "${topicLabel}".`;
  }
  if (percentage >= 50) {
    return isTamil
      ? `நல்ல முயற்சி! "${topicLabel}" தொடர்பான கீழ்க்கண்ட விளக்கங்களைப் பார்த்து உங்கள் சந்தேகங்களைத் தெளிவுபடுத்திக் கொள்ளுங்கள்.`
      : `Good effort on "${topicLabel}". Review the explanations below to clear up any remaining misconceptions.`;
  }
  return isTamil
    ? `"${topicLabel}" பாடத்தின் படிகளை மீண்டும் ஒருமுறை மெதுவாகப் படித்துப் பாருங்கள்.`
    : `Take another look at the lesson steps for "${topicLabel}" to strengthen your foundation.`;
}

export default function QuizScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { currentQuiz, currentLesson, setActiveStepIndex } = useSession();
  const { findStoredLessonById, openStoredLesson } = useLibrary();
  const { isTamil } = useI18n();

  const storedMatch =
    (!currentLesson || currentLesson.id !== id) && id ? findStoredLessonById(id) : null;

  useEffect(() => {
    if (storedMatch && (!currentLesson || currentLesson.id !== id)) {
      openStoredLesson(storedMatch.lesson, storedMatch.quiz, storedMatch.plan);
    }
  }, [storedMatch, currentLesson, id, openStoredLesson]);

  const lesson =
    currentLesson && currentLesson.id === id ? currentLesson : storedMatch?.lesson ?? null;
  const quiz =
    currentQuiz && currentQuiz.lessonId === id ? currentQuiz : storedMatch?.quiz ?? null;
  const questions = quiz?.questions || [];

  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleBackToLesson = () => {
    if (router.canGoBack()) {
      router.back();
    } else if (id) {
      router.replace(`/(learn)/lesson/${id}`);
    } else {
      router.replace('/');
    }
  };

  if (!quiz || questions.length === 0) {
    return (
      <ScreenContainer edges={['bottom', 'left', 'right']} scrollable={false} contentContainerStyle={styles.centerWrap}>
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTag}>{isTamil ? 'வினாடி வினா' : 'CONCEPT CHECK'}</Text>
          <Text style={[styles.emptyTitle, isTamil && styles.textTamil]}>
            {isTamil
              ? 'இந்தப் பாடத்திற்கான கேள்விகள் தற்போது இல்லை'
              : 'No quiz questions are available for this lesson'}
          </Text>
          <Text style={[styles.emptySub, isTamil && styles.textTamil]}>
            {isTamil
              ? 'பாடத்திற்குத் திரும்பி கருத்துகளைப் படிக்கவும் அல்லது புதிய பாடத்தைத் தொடங்கவும்.'
              : 'Return to the lesson or start a new topic from Home.'}
          </Text>
          <View style={styles.emptyActions}>
            <TouchableOpacity style={styles.primaryBtn} onPress={handleBackToLesson}>
              <Text style={styles.primaryBtnText}>
                {isTamil ? 'பாடத்திற்குத் திரும்பு' : 'Back to Lesson'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryBtn} onPress={() => router.replace('/')}>
              <Text style={styles.secondaryBtnText}>{isTamil ? 'முகப்பு' : 'Home'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScreenContainer>
    );
  }

  const handleSelectOption = (questionId: string, optionIdx: number) => {
    if (isSubmitted) return;
    setSelectedAnswers((prev) => ({
      ...prev,
      [questionId]: optionIdx,
    }));
  };

  const summary = buildQuizRevisionSummary(lesson, quiz, selectedAnswers, isTamil);
  const { score, percentage, conceptsToRevise } = summary;
  const answeredCount = Object.keys(selectedAnswers).length;
  const isAllAnswered = answeredCount === questions.length;

  const handleSubmitQuiz = () => {
    if (!isAllAnswered || isSubmitted) return;
    recordQuizAttempt(lesson, quiz, selectedAnswers, isTamil);
    setIsSubmitted(true);
  };

  return (
    <ScreenContainer edges={['bottom', 'left', 'right']} contentContainerStyle={styles.container}>
      {/* Top Status Bar */}
      <View style={styles.topRow}>
        <Text style={styles.topicTag} numberOfLines={1}>
          {lesson?.detectedConcept || (isTamil ? 'பாடத் தேர்வு' : 'Lesson Assessment')}
        </Text>
        <Text style={styles.progressCounter}>
          {isTamil
            ? `${answeredCount} / ${questions.length} விடைகள்`
            : `${answeredCount} of ${questions.length} answered`}
        </Text>
      </View>

      {/* Editorial Header */}
      <View style={styles.header}>
        <Text style={[styles.title, isTamil && styles.textTamil]}>
          {isTamil ? 'விரைவுப் புரிதல் வினாடி-வினா' : 'Concept Check'}
        </Text>
        <Text style={[styles.subtitle, isTamil && styles.textTamil]}>
          {isTamil
            ? `பாடத்தை எவ்வளவு புரிந்துள்ளீர்கள் என்பதைச் சோதிக்க ${questions.length} கேள்விகள்.`
            : `Answer these ${questions.length} question${questions.length === 1 ? '' : 's'} to verify your understanding.`}
        </Text>
      </View>

      {/* Results Banner */}
      {isSubmitted ? (
        <View style={styles.resultBanner}>
          <View style={styles.resultHeader}>
            <Text style={styles.resultTag}>
              {isTamil ? 'தேர்வு முடிவு' : 'ASSESSMENT RESULT'}
            </Text>
            <Text style={styles.resultScore}>
              {isTamil
                ? `மதிப்பெண்: ${score} / ${questions.length} (${percentage}%)`
                : `Score: ${score} / ${questions.length} (${percentage}%)`}
            </Text>
          </View>

          <Text style={[styles.resultFeedback, isTamil && styles.textTamil]}>
            {buildSubjectAwareFeedback(percentage, lesson?.detectedConcept, isTamil)}
          </Text>

          {conceptsToRevise.length > 0 ? (
            <View style={styles.reviseSection}>
              <Text style={styles.reviseTag}>
                {isTamil ? 'மீண்டும் திருத்த வேண்டியவை' : 'CONCEPTS TO REVISE'}
              </Text>
              <View style={styles.reviseList}>
                {conceptsToRevise.map((topic, idx) => (
                  <View key={idx} style={styles.reviseChip}>
                    <Text style={styles.reviseChipText}>{topic}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          <View style={styles.resultActions}>
            <TouchableOpacity
              style={styles.retakeButton}
              onPress={() => {
                setSelectedAnswers({});
                setIsSubmitted(false);
              }}
            >
              <Text style={styles.retakeButtonText}>
                {isTamil ? 'மீண்டும் முயற்சி' : 'Retake Quiz'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.returnLessonButton}
              onPress={handleBackToLesson}
            >
              <Text style={styles.returnLessonButtonText}>
                {isTamil ? 'பாடத்திற்குத் திரும்பு' : 'Back to Lesson'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.homeButton}
              onPress={() => router.replace('/(tabs)/progress')}
            >
              <Text style={styles.homeButtonText}>
                {isTamil ? 'முன்னேற்றம்' : 'Progress'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      {/* Verified Document Sources (when Quiz is Document-Grounded) */}
      {quiz.citations && quiz.citations.length > 0 ? (
        <View style={styles.sourcesCard}>
          <Text style={styles.sourcesTag}>
            {isTamil
              ? `பாடநூல் ஆதாரங்கள் (${quiz.citations.length})`
              : `GROUNDED TEXTBOOK SOURCES (${quiz.citations.length})`}
          </Text>
          {quiz.citations.map((cit) => (
            <TouchableOpacity
              key={cit.citationId}
              style={styles.sourceChip}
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
              <Text style={styles.sourceChipMeta} numberOfLines={1}>
                {cit.documentTitle}
                {cit.chapter ? ` · ${cit.chapter}` : ''}
                {cit.pageStart !== null ? ` · Page ${cit.pageStart}` : ''}
              </Text>
              <Text style={styles.sourceChipOpen}>{isTamil ? 'திற →' : 'Read →'}</Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : null}

      {/* Questions Flow */}
      <View style={styles.questionsFlow}>
        {questions.map((q, qIdx) => {
          const chosen = selectedAnswers[q.id];
          const isWrongChoice = isSubmitted && chosen !== undefined && chosen !== q.correctIndex;
          const diagnosis = isWrongChoice ? q.distractorDiagnosis?.[String(chosen)] : undefined;

          return (
            <View key={q.id} style={styles.questionCard}>
              <View style={styles.cardHeader}>
                <Text style={styles.questionIndex}>
                  {isTamil
                    ? `கேள்வி ${qIdx + 1} / ${questions.length}`
                    : `QUESTION ${qIdx + 1} OF ${questions.length}`}
                </Text>
                <Text style={styles.difficultyTag}>{q.difficulty?.toUpperCase()}</Text>
              </View>

              <FormattedText
                text={q.question}
                style={[styles.questionPrompt, isTamil && styles.textTamil]}
              />

              {/* Options List */}
              <View style={styles.optionsList}>
                {q.options.map((opt, optIdx) => {
                  const isSelected = chosen === optIdx;
                  const isCorrect = optIdx === q.correctIndex;

                  return (
                    <TouchableOpacity
                      key={optIdx}
                      disabled={isSubmitted}
                      activeOpacity={0.8}
                      style={[
                        styles.optionItem,
                        !isSubmitted && isSelected && styles.optionItemSelected,
                        isSubmitted && isCorrect && styles.optionItemCorrect,
                        isSubmitted && isSelected && !isCorrect && styles.optionItemWrong,
                      ]}
                      onPress={() => handleSelectOption(q.id, optIdx)}
                      accessibilityRole="button"
                    >
                      <View
                        style={[
                          styles.optionLetterBox,
                          !isSubmitted && isSelected && styles.optionLetterBoxSelected,
                          isSubmitted && isCorrect && styles.optionLetterBoxCorrect,
                          isSubmitted && isSelected && !isCorrect && styles.optionLetterBoxWrong,
                        ]}
                      >
                        <Text
                          style={[
                            styles.optionLetter,
                            !isSubmitted && isSelected && styles.optionLetterSelected,
                            isSubmitted && (isCorrect || isSelected) && styles.optionLetterActive,
                          ]}
                        >
                          {String.fromCharCode(65 + optIdx)}
                        </Text>
                      </View>

                      <FormattedText
                        text={opt}
                        style={[
                          styles.optionText,
                          isTamil && styles.textTamil,
                          !isSubmitted && isSelected && styles.optionTextSelected,
                          isSubmitted && isCorrect && styles.optionTextCorrect,
                          isSubmitted && isSelected && !isCorrect && styles.optionTextWrong,
                        ]}
                      />
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Post-Submission Explanation & Misconception Diagnosis */}
              {isSubmitted ? (
                <View style={styles.explanationPlate}>
                  <Text style={styles.explanationTag}>
                    {isTamil ? 'விளக்கம்' : 'EXPLANATION'}
                  </Text>
                  <FormattedText
                    text={q.explanation}
                    style={[styles.explanationBody, isTamil && styles.textTamil]}
                  />

                  {diagnosis ? (
                    <View style={styles.diagnosisBox}>
                      <Text style={styles.diagnosisTag}>
                        {isTamil ? 'கவனிக்க வேண்டிய தவறு' : 'WHY THIS OPTION IS TRICKY'}
                      </Text>
                      <Text style={[styles.diagnosisText, isTamil && styles.textTamil]}>
                        {diagnosis}
                      </Text>
                    </View>
                  ) : null}

                  {q.relatedStepOrder &&
                  lesson &&
                  q.relatedStepOrder >= 1 &&
                  q.relatedStepOrder <= lesson.steps.length ? (
                    <TouchableOpacity
                      style={styles.reviewStepBtn}
                      onPress={() => {
                        setActiveStepIndex((q.relatedStepOrder || 1) - 1);
                        handleBackToLesson();
                      }}
                    >
                      <Text style={styles.reviewStepText}>
                        {isTamil
                          ? `படி ${q.relatedStepOrder}-ஐப் பார்க்கவும் →`
                          : `Review Step ${q.relatedStepOrder} in Lesson →`}
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              ) : null}
            </View>
          );
        })}
      </View>

      {/* Submit Action */}
      {!isSubmitted ? (
        <TouchableOpacity
          disabled={!isAllAnswered}
          style={[styles.submitAction, !isAllAnswered && styles.submitActionDisabled]}
          onPress={handleSubmitQuiz}
        >
          <Text style={styles.submitActionText}>
            {isAllAnswered
              ? isTamil
                ? 'விடைகளைச் சமர்ப்பி →'
                : 'Submit answers →'
              : isTamil
              ? `அனைத்து கேள்விகளுக்கும் விடையளிக்கவும் (${answeredCount}/${questions.length})`
              : `Answer all questions to submit (${answeredCount}/${questions.length})`}
          </Text>
        </TouchableOpacity>
      ) : null}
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
    maxWidth: 440,
    gap: 10,
  },
  emptyTag: {
    fontSize: 10,
    fontWeight: '800',
    color: Palette.brandPrimary,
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
    paddingTop: 10,
    paddingBottom: 56,
  },
  textTamil: {
    lineHeight: 24,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  topicTag: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.brandPrimary,
    flex: 1,
  },
  progressCounter: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.textMuted,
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
  resultBanner: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    padding: 18,
    borderWidth: 1.5,
    borderColor: Palette.borderStrong,
    marginBottom: 22,
  },
  resultHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  resultTag: {
    fontSize: 10,
    fontWeight: '800',
    color: Palette.brandPrimary,
    letterSpacing: 0.8,
  },
  resultScore: {
    fontSize: 16,
    fontWeight: '700',
    color: Palette.textPrimary,
  },
  resultFeedback: {
    fontSize: 14,
    lineHeight: 22,
    color: Palette.textSecondary,
    marginBottom: 14,
  },
  resultActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  retakeButton: {
    backgroundColor: Palette.surfaceSubtle,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  retakeButtonText: {
    color: Palette.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  returnLessonButton: {
    backgroundColor: Palette.brandPrimary,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: Radii.sm,
  },
  returnLessonButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  homeButton: {
    backgroundColor: Palette.surfaceElevated,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
  },
  homeButtonText: {
    color: Palette.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  questionsFlow: {
    gap: 18,
    marginBottom: 22,
  },
  questionCard: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  questionIndex: {
    fontSize: 10,
    fontWeight: '800',
    color: Palette.textMuted,
    letterSpacing: 0.8,
  },
  difficultyTag: {
    fontSize: 10,
    fontWeight: '600',
    color: Palette.textMuted,
  },
  questionPrompt: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '700',
    color: Palette.textPrimary,
    marginBottom: 14,
  },
  optionsList: {
    gap: 10,
  },
  optionItem: {
    backgroundColor: Palette.surfaceSubtle,
    borderRadius: Radii.md,
    paddingVertical: 13,
    paddingHorizontal: 12,
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1.5,
    borderColor: Palette.border,
  },
  optionItemSelected: {
    borderColor: Palette.brandPrimary,
    backgroundColor: Palette.brandLight,
  },
  optionItemCorrect: {
    borderColor: Palette.success,
    backgroundColor: Palette.successBg,
  },
  optionItemWrong: {
    borderColor: Palette.error,
    backgroundColor: Palette.errorBg,
  },
  optionLetterBox: {
    width: 28,
    height: 28,
    borderRadius: Radii.sm,
    backgroundColor: Palette.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Palette.border,
  },
  optionLetterBoxSelected: {
    backgroundColor: Palette.brandPrimary,
    borderColor: Palette.brandPrimary,
  },
  optionLetterBoxCorrect: {
    backgroundColor: Palette.success,
    borderColor: Palette.success,
  },
  optionLetterBoxWrong: {
    backgroundColor: Palette.error,
    borderColor: Palette.error,
  },
  optionLetter: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.textMuted,
  },
  optionLetterSelected: {
    color: '#FFFFFF',
  },
  optionLetterActive: {
    color: '#FFFFFF',
  },
  optionText: {
    fontSize: 14,
    color: Palette.textSecondary,
    flex: 1,
    lineHeight: 20,
  },
  optionTextSelected: {
    color: Palette.textPrimary,
    fontWeight: '600',
  },
  optionTextCorrect: {
    color: '#A7F3D0',
    fontWeight: '600',
  },
  optionTextWrong: {
    color: '#FCA5A5',
  },
  explanationPlate: {
    backgroundColor: Palette.surfaceSubtle,
    borderRadius: Radii.md,
    padding: 14,
    marginTop: 14,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: 8,
  },
  explanationTag: {
    fontSize: 10,
    fontWeight: '800',
    color: Palette.textMuted,
    letterSpacing: 0.8,
  },
  explanationBody: {
    fontSize: 13,
    lineHeight: 20,
    color: Palette.textSecondary,
  },
  diagnosisBox: {
    backgroundColor: Palette.warningBg,
    borderColor: Palette.warningBorder,
    borderWidth: 1,
    borderRadius: Radii.sm,
    padding: 10,
    gap: 3,
  },
  diagnosisTag: {
    fontSize: 10,
    fontWeight: '800',
    color: Palette.warning,
    letterSpacing: 0.6,
  },
  diagnosisText: {
    fontSize: 12,
    color: Palette.textPrimary,
    lineHeight: 18,
  },
  reviewStepBtn: {
    alignSelf: 'flex-start',
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: Palette.surfaceElevated,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
  },
  reviewStepText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.brandPrimary,
  },
  submitAction: {
    backgroundColor: Palette.brandPrimary,
    paddingVertical: 15,
    minHeight: 48,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitActionDisabled: {
    backgroundColor: Palette.borderStrong,
    opacity: 0.6,
  },
  submitActionText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  reviseSection: {
    backgroundColor: Palette.warningBg,
    borderWidth: 1,
    borderColor: Palette.warningBorder,
    borderRadius: Radii.sm,
    padding: 10,
    gap: 6,
  },
  reviseTag: {
    fontSize: 10,
    fontWeight: '800',
    color: Palette.warning,
    letterSpacing: 0.7,
  },
  reviseList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  reviseChip: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.warningBorder,
    borderRadius: Radii.full,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  reviseChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.textPrimary,
  },
  sourcesCard: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    borderRadius: Radii.md,
    padding: 12,
    marginBottom: 14,
    gap: 8,
  },
  sourcesTag: {
    fontSize: 10.5,
    fontWeight: '800',
    color: Palette.success,
    letterSpacing: 0.7,
  },
  sourceChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: Palette.surfaceSubtle,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  sourceChipMeta: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: '#93C5FD',
  },
  sourceChipOpen: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.success,
  },
});
