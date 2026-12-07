import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  DocumentChapter,
  ProcessingJob,
  StudyDocument,
  SUPPORTED_BOARDS,
  ValidClassLevel,
} from '@ai-vathi/shared';
import { useDocuments } from '../../stores/documents';
import { setCurrentLesson, setPendingInput } from '../../stores/session';
import { usePreferences } from '../../stores/preferences';
import { useI18n } from '../../hooks/useI18n';
import { generateGroundedLesson, generateGroundedQuiz, getDocumentDetail } from '../../services/apiClient';
import { Palette, Radii, Typography } from '../../theme/tokens';
import { getSubjectAccentColor } from '../../theme/subjectColors';
import { getSubjectDisplayName } from '../../utils/learningHelpers';
import { ScreenContainer } from '../../components/common/ScreenContainer';

export default function DocumentDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { preferences } = usePreferences();
  const {
    savedDocumentIds,
    markDocumentOpened,
    toggleDocumentSaved,
    retryStudyDocument,
    deleteStudyDocument,
  } = useDocuments();
  const { isTamil } = useI18n();

  const [document, setDocument] = useState<StudyDocument | null>(null);
  const [chapters, setChapters] = useState<DocumentChapter[]>([]);
  const [job, setJob] = useState<ProcessingJob | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const loadDetail = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setReloadTick((t) => t + 1);
  }, []);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    void getDocumentDetail(id)
      .then((detail) => {
        if (cancelled) return;
        setDocument(detail.document);
        setChapters(detail.chapters || []);
        setJob(detail.job);
        setError(null);
        markDocumentOpened(id);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Failed to load document.');
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, reloadTick, markDocumentOpened]);

  useEffect(() => {
    if (!document || document.status === 'completed' || document.status === 'failed') return;
    const timer = setTimeout(() => {
      setReloadTick((t) => t + 1);
    }, 1200);
    return () => clearTimeout(timer);
  }, [document]);

  const handleLaunchLesson = (chapter?: DocumentChapter) => {
    if (!document) return;
    const lang = preferences.language ?? 'en';
    const scopeTitle = chapter ? `${document.title} (${chapter.title})` : document.title;
    setPendingInput({
      text: chapter
        ? `Teach and explain ${chapter.title} from ${document.title}.`
        : `Teach and explain the core concepts covered in ${document.title}.`,
      classLevel: document.classLevel as ValidClassLevel,
      board: document.board,
      language: lang,
      documentScope: {
        mode: chapter ? 'chapter' : 'document',
        documentIds: [document.id],
        chapterId: chapter?.id,
        subject: document.subject,
        classLevel: document.classLevel,
        board: document.board,
      },
      documentScopeLabel: scopeTitle,
    });
    router.push('/(learn)/loading');
  };

  const handleLaunchQuiz = async (chapter?: DocumentChapter) => {
    if (!document || isGeneratingQuiz) return;
    const key = chapter?.id || 'full';
    setIsGeneratingQuiz(key);
    setError(null);
    try {
      const lang = preferences.language ?? 'en';
      const scope = {
        mode: (chapter ? 'chapter' : 'document') as 'chapter' | 'document',
        documentIds: [document.id],
        chapterId: chapter?.id,
        subject: document.subject,
        classLevel: document.classLevel,
        board: document.board,
      };
      const topicPrompt = chapter ? chapter.title : document.title;
      const [{ execution }, { quiz }] = await Promise.all([
        generateGroundedLesson({
          question: `Key concepts of ${topicPrompt}`,
          scope,
          language: lang,
          classLevel: document.classLevel,
          board: document.board,
        }),
        generateGroundedQuiz({
          scope,
          topic: topicPrompt,
          language: lang,
          classLevel: document.classLevel,
          board: document.board,
          questionCount: 4,
        }),
      ]);

      const alignedQuiz = { ...quiz, lessonId: execution.lesson.id };
      setCurrentLesson(execution.lesson, alignedQuiz, execution.plan, execution.diagnostics);
      router.push(`/(learn)/quiz/${execution.lesson.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not build chapter quiz.');
    } finally {
      setIsGeneratingQuiz(null);
    }
  };

  const handleDelete = () => {
    if (!document) return;
    Alert.alert(
      isTamil ? 'பாடநூலை நீக்கவா?' : 'Delete Study Material?',
      isTamil
        ? `"${document.title}" நிரந்தரமாக நீக்கப்படும்.`
        : `Delete "${document.title}" and all extracted pages/chunks?`,
      [
        { text: isTamil ? 'ரத்து' : 'Cancel', style: 'cancel' },
        {
          text: isTamil ? 'நீக்கு' : 'Delete',
          style: 'destructive',
          onPress: () => {
            void deleteStudyDocument(document.id).then(() => router.replace('/(tabs)/materials'));
          },
        },
      ]
    );
  };

  if (isLoading && !document) {
    return (
      <ScreenContainer edges={['bottom', 'left', 'right']} scrollable={false} contentContainerStyle={styles.center}>
        <ActivityIndicator size="large" color={Palette.brandPrimary} />
      </ScreenContainer>
    );
  }

  if (!document) {
    return (
      <ScreenContainer edges={['bottom', 'left', 'right']} contentContainerStyle={styles.container}>
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error || 'Document not found.'}</Text>
          <TouchableOpacity style={styles.primaryBtn} onPress={() => router.back()}>
            <Text style={styles.primaryBtnText}>{isTamil ? 'திரும்பு' : 'Go Back'}</Text>
          </TouchableOpacity>
        </View>
      </ScreenContainer>
    );
  }

  const accent = getSubjectAccentColor(document.subject);
  const boardShort =
    SUPPORTED_BOARDS.find((b) => b.id === document.board)?.shortName ?? document.board.toUpperCase();
  const isSaved = savedDocumentIds.includes(document.id);

  return (
    <ScreenContainer edges={['bottom', 'left', 'right']} contentContainerStyle={styles.container}>
      {/* Document Header Card */}
      <View style={styles.heroCard}>
        <View style={styles.heroTopRow}>
          <Text style={[styles.metaTag, { color: accent }]}>
            {document.documentType.toUpperCase()} · {getSubjectDisplayName(document.subject, isTamil).toUpperCase()} ·{' '}
            {isTamil ? `வகுப்பு ${document.classLevel}` : `CLASS ${document.classLevel}`} · {boardShort}
          </Text>
          <View style={styles.topIconRow}>
            <TouchableOpacity onPress={() => void toggleDocumentSaved(document.id)} hitSlop={8}>
              <Ionicons
                name={isSaved ? 'bookmark' : 'bookmark-outline'}
                size={20}
                color={isSaved ? '#60A5FA' : Palette.textMuted}
              />
            </TouchableOpacity>
            <TouchableOpacity onPress={handleDelete} hitSlop={8}>
              <Ionicons name="trash-outline" size={20} color={Palette.textMuted} />
            </TouchableOpacity>
          </View>
        </View>

        <Text style={[styles.docTitle, isTamil && styles.textTamil]}>{document.title}</Text>
        <Text style={styles.docSub}>
          {document.originalFilename}
          {document.pageCount !== null ? ` · ${document.pageCount} ${isTamil ? 'பக்கங்கள்' : 'pages'}` : ''}
          {document.chunkCount > 0 ? ` · ${document.chunkCount} chunks` : ''}
        </Text>

        {document.warnings.length > 0 ? (
          <View style={styles.warnBanner}>
            <Ionicons name="warning-outline" size={16} color={Palette.warning} />
            <Text style={styles.warnBannerText}>{document.warnings[0]}</Text>
          </View>
        ) : null}

        {document.status === 'failed' ? (
          <View style={styles.warnBanner}>
            <Text style={styles.warnBannerText}>
              {document.errorMessage || 'Document processing failed.'}
            </Text>
            <TouchableOpacity
              style={styles.smallActionBtn}
              onPress={() => void retryStudyDocument(document.id).then(() => loadDetail())}
            >
              <Text style={styles.smallActionText}>{isTamil ? 'மீண்டும் முயற்சி' : 'Retry'}</Text>
            </TouchableOpacity>
          </View>
        ) : document.status !== 'completed' ? (
          <View style={styles.processingBox}>
            <ActivityIndicator size="small" color="#60A5FA" />
            <Text style={styles.processingText}>
              {job?.lastError || `${document.status} (${document.progressPct}%)`}
            </Text>
          </View>
        ) : null}
      </View>

      {error ? (
        <View style={styles.warnBanner}>
          <Text style={styles.warnBannerText}>{error}</Text>
        </View>
      ) : null}

      {/* Primary Whole-Document Actions */}
      {document.status === 'completed' ? (
        <View style={styles.actionsSection}>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => router.push(`/(materials)/reader/${document.id}`)}
          >
            <Ionicons name="book-outline" size={18} color="#FFFFFF" />
            <Text style={styles.primaryBtnText}>
              {isTamil ? 'ஆவண வாசிப்பானைத் திற' : 'Open Document Reader'}
            </Text>
          </TouchableOpacity>

          <View style={styles.secondaryRow}>
            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={() =>
                router.push({
                  pathname: '/(materials)/ask',
                  params: { docId: document.id, mode: 'document' },
                })
              }
            >
              <Ionicons name="chatbubble-ellipses-outline" size={16} color="#93C5FD" />
              <Text style={styles.secondaryBtnText}>
                {isTamil ? 'வாத்தியிடம் கேள்' : 'Ask Vathi'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={() => handleLaunchLesson(undefined)}
            >
              <Ionicons name="school-outline" size={16} color="#93C5FD" />
              <Text style={styles.secondaryBtnText}>
                {isTamil ? 'பாடம் உருவாக்கு' : 'Teach Lesson'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryBtn}
              disabled={Boolean(isGeneratingQuiz)}
              onPress={() => void handleLaunchQuiz(undefined)}
            >
              {isGeneratingQuiz === 'full' ? (
                <ActivityIndicator size="small" color="#93C5FD" />
              ) : (
                <Ionicons name="checkmark-done-outline" size={16} color="#93C5FD" />
              )}
              <Text style={styles.secondaryBtnText}>{isTamil ? 'வினாடி வினா' : 'Quiz'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      {/* Chapters Section */}
      {document.status === 'completed' ? (
        <View style={styles.chaptersSection}>
          <Text style={styles.sectionLabel}>
            {isTamil ? `அத்தியாயங்கள் (${chapters.length})` : `CHAPTERS & SECTIONS (${chapters.length})`}
          </Text>
          {chapters.length === 0 ? (
            <View style={styles.emptyChapterCard}>
              <Text style={styles.emptyChapterText}>
                {isTamil
                  ? 'தனி அத்தியாயத் தலைப்புகள் கண்டறியப்படவில்லை — முழு ஆவணத்திலிருந்தும் படிக்கலாம் & கேள்விகள் கேட்கலாம்.'
                  : 'No distinct chapter headings detected. You can read and ask across the entire material above.'}
              </Text>
            </View>
          ) : (
            chapters.map((ch) => (
              <View key={ch.id} style={styles.chapterCard}>
                <View style={styles.chapterHeader}>
                  <Text style={[styles.chapterTitle, isTamil && styles.textTamil]}>{ch.title}</Text>
                  {ch.pageStart !== null ? (
                    <Text style={styles.chapterPages}>
                      {isTamil
                        ? `ப. ${ch.pageStart}${ch.pageEnd && ch.pageEnd !== ch.pageStart ? `–${ch.pageEnd}` : ''}`
                        : `p.${ch.pageStart}${ch.pageEnd && ch.pageEnd !== ch.pageStart ? `–${ch.pageEnd}` : ''}`}
                    </Text>
                  ) : null}
                </View>

                <View style={styles.chapterBtns}>
                  <TouchableOpacity
                    style={styles.chapterPill}
                    onPress={() =>
                      router.push({
                        pathname: '/(materials)/reader/[id]',
                        params: {
                          id: document.id,
                          page: ch.pageStart !== null ? String(ch.pageStart) : '1',
                        },
                      })
                    }
                  >
                    <Text style={styles.chapterPillText}>{isTamil ? 'படி' : 'Read'}</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.chapterPill}
                    onPress={() =>
                      router.push({
                        pathname: '/(materials)/ask',
                        params: {
                          docId: document.id,
                          chapterId: ch.id,
                          chapterTitle: ch.title,
                          mode: 'chapter',
                        },
                      })
                    }
                  >
                    <Text style={styles.chapterPillText}>{isTamil ? 'கேள்' : 'Ask'}</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.chapterPill}
                    onPress={() => handleLaunchLesson(ch)}
                  >
                    <Text style={styles.chapterPillText}>{isTamil ? 'பாடம்' : 'Lesson'}</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.chapterPill}
                    disabled={Boolean(isGeneratingQuiz)}
                    onPress={() => void handleLaunchQuiz(ch)}
                  >
                    <Text style={styles.chapterPillText}>
                      {isGeneratingQuiz === ch.id ? '...' : isTamil ? 'தேர்வு' : 'Quiz'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </View>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  container: { paddingTop: 10, paddingBottom: 40, gap: 16 },
  heroCard: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    borderRadius: Radii.lg,
    padding: 16,
    gap: 8,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  metaTag: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.7, flex: 1 },
  topIconRow: { flexDirection: 'row', gap: 14 },
  docTitle: { fontSize: Typography.h2.fontSize, fontWeight: '700', color: Palette.textPrimary },
  docSub: { fontSize: 12.5, color: Palette.textMuted },
  textTamil: { lineHeight: 24 },
  warnBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Palette.warningBg,
    borderWidth: 1,
    borderColor: Palette.warningBorder,
    borderRadius: Radii.md,
    padding: 10,
    marginTop: 4,
  },
  warnBannerText: { flex: 1, color: '#FDE68A', fontSize: 12.5, lineHeight: 18 },
  smallActionBtn: {
    backgroundColor: Palette.brandPrimary,
    borderRadius: Radii.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  smallActionText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
  processingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  processingText: { color: '#93C5FD', fontSize: 13, fontWeight: '600' },
  actionsSection: { gap: 10 },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Palette.brandPrimary,
    borderRadius: Radii.md,
    paddingVertical: 14,
  },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  secondaryRow: { flexDirection: 'row', gap: 8 },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    borderRadius: Radii.md,
    paddingVertical: 11,
    paddingHorizontal: 6,
  },
  secondaryBtnText: { color: '#93C5FD', fontWeight: '700', fontSize: 12.5 },
  chaptersSection: { gap: 10 },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: Palette.textMuted,
    letterSpacing: 0.7,
  },
  emptyChapterCard: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    padding: 14,
  },
  emptyChapterText: { fontSize: 13, color: Palette.textSecondary, lineHeight: 19 },
  chapterCard: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    padding: 14,
    gap: 10,
  },
  chapterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  chapterTitle: { flex: 1, fontSize: 14.5, fontWeight: '700', color: Palette.textPrimary },
  chapterPages: { fontSize: 12, fontWeight: '700', color: '#60A5FA' },
  chapterBtns: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chapterPill: {
    backgroundColor: Palette.surfaceSubtle,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    borderRadius: Radii.sm,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chapterPillText: { color: '#93C5FD', fontWeight: '700', fontSize: 12 },
  errorBox: { gap: 12, padding: 16 },
  errorText: { color: '#FCA5A5', fontSize: 14 },
});

