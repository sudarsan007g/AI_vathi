import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SUPPORTED_BOARDS } from '@ai-vathi/shared';
import { useLibrary } from '../../stores/library';
import { useDocuments } from '../../stores/documents';
import { useI18n } from '../../hooks/useI18n';
import { Palette, Radii, Typography } from '../../theme/tokens';
import { getSubjectAccentColor } from '../../theme/subjectColors';
import { getSubjectDisplayName } from '../../utils/learningHelpers';
import { ScreenContainer } from '../../components/common/ScreenContainer';

export default function SavedLessonsScreen() {
  const router = useRouter();
  const { savedLessons, removeSavedLesson, openStoredLesson, isHydrated } = useLibrary();
  const { savedDocuments, toggleDocumentSaved } = useDocuments();
  const { isTamil } = useI18n();

  if (!isHydrated) {
    return (
      <ScreenContainer
        edges={['top', 'left', 'right']}
        scrollable={false}
        contentContainerStyle={styles.centerWrap}
      >
        <ActivityIndicator size="large" color={Palette.brandPrimary} />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer edges={['top', 'left', 'right']} contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.title, isTamil && styles.textTamil]}>
          {isTamil ? 'சேமித்த பாடங்களும் நூல்களும்' : 'Saved Library'}
        </Text>
        <Text style={[styles.subtitle, isTamil && styles.textTamil]}>
          {isTamil
            ? 'மீண்டும் படிக்கவும் தேர்வு எழுதவும் நீங்கள் சேமித்த பாடங்கள் மற்றும் பாடநூல்கள்.'
            : 'Lessons and study materials you bookmarked for quick revision.'}
        </Text>
      </View>

      {savedDocuments.length > 0 ? (
        <View style={[styles.list, { marginBottom: 20 }]}>
          <Text style={styles.sectionSubHeader}>
            {isTamil ? `சேமித்த பாடநூல்கள் (${savedDocuments.length})` : `SAVED STUDY MATERIALS (${savedDocuments.length})`}
          </Text>
          {savedDocuments.map((doc) => {
            const accent = getSubjectAccentColor(doc.subject);
            const boardShort =
              SUPPORTED_BOARDS.find((b) => b.id === doc.board)?.shortName ?? doc.board.toUpperCase();
            return (
              <View key={doc.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <Text style={[styles.metaTag, { color: accent }]}>
                    {doc.documentType.toUpperCase()} · {getSubjectDisplayName(doc.subject, isTamil).toUpperCase()} ·{' '}
                    {isTamil ? `வகுப்பு ${doc.classLevel}` : `CLASS ${doc.classLevel}`} · {boardShort}
                  </Text>
                  <TouchableOpacity onPress={() => void toggleDocumentSaved(doc.id)} hitSlop={10}>
                    <Ionicons name="trash-outline" size={18} color={Palette.textMuted} />
                  </TouchableOpacity>
                </View>
                <Text style={[styles.conceptTitle, isTamil && styles.textTamil]}>{doc.title}</Text>
                <Text style={styles.topicLabel} numberOfLines={1}>
                  {doc.originalFilename}
                  {doc.pageCount !== null ? ` · ${doc.pageCount} pages` : ''}
                </Text>
                <View style={styles.cardFooter}>
                  <TouchableOpacity
                    style={styles.openBtn}
                    onPress={() => router.push(`/(materials)/reader/${doc.id}`)}
                  >
                    <Text style={styles.openBtnText}>
                      {isTamil ? 'வாசிப்பானில் திற →' : 'Open Reader →'}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.openBtn}
                    onPress={() =>
                      router.push({
                        pathname: '/(materials)/ask',
                        params: { docId: doc.id, mode: 'document' },
                      })
                    }
                  >
                    <Text style={styles.openBtnText}>
                      {isTamil ? 'வாத்தியிடம் கேள்' : 'Ask Vathi'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </View>
      ) : null}

      {savedLessons.length > 0 ? (
        <Text style={[styles.sectionSubHeader, { marginBottom: 10 }]}>
          {isTamil ? `சேமித்த பாடங்கள் (${savedLessons.length})` : `SAVED LESSONS (${savedLessons.length})`}
        </Text>
      ) : null}

      {savedLessons.length === 0 && savedDocuments.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons name="bookmark-outline" size={28} color={Palette.textMuted} />
          <Text style={[styles.emptyTitle, isTamil && styles.textTamil]}>
            {isTamil ? 'இன்னும் பாடங்கள் சேமிக்கப்படவில்லை' : 'No saved lessons yet'}
          </Text>
          <Text style={[styles.emptySub, isTamil && styles.textTamil]}>
            {isTamil
              ? 'ஒரு பாடத்தைப் படிக்கும்போது மேலே உள்ள "சேமி" பொத்தானைத் தட்டினால் அது இங்கே சேமிக்கப்படும்.'
              : 'Tap the Save button inside any lesson to keep it in your study library for quick revision.'}
          </Text>
          <TouchableOpacity
            style={styles.primaryBtn}
            activeOpacity={0.85}
            onPress={() => router.push('/(tabs)/learn')}
          >
            <Text style={styles.primaryBtnText}>
              {isTamil ? 'பாடத்தைத் தொடங்குங்கள் →' : 'Open Teach Me →'}
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.list}>
          {savedLessons.map((item) => {
            const { lesson } = item;
            const accent = getSubjectAccentColor(lesson.detectedSubject);
            const boardShort =
              SUPPORTED_BOARDS.find((b) => b.id === lesson.board)?.shortName ??
              lesson.board.toUpperCase();
            const savedDate = new Date(item.savedAt).toLocaleDateString();

            return (
              <View key={item.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <Text style={[styles.metaTag, { color: accent }]}>
                    {getSubjectDisplayName(lesson.detectedSubject, isTamil).toUpperCase()} ·{' '}
                    {isTamil ? `வகுப்பு ${lesson.classLevel}` : `CLASS ${lesson.classLevel}`} ·{' '}
                    {boardShort}
                  </Text>
                  <TouchableOpacity
                    onPress={() => removeSavedLesson(item.id)}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel={isTamil ? 'சேமிப்பிலிருந்து நீக்கு' : 'Remove saved lesson'}
                  >
                    <Ionicons name="trash-outline" size={18} color={Palette.textMuted} />
                  </TouchableOpacity>
                </View>

                <Text style={[styles.topicLabel, isTamil && styles.textTamil]}>
                  {lesson.detectedTopic}
                </Text>
                <Text style={[styles.conceptTitle, isTamil && styles.textTamil]}>
                  {lesson.detectedConcept}
                </Text>
                <Text style={[styles.summarySnippet, isTamil && styles.textTamil]} numberOfLines={2}>
                  {lesson.bigIdea.summary}
                </Text>

                <View style={styles.cardFooter}>
                  <Text style={styles.dateText}>
                    {isTamil ? `சேமிக்கப்பட்டது: ${savedDate}` : `Saved ${savedDate}`}
                  </Text>
                  <TouchableOpacity
                    style={styles.openBtn}
                    activeOpacity={0.85}
                    onPress={() => {
                      openStoredLesson(lesson, item.quiz ?? null, item.plan ?? null);
                      router.push(`/(learn)/lesson/${lesson.id}`);
                    }}
                  >
                    <Text style={styles.openBtnText}>
                      {isTamil ? 'பாடத்தைத் திற →' : 'Open Lesson →'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  centerWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    paddingTop: 12,
    paddingBottom: 32,
  },
  header: {
    marginBottom: 20,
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
    lineHeight: 21,
    color: Palette.textSecondary,
  },
  textTamil: {
    lineHeight: 25,
  },
  emptyCard: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    padding: 24,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Palette.textPrimary,
    textAlign: 'center',
  },
  emptySub: {
    fontSize: 14,
    lineHeight: 21,
    color: Palette.textSecondary,
    textAlign: 'center',
  },
  primaryBtn: {
    marginTop: 6,
    backgroundColor: Palette.brandPrimary,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: Radii.md,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  list: {
    gap: 12,
  },
  sectionSubHeader: {
    fontSize: 11,
    fontWeight: '800',
    color: Palette.textMuted,
    letterSpacing: 0.7,
  },
  card: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    padding: 16,
    gap: 6,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  metaTag: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
    flexShrink: 1,
  },
  topicLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.textMuted,
  },
  conceptTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Palette.textPrimary,
  },
  summarySnippet: {
    fontSize: 13,
    lineHeight: 20,
    color: Palette.textSecondary,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    paddingTop: 12,
    marginTop: 6,
  },
  dateText: {
    fontSize: 11,
    color: Palette.textMuted,
  },
  openBtn: {
    backgroundColor: Palette.brandLight,
    borderWidth: 1,
    borderColor: Palette.brandPrimary,
    borderRadius: Radii.sm,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  openBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#60A5FA',
  },
});

