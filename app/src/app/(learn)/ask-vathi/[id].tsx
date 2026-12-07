import React, { useEffect, useMemo, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ALL_BENCHMARK_FIXTURES,
  FollowUpRequestSchema,
  Lesson,
  MockAIProvider,
} from '@ai-vathi/shared';
import { useSession } from '../../../stores/session';
import { useLibrary } from '../../../stores/library';
import { useI18n } from '../../../hooks/useI18n';
import { askDocumentQuestion } from '../../../services/apiClient';
import { Palette, Radii, Typography } from '../../../theme/tokens';
import { ScreenContainer } from '../../../components/common/ScreenContainer';
import { FormattedText } from '../../../components/common/FormattedText';

function buildLessonSuggestedQuestions(lesson: Lesson, isTamil: boolean): string[] {
  const fixture = ALL_BENCHMARK_FIXTURES.find((f) => f.lesson.id === lesson.id);
  const fromFixture = (fixture?.sampleQA || []).map((qa) => qa.question);

  const concept = lesson.detectedConcept;
  const generated = isTamil
    ? [
        `"${concept}" ஏன் இவ்வாறு செயல்படுகிறது என்பதை இன்னும் எளிமையாக விளக்க முடியுமா?`,
        `"${concept}" என்பதற்கு அன்றாட வாழ்க்கை உதாரணம் என்ன?`,
        'இந்தப் பாடத்தில் மாணவர்கள் பொதுவாகச் செய்யும் தவறு என்ன?',
      ]
    : [
        `Why does ${concept} work this way?`,
        `Can you give a real-life example of ${concept}?`,
        `What is the most common mistake students make on ${concept}?`,
      ];

  const combined = [...fromFixture, ...generated];
  return Array.from(new Set(combined)).slice(0, 3);
}

