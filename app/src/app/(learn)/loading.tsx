import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { PipelineStageName } from '@ai-vathi/shared';
import { setCurrentLesson, useSession } from '../../stores/session';
import { recordLessonOpened } from '../../stores/library';
import { useI18n } from '../../hooks/useI18n';
import { executeTeachingPipeline } from '../../services/teachingService';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { Palette, Radii, Typography } from '../../theme/tokens';

function mapPipelineStageToStep(stage: PipelineStageName): number {
  switch (stage) {
    case 'INPUT_SANITIZATION':
    case 'SAFETY_VALIDATION':
    case 'CONTENT_CLASSIFICATION':
    case 'DOCUMENT_SCOPE':
      return 0;
    case 'RAG_RETRIEVAL':
    case 'EVIDENCE_VALIDATION':
    case 'CURRICULUM_CONTEXT':
    case 'STRATEGY_SELECTION':
    case 'TEACHING_PLAN':
      return 1;
    case 'LESSON_GENERATION':
      return 2;
    case 'EDUCATIONAL_VALIDATION':
    case 'QUIZ_GENERATION':
    case 'CITATION_VALIDATION':
    case 'DELIVERY':
      return 3;
  }
}

export default function LoadingLessonScreen() {
  const router = useRouter();
  const { pendingInput, isHydrated } = useSession();
  const { t, isTamil } = useI18n();

  const [currentStage, setCurrentStage] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [attemptCount, setAttemptCount] = useState(0);
  const hasStartedRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const stageLabels = [
    t.learn.loading.step1,
    t.learn.loading.step2,
    t.learn.loading.step3,
    t.learn.loading.step4,
  ];

  const runPipeline = useCallback(async () => {
    if (!pendingInput) {
      setErrorMessage(
        isTamil
          ? 'பாடத்தைத் தயாரிக்க உள்ளீட்டுத் தகவல் இல்லை. தயவுசெய்து மீண்டும் பாடப்பகுதியை உள்ளிடவும்.'
          : 'No textbook input was provided. Please enter a concept or question first.'
      );
      return;
    }

    setErrorMessage(null);
    setCurrentStage(0);

    try {
      // Allow the native Stack push animation into Loading to settle before replacing,
      // preventing Fabric SurfaceMountingManager addViewAt races on Android.
      const waitForTransition = new Promise<void>((resolve) => {
        setTimeout(resolve, 550);
      });

      const [execution] = await Promise.all([
        executeTeachingPipeline(pendingInput, (stage) => {
          if (isMountedRef.current) {
            setCurrentStage(mapPipelineStageToStep(stage));
          }
        }),
        waitForTransition,
      ]);

      if (!isMountedRef.current) return;
      setCurrentStage(3);
      setCurrentLesson(
        execution.lesson,
        execution.quiz,
        execution.plan,
        execution.diagnostics
      );
      recordLessonOpened(execution.lesson, execution.quiz, execution.plan);
      router.replace(`/(learn)/lesson/${execution.lesson.id}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMessage(
        msg || (isTamil ? 'பாடத்தைத் தயாரிப்பதில் பிழை ஏற்பட்டது.' : 'Failed to prepare the lesson.')
      );
    }
  }, [pendingInput, isTamil, router]);

  useEffect(() => {
    if (!isHydrated) return;
    if (hasStartedRef.current && attemptCount === 0) return;
    hasStartedRef.current = true;
    void runPipeline();
  }, [isHydrated, attemptCount, runPipeline]);

  return (
    <ScreenContainer
      edges={['top', 'bottom', 'left', 'right']}
      scrollable={false}
      contentContainerStyle={styles.container}
    >
      {errorMessage ? (
        <View style={styles.errorCard}>
          <Text style={styles.errorTag}>{isTamil ? 'தயாரிப்பு நிறுத்தப்பட்டது' : 'UNABLE TO PREPARE'}</Text>
          <Text style={[styles.errorHeadline, isTamil && styles.textTamil]}>
            {isTamil ? 'பாடத்தைத் தயாரிக்க முடியவில்லை' : 'Could not prepare this lesson'}
          </Text>
          <Text style={[styles.errorMessage, isTamil && styles.textTamil]}>{errorMessage}</Text>

          <View style={styles.errorActions}>
            {pendingInput ? (
              <TouchableOpacity
                style={styles.retryBtn}
                onPress={() => setAttemptCount((c) => c + 1)}
              >
                <Text style={styles.retryBtnText}>{t.common.retry}</Text>
              </TouchableOpacity>
            ) : null}

            <TouchableOpacity
              style={styles.backBtn}
              onPress={() => router.replace('/(learn)/input')}
            >
              <Text style={styles.backBtnText}>
                {isTamil ? 'பாட உள்ளீட்டிற்குத் திரும்பு' : 'Back to Teach Me'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <>
          <View style={styles.loaderWrap}>
            <ActivityIndicator size="small" color={Palette.brandPrimary} />
          </View>

          <Text style={[styles.headline, isTamil && styles.textTamil]}>
            {isTamil ? 'பாடம் தயாராகிறது' : 'Preparing your lesson'}
          </Text>
          <Text style={[styles.subtext, isTamil && styles.textTamil]}>
            {pendingInput?.documentScopeLabel
              ? isTamil
                ? `"${pendingInput.documentScopeLabel}" பாடநூலில் இருந்து ஆதாரங்களைத் தேடிப் பாடம் அமைக்கிறோம்...`
                : `Retrieving verified passages from "${pendingInput.documentScopeLabel}"...`
              : isTamil
              ? 'உங்கள் பாடப்பகுதியை எளிய படிகளாக அமைக்கிறோம்...'
              : 'Structuring your textbook content into clear pedagogical steps...'}
          </Text>

          <View style={styles.stagesList}>
            {stageLabels.map((title, idx) => {
              const isCompleted = idx < currentStage;
              const isCurrent = idx === currentStage;

              return (
                <View
                  key={idx}
                  style={[
                    styles.stageItem,
                    isCurrent && styles.stageItemCurrent,
                    isCompleted && styles.stageItemCompleted,
                  ]}
                >
                  <Text
                    style={[
                      styles.stageNumber,
                      isCurrent && styles.stageNumberCurrent,
                      isCompleted && styles.stageNumberCompleted,
                    ]}
                  >
                    {isCompleted ? '✓' : `0${idx + 1}`}
                  </Text>
                  <Text
                    style={[
                      styles.stageTitle,
                      isCurrent && styles.stageTitleCurrent,
                      isCompleted && styles.stageTitleCompleted,
                      isTamil && styles.textTamil,
                    ]}
                  >
                    {title}
                  </Text>
                </View>
              );
            })}
          </View>
        </>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 22,
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: 520,
    alignSelf: 'center',
    width: '100%',
  },
  loaderWrap: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: Palette.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  headline: {
    fontSize: Typography.h2.fontSize,
    lineHeight: Typography.h2.lineHeight,
    fontWeight: Typography.h2.fontWeight,
    color: Palette.textPrimary,
    marginBottom: 6,
    textAlign: 'center',
  },
  subtext: {
    fontSize: 14,
    color: Palette.textSecondary,
    marginBottom: 26,
    textAlign: 'center',
    lineHeight: 20,
  },
  textTamil: {
    lineHeight: 24,
  },
  stagesList: {
    width: '100%',
    gap: 10,
  },
  stageItem: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.md,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: Palette.border,
    opacity: 0.48,
  },
  stageItemCurrent: {
    opacity: 1,
    borderColor: Palette.brandPrimary,
    backgroundColor: Palette.surfaceElevated,
  },
  stageItemCompleted: {
    opacity: 0.85,
    borderColor: Palette.borderStrong,
  },
  stageNumber: {
    fontSize: 11,
    fontWeight: '800',
    color: Palette.textMuted,
    width: 22,
  },
  stageNumberCurrent: {
    color: Palette.brandPrimary,
  },
  stageNumberCompleted: {
    color: Palette.success,
  },
  stageTitle: {
    color: Palette.textSecondary,
    fontSize: 13,
    fontWeight: '500',
    flex: 1,
  },
  stageTitleCurrent: {
    color: Palette.textPrimary,
    fontWeight: '600',
  },
  stageTitleCompleted: {
    color: Palette.textSecondary,
  },
  errorCard: {
    width: '100%',
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.errorBorder,
    padding: 20,
    gap: 10,
  },
  errorTag: {
    fontSize: 10,
    fontWeight: '800',
    color: Palette.error,
    letterSpacing: 0.8,
  },
  errorHeadline: {
    fontSize: 18,
    fontWeight: '700',
    color: Palette.textPrimary,
  },
  errorMessage: {
    fontSize: 14,
    color: Palette.textSecondary,
    lineHeight: 21,
  },
  errorActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 8,
  },
  retryBtn: {
    backgroundColor: Palette.brandPrimary,
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: Radii.sm,
  },
  retryBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  backBtn: {
    backgroundColor: Palette.surfaceElevated,
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
  },
  backBtnText: {
    color: Palette.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
});
