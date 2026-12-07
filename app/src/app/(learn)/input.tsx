import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  INPUT_LIMITS,
  SUPPORTED_BOARDS,
  SUPPORTED_CLASSES,
} from '@ai-vathi/shared';
import { usePreferences } from '../../stores/preferences';
import { useSession } from '../../stores/session';
import { useI18n } from '../../hooks/useI18n';
import { Palette, Radii, Typography } from '../../theme/tokens';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { validateAndQueueLesson } from '../../services/teachingService';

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

export default function TeachMeInputScreen() {
  const router = useRouter();
  const { preferences } = usePreferences();
  const { pendingDraftText, setPendingDraftText } = useSession();
  const { isTamil } = useI18n();

  const [error, setError] = useState<string | null>(null);
  const inputText = pendingDraftText;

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
    setError(null);
    router.push('/(learn)/loading');
  };

  const loadSample = (text: string) => {
    setPendingDraftText(text);
    setError(null);
  };

  return (
    <ScreenContainer
      edges={['bottom', 'left', 'right']}
      keyboardAware
      contentContainerStyle={styles.container}
    >
      {/* Context Bar */}
      <View style={styles.contextRow}>
        <TouchableOpacity
          style={styles.contextPill}
          onPress={() => router.push('/(settings)')}
          activeOpacity={0.75}
        >
          <Text style={styles.contextPillText}>
            {preferences.isConfigured && currentClassInfo && currentBoardInfo
              ? `${isTamil ? `வகுப்பு ${currentClassInfo.level}` : currentClassInfo.label} · ${currentBoardInfo.shortName} · ${preferences.language === 'ta' ? 'தமிழ்' : 'EN'}`
              : isTamil
              ? 'வகுப்பு & வாரியம் அமைக்க →'
              : 'Configure Class & Board →'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Editorial Screen Title */}
      <View style={styles.header}>
        <Text style={[styles.title, isTamil && styles.textTamil]}>
          {isTamil ? 'பாடப் பகுதியை உள்ளிடவும்' : 'What are you trying to learn?'}
        </Text>
        <Text style={[styles.subtitle, isTamil && styles.textTamil]}>
          {isTamil
            ? 'புத்தகத்தில் புரியாத பத்தி, சமன்பாடு, கவிதை அல்லது கேள்வியை இங்கே ஒட்டவும்.'
            : 'Paste anything from your textbook. AI Vathi turns it into a structured, step-by-step lesson.'}
        </Text>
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
                'Tamil poems, stories, or English literature passages',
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
    paddingTop: 10,
    paddingBottom: 48,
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
    marginBottom: 18,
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
    minHeight: 168,
    maxHeight: 260,
  },
  textAreaTamil: {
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
  },
  deskFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    paddingTop: 12,
    marginTop: 10,
  },
  counterText: {
    fontSize: 12,
    color: Palette.textMuted,
  },
  counterTextError: {
    color: Palette.error,
    fontWeight: '700',
  },
  clearText: {
    fontSize: 12,
    color: Palette.error,
    fontWeight: '600',
  },
  submitButton: {
    backgroundColor: Palette.brandPrimary,
    paddingVertical: 14,
    minHeight: 48,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 28,
  },
  submitButtonDisabled: {
    backgroundColor: Palette.borderStrong,
    opacity: 0.65,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  guidanceSection: {
    paddingVertical: 18,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    marginBottom: 22,
  },
  guidanceTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: Palette.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 12,
  },
  guidanceGrid: {
    gap: 8,
  },
  guidanceItem: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 10,
  },
  guidanceBullet: {
    color: Palette.brandPrimary,
    fontWeight: '700',
    fontSize: 14,
  },
  guidanceText: {
    flex: 1,
    fontSize: 13,
    color: Palette.textSecondary,
    lineHeight: 20,
  },
  samplesSection: {
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    paddingTop: 18,
    gap: 10,
  },
  samplesHeader: {
    fontSize: 11,
    fontWeight: '700',
    color: Palette.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  sampleItem: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.md,
    padding: 14,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  sampleItemSubject: {
    fontSize: 10,
    fontWeight: '700',
    color: Palette.subjectPhysics,
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  sampleItemTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: Palette.textPrimary,
  },
});
