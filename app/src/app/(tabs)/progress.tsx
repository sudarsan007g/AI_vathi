import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useLibrary } from '../../stores/library';
import { useSession } from '../../stores/session';
import { useI18n } from '../../hooks/useI18n';
import { Palette, Radii, Typography } from '../../theme/tokens';
import { getSubjectAccentColor } from '../../theme/subjectColors';
import { getSubjectDisplayName, getSubjectStarterPrompt } from '../../utils/learningHelpers';
import { ScreenContainer } from '../../components/common/ScreenContainer';

export default function ProgressScreen() {
  const router = useRouter();
  const {
    metrics,
    recentTopics,
    quizAttempts,
    findStoredLessonById,
    openStoredLesson,
    isHydrated,
  } = useLibrary();
  const { setPendingDraftText } = useSession();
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

  const hasAnyProgress =
    recentTopics.length > 0 || quizAttempts.length > 0 || metrics.savedLessonsCount > 0;

  return (
    <ScreenContainer edges={['top', 'left', 'right']} contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.title, isTamil && styles.textTamil]}>
          {isTamil ? 'கற்றல் முன்னேற்றம்' : 'Learning Progress'}
        </Text>
        <Text style={[styles.subtitle, isTamil && styles.textTamil]}>
          {isTamil
            ? 'உங்கள் பாடங்கள், வினாடி-வினா மதிப்பெண்கள் மற்றும் திருத்த வேண்டிய பகுதிகள்.'
            : 'Honest snapshot of your studied lessons, quiz checks, and topics to revise.'}
        </Text>
      </View>

      {/* Summary Stats Grid */}
      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{metrics.lessonsStartedCount}</Text>
          <Text style={[styles.statLabel, isTamil && styles.textTamil]}>
            {isTamil ? 'தொடங்கிய பாடங்கள்' : 'Lessons Started'}
          </Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{metrics.lessonsCompletedCount}</Text>
          <Text style={[styles.statLabel, isTamil && styles.textTamil]}>
            {isTamil ? 'முடித்த பாடங்கள்' : 'Lessons Completed'}
          </Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{metrics.quizzesCompletedCount}</Text>
          <Text style={[styles.statLabel, isTamil && styles.textTamil]}>
            {isTamil ? 'முடித்த தேர்வுகள்' : 'Quizzes Taken'}
          </Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>
            {metrics.averageQuizScore !== null ? `${metrics.averageQuizScore}%` : '—'}
          </Text>
          <Text style={[styles.statLabel, isTamil && styles.textTamil]}>
            {isTamil ? 'சராசரி மதிப்பெண்' : 'Avg Quiz Score'}
          </Text>
        </View>
      </View>

      {!hasAnyProgress ? (
        <View style={styles.emptyCard}>
          <Ionicons name="school-outline" size={28} color={Palette.textMuted} />
          <Text style={[styles.emptyTitle, isTamil && styles.textTamil]}>
            {isTamil ? 'உங்கள் கற்றல் பயணத்தைத் தொடங்குங்கள்' : 'Your study log starts here'}
          </Text>
          <Text style={[styles.emptySub, isTamil && styles.textTamil]}>
            {isTamil
              ? 'நீங்கள் ஒரு பாடத்தைப் படித்து புரிதல் தேர்வை முடித்தவுடன் உங்கள் முன்னேற்றம் இங்கே தானாகப் பதிவாகும்.'
              : 'Complete a lesson or concept quiz and AI Vathi will track your progress and highlight concepts to revise locally.'}
          </Text>
          <TouchableOpacity
            style={styles.primaryBtn}
            activeOpacity={0.85}
            onPress={() => router.push('/(tabs)/learn')}
          >
            <Text style={styles.primaryBtnText}>
              {isTamil ? 'முதல் பாடத்தைத் தொடங்கு →' : 'Start First Lesson →'}
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Concepts to Revise */}
      {metrics.conceptsToRevise.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTag}>
            {isTamil ? 'மீண்டும் திருத்த வேண்டிய கருத்துகள்' : 'CONCEPTS TO REVISE'}
          </Text>
          <View style={styles.list}>
            {metrics.conceptsToRevise.map((rev, idx) => {
              const accent = getSubjectAccentColor(rev.subject);
              return (
                <TouchableOpacity
                  key={`${rev.lessonId}-${idx}`}
                  style={styles.reviseCard}
                  activeOpacity={0.82}
                  onPress={() => {
                    const stored = findStoredLessonById(rev.lessonId);
                    if (stored) {
                      openStoredLesson(stored.lesson, stored.quiz, stored.plan);
                      router.push(`/(learn)/lesson/${stored.lesson.id}`);
                    } else {
                      setPendingDraftText(getSubjectStarterPrompt(rev.subject, isTamil));
                      router.push('/(tabs)/learn');
                    }
                  }}
                >
                  <View style={styles.reviseTextCol}>
                    <Text style={[styles.reviseSubj, { color: accent }]}>
                      {getSubjectDisplayName(rev.subject, isTamil).toUpperCase()} · {rev.concept}
                    </Text>
                    <Text style={[styles.reviseLabel, isTamil && styles.textTamil]}>
                      {rev.label}
                    </Text>
                  </View>
                  <Text style={styles.reviseAction}>{isTamil ? 'பார்க்க →' : 'Revise →'}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      ) : null}

      {/* Recent Quiz Attempts */}
      {quizAttempts.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTag}>
            {isTamil ? 'சமீபத்திய தேர்வு முடிவுகள்' : 'RECENT QUIZ RESULTS'}
          </Text>
          <View style={styles.list}>
            {quizAttempts.slice(0, 5).map((attempt) => {
              const accent = getSubjectAccentColor(attempt.subject);
              return (
                <View key={attempt.id} style={styles.attemptCard}>
                  <View style={styles.attemptLeft}>
                    <Text style={[styles.attemptSubj, { color: accent }]}>
                      {getSubjectDisplayName(attempt.subject, isTamil).toUpperCase()}
                    </Text>
                    <Text style={[styles.attemptTitle, isTamil && styles.textTamil]}>
                      {attempt.concept}
                    </Text>
                  </View>
                  <View style={styles.scoreBadge}>
                    <Text style={styles.scoreText}>
                      {attempt.score}/{attempt.total} ({attempt.percentage}%)
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      ) : null}

      {/* Recently Studied Topics */}
      {recentTopics.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTag}>
            {isTamil ? 'சமீபத்திய பாடங்கள்' : 'RECENTLY STUDIED TOPICS'}
          </Text>
          <View style={styles.list}>
            {recentTopics.map((topic) => {
              const accent = getSubjectAccentColor(topic.subject);
              return (
                <TouchableOpacity
                  key={topic.lessonId}
                  style={styles.topicCard}
                  activeOpacity={0.82}
                  onPress={() => {
                    openStoredLesson(topic.lesson, topic.quiz ?? null, topic.plan ?? null);
                    router.push(`/(learn)/lesson/${topic.lessonId}`);
                  }}
                >
                  <View style={styles.topicHeader}>
                    <Text style={[styles.attemptSubj, { color: accent }]}>
                      {getSubjectDisplayName(topic.subject, isTamil).toUpperCase()} ·{' '}
                      {isTamil ? `வகுப்பு ${topic.classLevel}` : `CLASS ${topic.classLevel}`}
                    </Text>
                    <Text style={topic.completed ? styles.doneFlag : styles.activeFlag}>
                      {topic.completed
                        ? isTamil
                          ? '✓ முடிந்தது'
                          : '✓ Completed'
                        : isTamil
                        ? 'தொடரலாம்'
                        : 'In progress'}
                    </Text>
                  </View>
                  <Text style={[styles.topicTitle, isTamil && styles.textTamil]}>
                    {topic.concept}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      ) : null}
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
    paddingBottom: 36,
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
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 22,
  },
  statCard: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    padding: 14,
    minWidth: '47%',
    flexGrow: 1,
    gap: 4,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    color: Palette.textPrimary,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.textSecondary,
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
  section: {
    marginBottom: 22,
  },
  sectionTag: {
    fontSize: 11,
    fontWeight: '800',
    color: Palette.textMuted,
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  list: {
    gap: 10,
  },
  reviseCard: {
    backgroundColor: Palette.warningBg,
    borderWidth: 1,
    borderColor: Palette.warningBorder,
    borderRadius: Radii.md,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  reviseTextCol: {
    flex: 1,
    gap: 3,
  },
  reviseSubj: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  reviseLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Palette.textPrimary,
  },
  reviseAction: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.warning,
  },
  attemptCard: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  attemptLeft: {
    flex: 1,
    gap: 3,
  },
  attemptSubj: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  attemptTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: Palette.textPrimary,
  },
  scoreBadge: {
    backgroundColor: Palette.brandLight,
    borderWidth: 1,
    borderColor: Palette.brandPrimary,
    borderRadius: Radii.sm,
    paddingVertical: 5,
    paddingHorizontal: 10,
  },
  scoreText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#60A5FA',
  },
  topicCard: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    padding: 14,
    gap: 4,
  },
  topicHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  doneFlag: {
    fontSize: 11,
    fontWeight: '700',
    color: Palette.success,
  },
  activeFlag: {
    fontSize: 11,
    fontWeight: '600',
    color: Palette.textMuted,
  },
  topicTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: Palette.textPrimary,
  },
});