export default function AskVathiScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { currentLesson, qaByLessonId, appendLessonQA, setActiveStepIndex, activeStepIndex } =
    useSession();
  const { findStoredLessonById, openStoredLesson } = useLibrary();
  const { isTamil } = useI18n();

  const [questionText, setQuestionText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isAnswering, setIsAnswering] = useState(false);

  const storedMatch =
    !currentLesson || currentLesson.id !== id
      ? id
        ? findStoredLessonById(id)
        : null
      : null;

  useEffect(() => {
    if (storedMatch && (!currentLesson || currentLesson.id !== id)) {
      openStoredLesson(storedMatch.lesson, storedMatch.quiz, storedMatch.plan);
    }
  }, [storedMatch, currentLesson, id, openStoredLesson]);

  const lesson =
    currentLesson && currentLesson.id === id ? currentLesson : storedMatch?.lesson ?? null;
  const qnaList = lesson ? qaByLessonId[lesson.id] || [] : [];

  const quickActions = useMemo(() => {
    if (!lesson) return [];
    const activeStep = lesson.steps[activeStepIndex] || lesson.steps[0];
    const stepRef = activeStep?.title || lesson.detectedConcept;
    return isTamil
      ? [
          {
            label: 'இந்தப் பகுதியை விளக்கு',
            prompt: `படி "${stepRef}" என்பதை மீண்டும் எளிமையாக விளக்கவும்.`,
          },
          {
            label: 'மற்றொரு உதாரணம் தா',
            prompt: `"${lesson.detectedConcept}" என்பதற்கு மற்றுமொரு அன்றாட உதாரணம் தருக.`,
          },
          {
            label: 'இன்னும் எளிமையாக விளக்கு',
            prompt: `"${lesson.detectedConcept}" கருத்தை மிக எளிய வார்த்தைகளில் விளக்கவும்.`,
          },
          {
            label: 'இது ஏன் நிகழ்கிறது?',
            prompt: `"${lesson.detectedConcept}" ஏன் இவ்வாறு செயல்படுகிறது?`,
          },
        ]
      : [
          {
            label: 'Explain this part',
            prompt: `Explain "${stepRef}" in this lesson clearly.`,
          },
          {
            label: 'Give another example',
            prompt: `Give another everyday example of ${lesson.detectedConcept}.`,
          },
          {
            label: 'Explain in simpler language',
            prompt: `Explain ${lesson.detectedConcept} in simpler language.`,
          },
          {
            label: 'Explain in Tamil',
            prompt: `Explain ${lesson.detectedConcept} in Tamil.`,
          },
          {
            label: 'Why does this happen?',
            prompt: `Why does ${lesson.detectedConcept} happen this way?`,
          },
        ];
  }, [lesson, activeStepIndex, isTamil]);

  const suggestedQuestions = useMemo(() => {
    if (!lesson) return [];
    return buildLessonSuggestedQuestions(lesson, isTamil);
  }, [lesson, isTamil]);

  const handleBackToLesson = () => {
    if (router.canGoBack()) {
      router.back();
    } else if (lesson) {
      router.replace(`/(learn)/lesson/${lesson.id}`);
    } else {
      router.replace('/');
    }
  };

  const handleAsk = async (rawQuestion: string) => {
    if (!lesson || isAnswering) return;
    const trimmed = rawQuestion.trim();

    const parsed = FollowUpRequestSchema.safeParse({
      lessonId: lesson.id,
      question: trimmed,
    });

    if (!parsed.success) {
      setError(
        isTamil
          ? '3 முதல் 500 எழுத்துக்களுக்குள் உங்கள் கேள்வியை உள்ளிடவும்.'
          : 'Please enter a question between 3 and 500 characters.'
      );
      return;
    }

    setError(null);
    setQuestionText('');
    setIsAnswering(true);

    try {
      const history = qnaList.map((item) => ({ question: item.question, answer: item.answer }));
      if (lesson.citations && lesson.citations.length > 0) {
        const docIds = Array.from(new Set(lesson.citations.map((c) => c.documentId)));
        const ragRes = await askDocumentQuestion({
          question: trimmed,
          scope: { mode: 'document', documentIds: docIds },
          language: lesson.language,
          classLevel: lesson.classLevel,
          board: lesson.board as 'cbse' | 'tn_state',
          history: history.slice(-4),
        });
        const srcSuffix =
          ragRes.answer.citations.length > 0
            ? `\n\nSources: ${ragRes.answer.citations
                .map((c) => `${c.documentTitle}${c.pageStart ? ` (p.${c.pageStart})` : ''}`)
                .join(' · ')}`
            : '';
        appendLessonQA(lesson.id, {
          id: `${Date.now()}`,
          question: trimmed,
          answer: `${ragRes.answer.directAnswer}${srcSuffix}`,
        });
      } else {
        const provider = new MockAIProvider();
        const response = await provider.answerQuestion(lesson, trimmed, history);

        appendLessonQA(lesson.id, {
          id: `${Date.now()}`,
          question: trimmed,
          answer: response.answer,
          relatedStepOrder: response.relatedStepOrder,
        });
      }
    } catch {
      appendLessonQA(lesson.id, {
        id: `${Date.now()}`,
        question: trimmed,
        answer: isTamil
          ? `"${lesson.detectedConcept}" பாடத்தின் படி 1-ஐ மீண்டும் பார்க்கவும்: ${lesson.bigIdea.summary}`
          : `Review Step 1 of "${lesson.detectedConcept}": ${lesson.bigIdea.summary}`,
        relatedStepOrder: 1,
      });
    } finally {
      setIsAnswering(false);
    }
  };

  if (!lesson) {
    return (
      <ScreenContainer edges={['bottom', 'left', 'right']} scrollable={false} contentContainerStyle={styles.centerWrap}>
        <View style={styles.emptyCard}>
          <Text style={[styles.emptyTitle, isTamil && styles.textTamil]}>
            {isTamil ? 'பாடச் சூழல் கிடைக்கவில்லை' : 'Lesson context not found'}
          </Text>
          <Text style={[styles.emptySub, isTamil && styles.textTamil]}>
            {isTamil
              ? 'சந்தேகம் கேட்பதற்கு முன் ஒரு பாடத்தைத் திறக்கவும்.'
              : 'Open a lesson first so Ask Vathi can answer questions using that lesson context.'}
          </Text>
          <TouchableOpacity style={styles.primaryBtn} onPress={handleBackToLesson}>
            <Text style={styles.primaryBtnText}>{isTamil ? 'திரும்பு' : 'Go Back'}</Text>
          </TouchableOpacity>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer
      edges={['bottom', 'left', 'right']}
      keyboardAware
      contentContainerStyle={styles.container}
    >
      {/* Active Lesson Context Pill */}
      <View style={styles.contextBanner}>
        <Text style={styles.contextTag}>
          {lesson.detectedSubject.toUpperCase()} ·{' '}
          {isTamil ? `வகுப்பு ${lesson.classLevel}` : `CLASS ${lesson.classLevel}`}
        </Text>
        <Text style={[styles.contextConcept, isTamil && styles.textTamil]} numberOfLines={2}>
          {lesson.detectedConcept}
        </Text>
        {lesson.citations && lesson.citations.length > 0 ? (
          <TouchableOpacity
            style={styles.switchDocScopeBtn}
            onPress={() =>
              router.push({
                pathname: '/(materials)/ask',
                params: { docId: lesson.citations![0].documentId, mode: 'document' },
              })
            }
          >
            <Text style={styles.switchDocScopeText}>
              {isTamil
                ? 'முழு பாடநூல் & அத்தியாயங்களிலிருந்து கேள் →'
                : 'Switch to Full Document & Chapter Scope →'}
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Honest Local Engine Notice */}
      <View style={styles.devNotice}>
        <Text style={[styles.devNoticeText, isTamil && styles.textTamil]}>
          {isTamil
            ? 'உள்ளமைந்த AI வாத்தி கற்றல் இயந்திரம்: தற்போதைய பாடத்தின் அடிப்படையில் விளக்கங்கள் தருகிறது. முக்கியத் தேர்வுகளுக்கு பாடப்புத்தகம் மற்றும் ஆசிரியரின் வழிகாட்டலையும் பார்க்கவும்.'
            : 'Local Teaching Engine · Explanations are generated from your active lesson context and should support—not replace—your textbook and teacher.'}
        </Text>
      </View>

      {/* Editorial Header */}
      <View style={styles.header}>
        <Text style={[styles.title, isTamil && styles.textTamil]}>
          {isTamil ? 'வாத்தியிடம் சந்தேகம் கேளுங்கள்' : 'Ask Vathi'}
        </Text>
        <Text style={[styles.subtitle, isTamil && styles.textTamil]}>
          {isTamil
            ? 'இந்தப் பாடத்தைப் பற்றிய உங்கள் கேள்வியைக் கேளுங்கள்.'
            : 'Ask a follow-up question about any step, formula, or example in this lesson.'}
        </Text>
      </View>

      {/* Question Input Card */}
      <View style={styles.inputCard}>
        <TextInput
          placeholder={
            isTamil
              ? 'உங்கள் கேள்வி அல்லது சந்தேகத்தை இங்கே எழுதுங்கள்...'
              : 'Type your question about this lesson...'
          }
          placeholderTextColor={Palette.textMuted}
          value={questionText}
          onChangeText={(txt) => {
            setQuestionText(txt);
            if (error) setError(null);
          }}
          style={[styles.textInput, isTamil && styles.textInputTamil]}
          multiline
          maxLength={500}
          textAlignVertical="top"
        />

        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.inputActions}>
          <Text style={styles.charCount}>{questionText.length} / 500</Text>
          <TouchableOpacity
            activeOpacity={0.8}
            disabled={!questionText.trim() || isAnswering}
            style={[
              styles.askButton,
              (!questionText.trim() || isAnswering) && styles.askButtonDisabled,
            ]}
            onPress={() => handleAsk(questionText)}
          >
            <Text style={styles.askButtonText}>
              {isAnswering
                ? isTamil
                  ? 'தயாராகிறது...'
                  : 'Preparing...'
                : isTamil
                ? 'கேள் →'
                : 'Ask question →'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Quick Clarification Actions */}
      <View style={styles.quickSection}>
        <Text style={styles.commonTag}>
          {isTamil ? 'விரைவு உதவிகள்' : 'QUICK CLARIFICATIONS'}
        </Text>
        <View style={styles.quickWrap}>
          {quickActions.map((qa, idx) => (
            <TouchableOpacity
              key={idx}
              style={styles.quickChip}
              activeOpacity={0.8}
              disabled={isAnswering}
              onPress={() => void handleAsk(qa.prompt)}
            >
              <Text style={styles.quickChipText}>{qa.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Lesson-Specific Suggested Questions */}
      <View style={styles.commonSection}>
        <Text style={styles.commonTag}>
          {isTamil ? 'இந்தப் பாடத்திற்கான பரிந்துரைக்கப்பட்ட கேள்விகள்' : 'SUGGESTED QUESTIONS FOR THIS LESSON'}
        </Text>
        <View style={styles.commonList}>
          {suggestedQuestions.map((q, idx) => (
            <TouchableOpacity
              key={idx}
              style={styles.commonItem}
              activeOpacity={0.75}
              disabled={isAnswering}
              onPress={() => handleAsk(q)}
            >
              <Text style={[styles.commonItemText, isTamil && styles.textTamil]}>
                “{q}”
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Lesson Q&A History */}
      <View style={styles.ledgerSection}>
        <Text style={styles.ledgerTag}>
          {isTamil ? 'விளக்கக் குறிப்புகள்' : 'LESSON Q&A HISTORY'}
        </Text>

        {qnaList.length === 0 ? (
          <View style={styles.noHistoryBox}>
            <Text style={[styles.noHistoryText, isTamil && styles.textTamil]}>
              {isTamil
                ? 'இதுவரை கேள்விகள் எதுவும் கேட்கப்படவில்லை. மேலே உள்ள கேள்விகளில் ஒன்றைத் தட்டவும் அல்லது உங்கள் சந்தேகத்தைத் தட்டச்சு செய்யவும்.'
                : 'No questions asked yet for this lesson. Tap a suggested question above or type your own doubt.'}
            </Text>
          </View>
        ) : (
          [...qnaList].reverse().map((item) => (
            <View key={item.id} style={styles.qaCard}>
              <View style={styles.questionBlock}>
                <Text style={styles.qLabel}>{isTamil ? 'கேள்வி' : 'QUESTION'}</Text>
                <Text style={[styles.questionText, isTamil && styles.textTamil]}>
                  {item.question}
                </Text>
              </View>

              <View style={styles.answerBlock}>
                <Text style={styles.aLabel}>
                  {isTamil ? 'வாத்தியின் விளக்கம்' : 'TEACHER EXPLANATION'}
                </Text>
                <FormattedText
                  text={item.answer}
                  style={[styles.answerText, isTamil && styles.textTamil]}
                />

                {item.relatedStepOrder &&
                item.relatedStepOrder >= 1 &&
                item.relatedStepOrder <= lesson.steps.length ? (
                  <TouchableOpacity
                    style={styles.stepJumpBtn}
                    onPress={() => {
                      setActiveStepIndex((item.relatedStepOrder || 1) - 1);
                      handleBackToLesson();
                    }}
                  >
                    <Text style={styles.stepJumpText}>
                      {isTamil
                        ? `பாடத்தின் படி ${item.relatedStepOrder}-க்குச் செல்லவும் →`
                        : `Review Step ${item.relatedStepOrder} in Lesson →`}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          ))
        )}
      </View>

      <TouchableOpacity style={styles.returnBtn} onPress={handleBackToLesson}>
        <Text style={styles.returnBtnText}>
          {isTamil ? '← பாடத்திற்குத் திரும்பு' : '← Back to Lesson'}
        </Text>
      </TouchableOpacity>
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
  primaryBtn: {
    backgroundColor: Palette.brandPrimary,
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: Radii.sm,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  container: {
    paddingTop: 10,
    paddingBottom: 48,
  },
  textTamil: {
    lineHeight: 24,
  },
  contextBanner: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.md,
    padding: 12,
    borderWidth: 1,
    borderColor: Palette.border,
    marginBottom: 10,
    gap: 4,
  },
  contextTag: {
    fontSize: 10,
    fontWeight: '800',
    color: Palette.brandPrimary,
    letterSpacing: 0.7,
  },
  contextConcept: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.textPrimary,
  },
  devNotice: {
    backgroundColor: Palette.surfaceSubtle,
    borderRadius: Radii.sm,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: Palette.border,
    marginBottom: 18,
  },
  devNoticeText: {
    fontSize: 11,
    color: Palette.textMuted,
    lineHeight: 16,
  },
  header: {
    marginBottom: 18,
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
  inputCard: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    padding: 14,
    borderWidth: 1.5,
    borderColor: Palette.borderStrong,
    marginBottom: 22,
  },
  textInput: {
    color: Palette.textPrimary,
    fontSize: 15,
    minHeight: 88,
    maxHeight: 180,
    lineHeight: 22,
  },
  textInputTamil: {
    lineHeight: 26,
  },
  errorBox: {
    backgroundColor: Palette.errorBg,
    borderColor: Palette.errorBorder,
    borderWidth: 1,
    borderRadius: Radii.sm,
    padding: 8,
    marginTop: 8,
  },
  errorText: {
    color: '#FCA5A5',
    fontSize: 12,
  },
  inputActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    paddingTop: 10,
  },
  charCount: {
    fontSize: 11,
    color: Palette.textMuted,
  },
  askButton: {
    backgroundColor: Palette.brandPrimary,
    paddingVertical: 10,
    paddingHorizontal: 16,
    minHeight: 42,
    justifyContent: 'center',
    borderRadius: Radii.sm,
  },
  askButtonDisabled: {
    backgroundColor: Palette.borderStrong,
    opacity: 0.6,
  },
  askButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  commonSection: {
    marginBottom: 24,
  },
  commonTag: {
    fontSize: 10,
    fontWeight: '800',
    color: Palette.textMuted,
    letterSpacing: 0.7,
    marginBottom: 10,
  },
  commonList: {
    gap: 8,
  },
  commonItem: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.md,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  commonItemText: {
    color: Palette.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
  ledgerSection: {
    gap: 12,
    marginBottom: 24,
  },
  ledgerTag: {
    fontSize: 10,
    fontWeight: '800',
    color: Palette.textMuted,
    letterSpacing: 0.8,
  },
  noHistoryBox: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.md,
    padding: 16,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  noHistoryText: {
    fontSize: 13,
    color: Palette.textSecondary,
    lineHeight: 20,
  },
  qaCard: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: 12,
  },
  questionBlock: {
    gap: 4,
  },
  qLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: Palette.brandPrimary,
    letterSpacing: 0.8,
  },
  questionText: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.textPrimary,
    lineHeight: 22,
  },
  answerBlock: {
    backgroundColor: Palette.surfaceSubtle,
    borderRadius: Radii.md,
    padding: 14,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: 8,
  },
  aLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: Palette.success,
    letterSpacing: 0.8,
  },
  answerText: {
    fontSize: 14,
    color: Palette.textSecondary,
    lineHeight: 22,
  },
  stepJumpBtn: {
    alignSelf: 'flex-start',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: Radii.sm,
    backgroundColor: Palette.surfaceElevated,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    marginTop: 2,
  },
  stepJumpText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.brandPrimary,
  },
  returnBtn: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    borderRadius: Radii.md,
    paddingVertical: 13,
    alignItems: 'center',
  },
  returnBtnText: {
    color: Palette.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  quickSection: {
    marginBottom: 18,
    gap: 8,
  },
  quickWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  quickChip: {
    backgroundColor: Palette.brandLight,
    borderWidth: 1,
    borderColor: Palette.brandPrimary,
    borderRadius: Radii.full,
    paddingVertical: 7,
    paddingHorizontal: 12,
  },
  quickChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#93C5FD',
  },
  switchDocScopeBtn: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
  },
  switchDocScopeText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Palette.success,
  },
});
