import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { TimelineConfig } from '@ai-vathi/shared';
import { Palette, Typography, Radii } from '../../../theme/tokens';
import { useI18n } from '../../../hooks/useI18n';

interface Props {
  config: TimelineConfig;
  caption?: string;
}

export function TimelineContainer({ config, caption }: Props) {
  const { isTamil } = useI18n();
  const events = config.events || [];

  return (
    <View style={styles.container}>
      {caption ? <Text style={[styles.caption, isTamil && styles.textTamil]}>{caption}</Text> : null}

      <View style={styles.canvas}>
        <View style={styles.header}>
          <Text style={styles.tag}>{isTamil ? 'காலவரிசை' : 'CHRONOLOGICAL TIMELINE'}</Text>
          <Text style={styles.badge}>
            {events.length} {isTamil ? 'நிகழ்வுகள்' : 'EVENTS'}
          </Text>
        </View>

        <View style={styles.timelineList}>
          {events.map((ev, idx) => (
            <View key={idx} style={styles.eventRow}>
              <View style={styles.railCol}>
                <View style={[styles.dot, ev.highlight && styles.dotHighlight]} />
                {idx < events.length - 1 ? <View style={styles.line} /> : null}
              </View>

              <View style={[styles.eventCard, ev.highlight && styles.eventCardHighlight]}>
                <Text style={styles.dateText}>{ev.date}</Text>
                <Text style={[styles.eventTitle, isTamil && styles.textTamil]}>{ev.title}</Text>
                {ev.description ? (
                  <Text style={[styles.eventDesc, isTamil && styles.textTamil]}>
                    {ev.description}
                  </Text>
                ) : null}
              </View>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 8,
  },
  caption: {
    ...Typography.caption,
    color: Palette.textSecondary,
    marginBottom: 8,
    fontStyle: 'italic',
  },
  textTamil: {
    lineHeight: 21,
  },
  canvas: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    padding: 14,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
  tag: {
    ...Typography.caption,
    color: Palette.subjectHistory,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  badge: {
    color: Palette.textMuted,
    fontSize: 10,
    fontWeight: '700',
  },
  timelineList: {
    gap: 2,
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 10,
  },
  railCol: {
    width: 16,
    alignItems: 'center',
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Palette.brandPrimary,
    marginTop: 14,
  },
  dotHighlight: {
    backgroundColor: Palette.warning,
  },
  line: {
    flex: 1,
    width: 2,
    backgroundColor: Palette.borderStrong,
    marginTop: 4,
  },
  eventCard: {
    flex: 1,
    backgroundColor: Palette.surfaceElevated,
    borderRadius: Radii.sm,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  eventCardHighlight: {
    borderColor: Palette.warningBorder,
  },
  dateText: {
    fontSize: 11,
    fontWeight: '800',
    color: Palette.subjectHistory,
    marginBottom: 2,
  },
  eventTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.textPrimary,
    marginBottom: 3,
  },
  eventDesc: {
    fontSize: 12,
    lineHeight: 18,
    color: Palette.textSecondary,
  },
});

