import React, { useMemo, useState } from 'react';
import {
  ScrollView,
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
  SUPPORTED_SUBJECTS,
  ValidSubjectId,
} from '@ai-vathi/shared';
import { usePreferences } from '../../stores/preferences';
import { setPendingInput, useSession } from '../../stores/session';
import { useDocuments } from '../../stores/documents';
import { useI18n } from '../../hooks/useI18n';
import { Palette, Radii, Typography } from '../../theme/tokens';
import { getSubjectAccentColor } from '../../theme/subjectColors';
import { getSubjectDisplayName, getSubjectStarterPrompt } from '../../utils/learningHelpers';
import { ScreenContainer } from '../common/ScreenContainer';
import { validateAndQueueLesson } from '../../services/teachingService';

interface Props {
  /** Whether this workspace is rendered inside the top-level tab layout (adds top safe area). */
  inTab?: boolean;
}

const SAMPLES_EN = [
  {
    subject: 'PHYSICS · CLASS 9',
    title: 'Newton’s Third Law of Motion',
    text: "According to Newton's third law of motion, to every action there is always an equal and opposite reaction. Explain with force vectors and why they do not cancel out.",
  },
  {
    subject: 'MATHEMATICS · CLASS 9',
    title: 'Area of a Triangle Derivation',
    text: 'Explain why the area of a triangle is 1/2 × base × height.',
  },
  {
    subject: 'CHEMISTRY · CLASS 10',
    title: 'Reaction of Metals with Dilute Acids',
    text: 'Explain why metals react with dilute acids to produce salt and hydrogen gas.',
  },
  {
    subject: 'BIOLOGY · CLASS 10',
    title: 'Photosynthesis Process',
    text: 'Explain photosynthesis and the role of chlorophyll and stomata in green plants.',
  },
];

const SAMPLES_TA = [
  {
    subject: 'உயிரியல் · வகுப்பு 10',
    title: 'ஒளிச்சேர்க்கை (Photosynthesis)',
    text: 'ஒளிச்சேர்க்கை என்றால் என்ன என்று விளக்குக.',
  },
  {
    subject: 'கணிதம் · வகுப்பு 9',
    title: 'முக்கோணத்தின் பரப்பளவு',
    text: 'ஒரு முக்கோணத்தின் பரப்பளவு ஏன் 1/2 × அடிப்பக்கம் × உயரம் என்பதை விளக்குக.',
  },
  {
    subject: 'இயற்பியல் · வகுப்பு 9',
    title: 'நியூட்டனின் மூன்றாம் விதி',
    text: 'நியூட்டனின் மூன்றாம் இயக்க விதியை உதாரணங்களுடன் எளிமையாக விளக்குக.',
  },
];

