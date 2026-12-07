import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  AskScope,
  AskScopeMode,
  DocumentChapter,
  SUPPORTED_SUBJECTS,
  ValidSubjectId,
} from '@ai-vathi/shared';
import { usePreferences } from '../../stores/preferences';
import { useDocuments } from '../../stores/documents';
import { useI18n } from '../../hooks/useI18n';
import {
  askDocumentQuestion,
  getDocumentDetail,
} from '../../services/apiClient';
import { Palette, Radii } from '../../theme/tokens';
import { getSubjectDisplayName } from '../../utils/learningHelpers';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { FormattedText } from '../../components/common/FormattedText';

function createTurnId(): string {
  return `turn-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function ScopedAskVathiScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    docId?: string;
    docIds?: string;
    chapterId?: string;
    chapterTitle?: string;
    pageHint?: string;
    mode?: AskScopeMode;
  }>();

  const { preferences } = usePreferences();
  const { documents, qaByScopeKey, appendDocumentQaTurn, serverHealth } = useDocuments();
  const { isTamil } = useI18n();

  const readyDocs = useMemo(
    () => documents.filter((d) => d.status === 'completed'),
    [documents]
  );

  const initialDocIds = useMemo(() => {
    if (params.docIds) {
      return params.docIds.split(',').map((s) => s.trim()).filter(Boolean);
    }
    if (params.docId) return [params.docId];
    return readyDocs[0] ? [readyDocs[0].id] : [];
  }, [params.docIds, params.docId, readyDocs]);

  const [scopeMode, setScopeMode] = useState<AskScopeMode>(
    params.mode ||
      (params.chapterId
        ? 'chapter'
        : params.docIds
        ? 'selected_documents'
        : initialDocIds.length > 0
        ? 'document'
        : 'subject_documents')
  );
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>(initialDocIds);
  const [selectedChapterId, setSelectedChapterId] = useState<string | undefined>(params.chapterId);
  const [selectedSubject, setSelectedSubject] = useState<ValidSubjectId>(
    (readyDocs.find((d) => d.id === initialDocIds[0])?.subject as ValidSubjectId) || 'physics'
  );
  const [chapters, setChapters] = useState<DocumentChapter[]>([]);
  const [questionText, setQuestionText] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<string | undefined>(undefined);

  const effectiveDocIds = useMemo(() => {
    if (selectedDocIds.length > 0) return selectedDocIds;
    return readyDocs[0] ? [readyDocs[0].id] : [];
  }, [selectedDocIds, readyDocs]);

  const primaryDocId = effectiveDocIds[0];

  useEffect(() => {
    if (!primaryDocId) {
      return;
    }
    let cancelled = false;
    void getDocumentDetail(primaryDocId)
      .then((res) => {
        if (!cancelled) {
          setChapters(res.chapters || []);
        }
      })
      .catch(() => {
        if (!cancelled) setChapters([]);
      });
    return () => {
      cancelled = true;
    };
  }, [primaryDocId]);

  const visibleChapters = useMemo(
    () => (primaryDocId ? chapters : []),
    [primaryDocId, chapters]
  );

  const activeScope: AskScope = useMemo(() => {
    if (scopeMode === 'chapter') {
      return {
        mode: 'chapter',
        documentIds: primaryDocId ? [primaryDocId] : [],
        chapterId: selectedChapterId,
      };
    }
    if (scopeMode === 'selected_documents') {
      return {
        mode: 'selected_documents',
        documentIds: effectiveDocIds,
      };
    }
    if (scopeMode === 'subject_documents') {
      return {
        mode: 'subject_documents',
        subject: selectedSubject,
        classLevel: preferences.classLevel ?? undefined,
      };
    }
    if (scopeMode === 'general') {
      return { mode: 'general' };
    }
    return {
      mode: 'document',
      documentIds: primaryDocId ? [primaryDocId] : [],
    };
  }, [scopeMode, primaryDocId, selectedChapterId, effectiveDocIds, selectedSubject, preferences.classLevel]);

  const scopeKey = useMemo(() => JSON.stringify(activeScope), [activeScope]);
  const turns = qaByScopeKey[scopeKey] || [];

  const activeScopeSummary = useMemo(() => {
    if (scopeMode === 'general') {
      return isTamil ? 'பொதுப் பாடத்திட்ட விளக்கம் (ஆவணம் அல்ல)' : 'General Concept Help (No Document)';
    }
    if (scopeMode === 'subject_documents') {
      return `${getSubjectDisplayName(selectedSubject, isTamil)} · ${isTamil ? 'பாடத்தின் அனைத்து நூல்கள்' : 'All Uploaded Docs'}`;
    }
    if (scopeMode === 'selected_documents') {
      return isTamil
        ? `${selectedDocIds.length} தேர்ந்தெடுக்கப்பட்ட பாடநூல்கள்`
        : `${selectedDocIds.length} Selected Study Materials`;
    }
    const doc = readyDocs.find((d) => d.id === primaryDocId);
    const ch = visibleChapters.find((c) => c.id === selectedChapterId);
    if (scopeMode === 'chapter') {
      return `${doc?.title || 'Document'} · ${ch?.title || params.chapterTitle || 'Chapter'}`;
    }
    return doc?.title || (isTamil ? 'தேர்ந்தெடுத்த பாடநூல்' : 'Selected Document');
  }, [
    scopeMode,
    selectedSubject,
    selectedDocIds.length,
    readyDocs,
    primaryDocId,
    visibleChapters,
    selectedChapterId,
    params.chapterTitle,
    isTamil,
  ]);

  const starterQuestions = useMemo(() => {
    const out: string[] = [];
    if (params.pageHint) {
      out.push(
        isTamil
          ? `பக்கம் ${params.pageHint}-ல் உள்ள முக்கியக் கருத்தை விளக்குக`
          : `Explain what is covered on page ${params.pageHint}`
      );
    }
    out.push(
      isTamil
        ? 'இந்தப் பகுதியின் முக்கியக் கருத்துகளை எளிய தமிழில் விளக்குக'
        : 'Summarize the main concepts and important definitions clearly'
    );
    out.push(
      isTamil
        ? 'இதில் உள்ள சமன்பாடுகள் அல்லது உதாரணங்கள் என்ன?'
        : 'What formulas or examples are mentioned in this material?'
    );
    return out;
  }, [params.pageHint, isTamil]);

  const handleSubmitQuestion = async (rawText: string) => {
    const q = rawText.trim();
    if (q.length < 3 || isAsking) return;

    if (
      (scopeMode === 'document' || scopeMode === 'chapter' || scopeMode === 'selected_documents') &&
      (activeScope.documentIds?.length ?? 0) === 0
    ) {
      setError(
        isTamil
          ? 'முதலில் தயாரான ஒரு பாடநூலைத் தேர்ந்தெடுக்கவும்.'
          : 'Please upload or select a completed study material first.'
      );
      return;
    }

    setError(null);
    setQuestionText('');
    setIsAsking(true);

    try {
      const history = turns.slice(-4).map((t) => ({
        question: t.question,
        answer: t.answer.directAnswer,
      }));
      const res = await askDocumentQuestion({
        question: q,
        scope: activeScope,
        language: preferences.language ?? 'en',
        classLevel: preferences.classLevel ?? 10,
        board: preferences.boardId ?? 'cbse',
        conversationId,
        history,
      });

      setConversationId(res.conversationId);
      appendDocumentQaTurn(scopeKey, {
        id: createTurnId(),
        question: q,
        answer: res.answer,
        createdAt: new Date().toISOString(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not answer question right now.');
    } finally {
      setIsAsking(false);
    }
  };

  return (
    <ScreenContainer
      edges={['bottom', 'left', 'right']}
      keyboardAware
      contentContainerStyle={styles.container}
    >
      {/* Active Scope Banner & Switcher */}
      <View style={styles.scopeCard}>
        <Text style={styles.scopeHeaderTag}>
          {isTamil ? 'ஆதார வரம்பு (SCOPE)' : 'ANSWER SCOPE'}
        </Text>
        <Text style={[styles.scopeActiveTitle, isTamil && styles.textTamil]} numberOfLines={2}>
          {activeScopeSummary}
        </Text>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.modeRow}>
          {[
            { id: 'document' as AskScopeMode, label: isTamil ? 'ஒரே நூல்' : 'Document' },
            { id: 'chapter' as AskScopeMode, label: isTamil ? 'அத்தியாயம்' : 'Chapter' },
            { id: 'selected_documents' as AskScopeMode, label: isTamil ? 'பல நூல்கள்' : 'Multi-Doc' },
            { id: 'subject_documents' as AskScopeMode, label: isTamil ? 'பாடம்' : 'Subject' },
            { id: 'general' as AskScopeMode, label: isTamil ? 'பொது உதவி' : 'General' },
          ].map((m) => {
            const active = scopeMode === m.id;
            return (
              <TouchableOpacity
                key={m.id}
                style={[styles.modePill, active && styles.modePillActive]}
                onPress={() => setScopeMode(m.id)}
              >
                <Text style={[styles.modePillText, active && styles.modePillTextActive]}>
                  {m.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Sub-picker depending on scope */}
        {scopeMode === 'document' || scopeMode === 'chapter' ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.subRow}>
            {readyDocs.map((d) => {
              const active = d.id === primaryDocId;
              return (
                <TouchableOpacity
                  key={d.id}
                  style={[styles.subPill, active && styles.subPillActive]}
                  onPress={() => {
                    setSelectedDocIds([d.id]);
                    setSelectedChapterId(undefined);
                  }}
                >
                  <Text style={[styles.subPillText, active && styles.subPillTextActive]} numberOfLines={1}>
                    {d.title}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        ) : null}

        {scopeMode === 'chapter' && visibleChapters.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.subRow}>
            {visibleChapters.map((ch) => {
              const active = ch.id === selectedChapterId;
              return (
                <TouchableOpacity
                  key={ch.id}
                  style={[styles.subPill, active && styles.subPillActive]}
                  onPress={() => setSelectedChapterId(ch.id)}
                >
                  <Text style={[styles.subPillText, active && styles.subPillTextActive]} numberOfLines={1}>
                    {ch.title}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        ) : null}

        {scopeMode === 'selected_documents' ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.subRow}>
            {readyDocs.map((d) => {
              const active = selectedDocIds.includes(d.id);
              return (
                <TouchableOpacity
                  key={d.id}
                  style={[styles.subPill, active && styles.subPillActive]}
                  onPress={() =>
                    setSelectedDocIds((prev) =>
                      prev.includes(d.id) ? prev.filter((id) => id !== d.id) : [...prev, d.id]
                    )
                  }
                >
                  <Text style={[styles.subPillText, active && styles.subPillTextActive]} numberOfLines={1}>
                    {active ? '✓ ' : ''}
                    {d.title}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        ) : null}

        {scopeMode === 'subject_documents' ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.subRow}>
            {SUPPORTED_SUBJECTS.map((s) => {
              const active = selectedSubject === s.id;
              return (
                <TouchableOpacity
                  key={s.id}
                  style={[styles.subPill, active && styles.subPillActive]}
                  onPress={() => setSelectedSubject(s.id as ValidSubjectId)}
                >
                  <Text style={[styles.subPillText, active && styles.subPillTextActive]}>
                    {getSubjectDisplayName(s.id as ValidSubjectId, isTamil)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        ) : null}
      </View>

      {serverHealth && !serverHealth.geminiConfigured ? (
        <View style={styles.noticeBox}>
          <Ionicons name="information-circle-outline" size={16} color="#93C5FD" />
          <Text style={styles.noticeText}>
            {isTamil
              ? 'உள்ளூர் பாடநூல் ஆதாரத் தேடல் இயங்குகிறது (முழு AI தொகுப்பிற்கு சேவையகத்தில் GEMINI_API_KEY தேவை).'
              : 'Development Retrieval Mode: showing verbatim textbook evidence matching your query (set GEMINI_API_KEY on server for full AI teaching synthesis).'}
          </Text>
        </View>
      ) : null}

      {/* Conversation Turns */}
      <View style={styles.thread}>
        {turns.length === 0 ? (
          <View style={styles.starterBox}>
            <Text style={styles.starterLabel}>
              {isTamil ? 'பரிந்துரைக்கப்படும் கேள்விகள்' : 'TRY ASKING'}
            </Text>
            {starterQuestions.map((q) => (
              <TouchableOpacity
                key={q}
                style={styles.starterChip}
                onPress={() => void handleSubmitQuestion(q)}
              >
                <Text style={[styles.starterChipText, isTamil && styles.textTamil]}>{q}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          turns.map((turn) => {
            const ans = turn.answer;
            return (
              <View key={turn.id} style={styles.turnBlock}>
                <View style={styles.questionBubble}>
                  <Text style={styles.questionBubbleText}>{turn.question}</Text>
                </View>

                {ans.notFoundInDocument ? (
                  <View style={styles.notFoundCard}>
                    <View style={styles.notFoundHeader}>
                      <Ionicons name="search-outline" size={17} color={Palette.warning} />
                      <Text style={styles.notFoundTag}>
                        {isTamil ? 'தேர்ந்தெடுத்த பகுதியில் கிடைக்கவில்லை' : 'NOT FOUND IN SELECTED MATERIAL'}
                      </Text>
                    </View>
                    <FormattedText
                      text={ans.directAnswer}
                      style={[styles.bodyText, isTamil && styles.textTamil]}
                    />
                    <Text style={styles.subExplainText}>{ans.simpleExplanation}</Text>
                    <TouchableOpacity
                      style={styles.widenBtn}
                      onPress={() => setScopeMode('subject_documents')}
                    >
                      <Text style={styles.widenBtnText}>
                        {isTamil ? 'பாடத்தின் அனைத்து நூல்களிலும் தேடு →' : 'Search across all subject materials →'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.answerCard}>
                    <Text style={styles.sectionTag}>{isTamil ? 'நேரடி பதில்' : 'DIRECT ANSWER'}</Text>
                    <FormattedText
                      text={ans.directAnswer}
                      style={[styles.bodyText, isTamil && styles.textTamil]}
                    />

                    {ans.simpleExplanation ? (
                      <View style={styles.subBlock}>
                        <Text style={styles.sectionTag}>
                          {isTamil ? 'எளிய விளக்கம்' : 'SIMPLE EXPLANATION'}
                        </Text>
                        <Text style={[styles.subExplainText, isTamil && styles.textTamil]}>
                          {ans.simpleExplanation}
                        </Text>
                      </View>
                    ) : null}

                    {ans.importantPoints.length > 0 ? (
                      <View style={styles.subBlock}>
                        <Text style={styles.sectionTag}>
                          {isTamil ? 'முக்கியப் புள்ளிகள்' : 'IMPORTANT POINTS'}
                        </Text>
                        {ans.importantPoints.map((pt, i) => (
                          <Text key={i} style={[styles.bulletText, isTamil && styles.textTamil]}>
                            • {pt}
                          </Text>
                        ))}
                      </View>
                    ) : null}

                    {ans.example ? (
                      <View style={styles.subBlock}>
                        <Text style={styles.sectionTag}>{isTamil ? 'உதாரணம்' : 'EXAMPLE'}</Text>
                        <Text style={[styles.subExplainText, isTamil && styles.textTamil]}>
                          {ans.example}
                        </Text>
                      </View>
                    ) : null}

                    {ans.additionalExplanation ? (
                      <View style={styles.extraBadgeBox}>
                        <Text style={styles.extraBadgeTag}>
                          {isTamil ? 'கூடுதல் பொது விளக்கம் (ஆவணத்திற்கு வெளியே)' : 'ADDITIONAL EXPLANATION'}
                        </Text>
                        <Text style={[styles.subExplainText, isTamil && styles.textTamil]}>
                          {ans.additionalExplanation}
                        </Text>
                      </View>
                    ) : null}

                    {/* Verified Source Citations */}
                    {ans.citations.length > 0 ? (
                      <View style={styles.citationsBox}>
                        <Text style={styles.sectionTag}>
                          {isTamil ? `சரிபார்க்கப்பட்ட ஆதாரங்கள் (${ans.citations.length})` : `VERIFIED SOURCES (${ans.citations.length})`}
                        </Text>
                        {ans.citations.map((cit) => (
                          <TouchableOpacity
                            key={cit.citationId}
                            style={styles.citationItem}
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
                            <View style={styles.citationHeader}>
                              <Text style={styles.citationMeta} numberOfLines={1}>
                                {cit.documentTitle}
                                {cit.chapter ? ` · ${cit.chapter}` : ''}
                                {cit.pageStart !== null ? ` · Page ${cit.pageStart}` : ' · Section'}
                              </Text>
                              <Text style={styles.openPageLink}>
                                {isTamil ? 'பக்கம் திற →' : 'Open →'}
                              </Text>
                            </View>
                            <Text style={styles.citationExcerpt} numberOfLines={3}>
                              “{cit.excerpt}”
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    ) : null}

                    {ans.suggestedFollowUps.length > 0 ? (
                      <View style={styles.followUpRow}>
                        {ans.suggestedFollowUps.map((f) => (
                          <TouchableOpacity
                            key={f}
                            style={styles.followChip}
                            onPress={() => void handleSubmitQuestion(f)}
                          >
                            <Text style={styles.followChipText}>{f}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    ) : null}
                  </View>
                )}
              </View>
            );
          })
        )}
      </View>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {/* Question Composer */}
      <View style={styles.composerCard}>
        <TextInput
          multiline
          value={questionText}
          onChangeText={setQuestionText}
          placeholder={
            isTamil
              ? 'உங்கள் பாடநூலிலிருந்து ஒரு கேள்வி கேளுங்கள் (எ.கா: பக்கம் 12-ல் உள்ளதை விளக்கு)...'
              : 'Ask anything from selected material (e.g., Explain page 2, Define pH)...'
          }
          placeholderTextColor={Palette.textMuted}
          style={[styles.input, isTamil && styles.textTamil]}
        />
        <TouchableOpacity
          style={[styles.sendBtn, (questionText.trim().length < 3 || isAsking) && { opacity: 0.5 }]}
          disabled={questionText.trim().length < 3 || isAsking}
          onPress={() => void handleSubmitQuestion(questionText)}
        >
          {isAsking ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Ionicons name="send" size={17} color="#FFFFFF" />
          )}
        </TouchableOpacity>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { paddingTop: 10, paddingBottom: 40, gap: 14 },
  scopeCard: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    borderRadius: Radii.lg,
    padding: 14,
    gap: 10,
  },
  scopeHeaderTag: { fontSize: 10.5, fontWeight: '800', color: '#60A5FA', letterSpacing: 0.7 },
  scopeActiveTitle: { fontSize: 15, fontWeight: '700', color: Palette.textPrimary },
  textTamil: { lineHeight: 24 },
  modeRow: { gap: 8 },
  modePill: {
    backgroundColor: Palette.surfaceSubtle,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  modePillActive: { backgroundColor: Palette.brandPrimary, borderColor: Palette.brandPrimary },
  modePillText: { fontSize: 12, fontWeight: '700', color: Palette.textSecondary },
  modePillTextActive: { color: '#FFFFFF' },
  subRow: { gap: 8 },
  subPill: {
    backgroundColor: Palette.surfaceElevated,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    paddingHorizontal: 10,
    paddingVertical: 6,
    maxWidth: 200,
  },
  subPillActive: { borderColor: Palette.brandPrimary, backgroundColor: Palette.brandLight },
  subPillText: { fontSize: 12, color: Palette.textSecondary, fontWeight: '600' },
  subPillTextActive: { color: '#93C5FD' },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: Palette.brandLight,
    borderWidth: 1,
    borderColor: 'rgba(59,130,246,0.35)',
    borderRadius: Radii.md,
    padding: 10,
  },
  noticeText: { flex: 1, color: '#BFDBFE', fontSize: 12, lineHeight: 17 },
  thread: { gap: 14 },
  starterBox: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    padding: 14,
    gap: 8,
  },
  starterLabel: { fontSize: 11, fontWeight: '800', color: Palette.textMuted, letterSpacing: 0.7 },
  starterChip: {
    backgroundColor: Palette.surfaceSubtle,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    padding: 11,
  },
  starterChipText: { color: '#93C5FD', fontSize: 13.5, fontWeight: '600' },
  turnBlock: { gap: 10 },
  questionBubble: {
    alignSelf: 'flex-end',
    backgroundColor: Palette.brandPrimary,
    borderRadius: Radii.lg,
    paddingHorizontal: 14,
    paddingVertical: 10,
    maxWidth: '88%',
  },
  questionBubbleText: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
  notFoundCard: {
    backgroundColor: Palette.warningBg,
    borderWidth: 1,
    borderColor: Palette.warningBorder,
    borderRadius: Radii.lg,
    padding: 14,
    gap: 8,
  },
  notFoundHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  notFoundTag: { fontSize: 11, fontWeight: '800', color: Palette.warning },
  widenBtn: { marginTop: 4 },
  widenBtnText: { color: '#60A5FA', fontWeight: '700', fontSize: 13 },
  answerCard: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    borderRadius: Radii.lg,
    padding: 15,
    gap: 12,
  },
  sectionTag: { fontSize: 10.5, fontWeight: '800', color: '#60A5FA', letterSpacing: 0.7 },
  bodyText: { fontSize: 14.5, lineHeight: 22, color: Palette.textPrimary },
  subBlock: {
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    paddingTop: 10,
    gap: 5,
  },
  subExplainText: { fontSize: 13.5, lineHeight: 20, color: Palette.textSecondary },
  bulletText: { fontSize: 13.5, lineHeight: 20, color: Palette.textPrimary },
  extraBadgeBox: {
    backgroundColor: Palette.surfaceSubtle,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    borderRadius: Radii.md,
    padding: 10,
    gap: 4,
  },
  extraBadgeTag: { fontSize: 10, fontWeight: '800', color: Palette.warning },
  citationsBox: {
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    paddingTop: 10,
    gap: 8,
  },
  citationItem: {
    backgroundColor: Palette.surfaceSubtle,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    borderRadius: Radii.md,
    padding: 10,
    gap: 5,
  },
  citationHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  citationMeta: { flex: 1, fontSize: 12, fontWeight: '700', color: '#93C5FD' },
  openPageLink: { fontSize: 12, fontWeight: '700', color: Palette.success },
  citationExcerpt: { fontSize: 12.5, lineHeight: 18, color: Palette.textSecondary },
  followUpRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 4 },
  followChip: {
    backgroundColor: Palette.brandLight,
    borderWidth: 1,
    borderColor: Palette.brandPrimary,
    borderRadius: Radii.full,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  followChipText: { color: '#93C5FD', fontSize: 12, fontWeight: '600' },
  errorBox: {
    backgroundColor: Palette.errorBg,
    borderWidth: 1,
    borderColor: Palette.errorBorder,
    borderRadius: Radii.md,
    padding: 10,
  },
  errorText: { color: '#FCA5A5', fontSize: 13 },
  composerCard: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    borderRadius: Radii.lg,
    padding: 10,
  },
  input: {
    flex: 1,
    minHeight: 42,
    maxHeight: 110,
    color: Palette.textPrimary,
    fontSize: 14,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: Radii.md,
    backgroundColor: Palette.brandPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