export function TeachMeWorkspace({ inTab = false }: Props) {
  const router = useRouter();
  const { preferences } = usePreferences();
  const { pendingDraftText, setPendingDraftText } = useSession();
  const { documents } = useDocuments();
  const { isTamil } = useI18n();

  const [error, setError] = useState<string | null>(null);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const inputText = pendingDraftText;

  const readyDocs = useMemo(
    () => documents.filter((d) => d.status === 'completed'),
    [documents]
  );

  const currentClassInfo = SUPPORTED_CLASSES.find((c) => c.level === preferences.classLevel);
  const currentBoardInfo = SUPPORTED_BOARDS.find((b) => b.id === preferences.boardId);
  const isOverLimit = inputText.length > INPUT_LIMITS.MAX_CHARS;
  const samples = isTamil ? SAMPLES_TA : SAMPLES_EN;

  const handleGenerate = () => {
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

    const chosenDoc = readyDocs.find((d) => d.id === selectedDocId);
    if (chosenDoc) {
      setPendingInput({
        ...outcome.pending,
        documentScope: {
          mode: 'document',
          documentIds: [chosenDoc.id],
          subject: chosenDoc.subject,
          classLevel: chosenDoc.classLevel,
          board: chosenDoc.board,
        },
        documentScopeLabel: chosenDoc.title,
      });
    }

    setError(null);
    router.push('/(learn)/loading');
  };

  const loadSample = (text: string) => {
    setPendingDraftText(text);
    setError(null);
  };

  return (
    <ScreenContainer
      edges={inTab ? ['top', 'left', 'right'] : ['bottom', 'left', 'right']}
      keyboardAware
      contentContainerStyle={styles.container}
    >
      {/* Context Bar */}
      <View style={styles.contextRow}>
        <TouchableOpacity
          style={styles.contextPill}
          onPress={() =>
            router.push(preferences.isConfigured ? '/(tabs)/settings' : '/(onboarding)/class')
          }
          activeOpacity={0.75}
          accessibilityRole="button"
        >
          <Text style={styles.contextPillText}>
            {preferences.isConfigured && currentClassInfo && currentBoardInfo
              ? `${isTamil ? `வகுப்பு ${currentClassInfo.level}` : currentClassInfo.label} · ${currentBoardInfo.id === 'tn_state' ? (isTamil ? 'சமச்சீர்' : 'TN') : currentBoardInfo.shortName} · ${preferences.language === 'ta' ? 'தமிழ்' : 'EN'}`
              : isTamil
              ? 'வகுப்பு & வாரியம் அமைக்க →'
              : 'Configure Class & Board →'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Editorial Screen Title */}
      <View style={styles.header}>
        <Text style={[styles.title, isTamil && styles.textTamil]}>
          {isTamil ? 'இன்று எதைக் கற்க விரும்புகிறீர்கள்?' : 'What do you want to understand?'}
        </Text>
        <Text style={[styles.subtitle, isTamil && styles.textTamil]}>
          {isTamil
            ? 'பாடப்புத்தகத்தில் புரியாத பத்தி, சமன்பாடு, கவிதை அல்லது கேள்வியை இங்கே ஒட்டவும்.'
            : 'Paste anything from your textbook, equations, or Tamil text. AI Vathi prepares a structured lesson.'}
        </Text>
      </View>

      {/* Subject Quick Starters */}
      <View style={styles.subjectStrip}>
        {SUPPORTED_SUBJECTS.map((subj) => {
          const subjectId = subj.id as ValidSubjectId;
          const accent = getSubjectAccentColor(subjectId);
          return (
            <TouchableOpacity
              key={subj.id}
              style={styles.subjectChip}
              activeOpacity={0.8}
              onPress={() => loadSample(getSubjectStarterPrompt(subjectId, isTamil))}
            >
              <View style={[styles.subjectDot, { backgroundColor: accent }]} />
              <Text style={styles.subjectChipText}>
                {getSubjectDisplayName(subjectId, isTamil)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Study Desk Input Area */}
      <View style={[styles.deskBox, isOverLimit && styles.deskBoxError]}>
        <TextInput
          multiline
          placeholder={
            isTamil
              ? 'பாடப்புத்தகத்தில் உள்ள பத்தி, சூத்திரம், கதை அல்லது கேள்வியை இங்கே ஒட்டவும்...'
              : 'Paste a textbook paragraph, math equation, chemical reaction, poem, or homework question...'
          }
          placeholderTextColor={Palette.textMuted}
          value={inputText}
          onChangeText={(text) => {
            setPendingDraftText(text);
            if (error) setError(null);
          }}
          style={[styles.textArea, isTamil && styles.textAreaTamil]}
          textAlignVertical="top"
          autoCorrect={false}
        />

        {error ? (
          <View style={styles.errorNotice}>
            <Text style={[styles.errorText, isTamil && styles.textTamil]}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.deskFooter}>
          <Text style={[styles.counterText, isOverLimit && styles.counterTextError]}>
            {inputText.length.toLocaleString()} / {INPUT_LIMITS.MAX_CHARS.toLocaleString()}{' '}
            {isTamil ? 'எழுத்துக்கள்' : 'characters'}
          </Text>
          {inputText.length > 0 ? (
            <TouchableOpacity
              onPress={() => {
                setPendingDraftText('');
                setError(null);
              }}
              hitSlop={8}
            >
              <Text style={styles.clearText}>{isTamil ? 'அழிக்க' : 'Clear text'}</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Primary Action Button */}
      <TouchableOpacity
        activeOpacity={0.85}
        style={[
          styles.submitButton,
          (inputText.trim().length < INPUT_LIMITS.MIN_CHARS || isOverLimit) &&
            styles.submitButtonDisabled,
        ]}
        onPress={handleGenerate}
        accessibilityRole="button"
      >
        <Text style={styles.submitButtonText}>
          {isTamil ? 'படிப்படியாகக் கற்றுக்கொடுங்கள் →' : 'Teach me step-by-step →'}
        </Text>
      </TouchableOpacity>

      {/* Document Grounding Scope (Optional when user has uploaded textbooks) */}
      {readyDocs.length > 0 ? (
        <View style={styles.groundingBox}>
          <Text style={styles.groundingTag}>
            {isTamil ? 'பாடநூல் ஆதாரம் (விருப்பம்)' : 'GROUND IN UPLOADED TEXTBOOK (OPTIONAL)'}
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.groundingRow}>
            <TouchableOpacity
              style={[styles.groundingChip, !selectedDocId && styles.groundingChipActive]}
              onPress={() => setSelectedDocId(null)}
            >
              <Text style={[styles.groundingChipText, !selectedDocId && styles.groundingChipTextActive]}>
                {isTamil ? 'நேரடி உள்ளீடு மட்டும்' : 'Pasted Text Only'}
              </Text>
            </TouchableOpacity>
            {readyDocs.map((doc) => {
              const active = selectedDocId === doc.id;
              return (
                <TouchableOpacity
                  key={doc.id}
                  style={[styles.groundingChip, active && styles.groundingChipActive]}
                  onPress={() => setSelectedDocId(doc.id)}
                >
                  <Text style={[styles.groundingChipText, active && styles.groundingChipTextActive]} numberOfLines={1}>
                    {doc.title}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      {/* Upload Textbooks & Page Scans (Live Document Intelligence) */}
      <TouchableOpacity
        style={styles.uploadBanner}
        activeOpacity={0.85}
        onPress={() => router.push('/(materials)/add')}
      >
        <View style={styles.uploadBannerLeft}>
          <Text style={styles.uploadBannerTag}>
            {isTamil ? 'பாடநூல்கள், குறிப்புகள் & படங்கள்' : 'DOCUMENT INTELLIGENCE'}
          </Text>
          <Text style={[styles.uploadBannerTitle, isTamil && styles.textTamil]}>
            {isTamil
              ? 'PDF, DOCX அல்லது புத்தகப் பக்கப் படத்தைச் சேர்க்க →'
              : 'Upload a PDF textbook, DOCX notes, or scan page photo →'}
          </Text>
        </View>
        <Ionicons name="cloud-upload-outline" size={22} color="#60A5FA" />
      </TouchableOpacity>

      {/* What You Can Paste */}
      <View style={styles.guidanceSection}>
        <Text style={styles.guidanceTitle}>
          {isTamil ? 'நீங்கள் உள்ளிடக்கூடியவை:' : 'You can paste:'}
        </Text>
        <View style={styles.guidanceGrid}>
          {(isTamil
            ? [
                'பாடப்புத்தகப் பத்தி அல்லது அறிவியல் கருத்து',
                'கணிதச் சமன்பாடு, சூத்திரம் அல்லது வேதிவினை',
                'வரலாறு, புவியியல் அல்லது இலக்கணக் கேள்வி',
                'தமிழ் அல்லது ஆங்கிலக் கதை, கவிதைப் பகுதி',
              ]
            : [
                'Textbook paragraphs across Science, Maths, and Social Science',
                'Mathematical equations, derivations, and chemical reactions',
                'Homework questions, grammar rules, or word problems',
                'Tamil passages, equations, poems, or literature excerpts',
              ]
          ).map((line, i) => (
            <View key={i} style={styles.guidanceItem}>
              <Text style={styles.guidanceBullet}>—</Text>
              <Text style={[styles.guidanceText, isTamil && styles.textTamil]}>{line}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Sample Starters */}
      <View style={styles.samplesSection}>
        <Text style={styles.samplesHeader}>
          {isTamil ? 'மாதிரிப் பாடப்பகுதிகள்:' : 'Or load a sample textbook excerpt:'}
        </Text>

        {samples.map((item, idx) => (
          <TouchableOpacity
            key={idx}
            style={styles.sampleItem}
            activeOpacity={0.8}
            onPress={() => loadSample(item.text)}
          >
            <Text style={styles.sampleItemSubject}>{item.subject}</Text>
            <Text style={[styles.sampleItemTitle, isTamil && styles.textTamil]}>{item.title}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 12,
    paddingBottom: 32,
  },
  contextRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 14,
  },
  contextPill: {
    backgroundColor: Palette.surface,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  contextPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.textSecondary,
  },
  header: {
    marginBottom: 14,
  },
  title: {
    fontSize: Typography.h1.fontSize,
    lineHeight: Typography.h1.lineHeight,
    fontWeight: Typography.h1.fontWeight,
    color: Palette.textPrimary,
    letterSpacing: Typography.h1.letterSpacing,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 22,
    color: Palette.textSecondary,
  },
  textTamil: {
    lineHeight: 25,
  },
  subjectStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  subjectChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.full,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  subjectDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  subjectChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.textSecondary,
  },
  deskBox: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    borderWidth: 1.5,
    borderColor: Palette.borderStrong,
    padding: 14,
    marginBottom: 14,
  },
  deskBoxError: {
    borderColor: Palette.error,
  },
  textArea: {
    color: Palette.textPrimary,
    fontSize: 15,
    lineHeight: 23,
    minHeight: 156,
    padding: 0,
  },
  textAreaTamil: {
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
    lineHeight: 19,
  },
  deskFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    paddingTop: 10,
    marginTop: 12,
  },
  counterText: {
    fontSize: 12,
    color: Palette.textMuted,
    fontWeight: '500',
  },
  counterTextError: {
    color: Palette.error,
    fontWeight: '700',
  },
  clearText: {
    fontSize: 12,
    color: Palette.textSecondary,
    fontWeight: '600',
  },
  submitButton: {
    backgroundColor: Palette.brandPrimary,
    paddingVertical: 15,
    borderRadius: Radii.md,
    alignItems: 'center',
    marginBottom: 16,
  },
  submitButtonDisabled: {
    backgroundColor: Palette.surfaceElevated,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  futureBox: {
    backgroundColor: Palette.surfaceSubtle,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    padding: 12,
    marginBottom: 20,
    gap: 8,
  },
  futureTag: {
    fontSize: 10,
    fontWeight: '800',
    color: Palette.textMuted,
    letterSpacing: 0.7,
  },
  futureRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  futureChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.sm,
    paddingVertical: 6,
    paddingHorizontal: 10,
    opacity: 0.72,
  },
  futureChipText: {
    fontSize: 12,
    color: Palette.textMuted,
    fontWeight: '600',
  },
  guidanceSection: {
    marginBottom: 22,
  },
  guidanceTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.textMuted,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  guidanceGrid: {
    gap: 8,
  },
  guidanceItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  guidanceBullet: {
    color: Palette.brandPrimary,
    fontWeight: '700',
  },
  guidanceText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: Palette.textSecondary,
  },
  samplesSection: {
    gap: 10,
  },
  samplesHeader: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.textMuted,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  sampleItem: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    padding: 14,
  },
  sampleItemSubject: {
    fontSize: 10,
    fontWeight: '800',
    color: Palette.brandPrimary,
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  sampleItemTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: Palette.textPrimary,
  },
  groundingBox: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    borderRadius: Radii.md,
    padding: 12,
    gap: 8,
  },
  groundingTag: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#60A5FA',
    letterSpacing: 0.7,
  },
  groundingRow: {
    gap: 8,
  },
  groundingChip: {
    backgroundColor: Palette.surfaceSubtle,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
    maxWidth: 190,
  },
  groundingChipActive: {
    backgroundColor: Palette.brandLight,
    borderColor: Palette.brandPrimary,
  },
  groundingChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.textSecondary,
  },
  groundingChipTextActive: {
    color: '#93C5FD',
  },
  uploadBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    borderRadius: Radii.md,
    padding: 14,
  },
  uploadBannerLeft: {
    flex: 1,
    gap: 3,
  },
  uploadBannerTag: {
    fontSize: 10.5,
    fontWeight: '800',
    color: Palette.success,
    letterSpacing: 0.7,
  },
  uploadBannerTitle: {
    fontSize: 13.5,
    fontWeight: '600',
    color: Palette.textPrimary,
  },
});

