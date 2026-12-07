import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { ContentBlock } from '@ai-vathi/shared';
import { Palette, Radii } from '../../theme/tokens';
import { FormattedText, formatMathText } from '../common/FormattedText';
import { VisualDispatcher } from '../visual/VisualDispatcher';
import { useI18n } from '../../hooks/useI18n';

interface ContentBlocksRendererProps {
  blocks: ContentBlock[];
}

export function ContentBlocksRenderer({ blocks }: ContentBlocksRendererProps) {
  const { isTamil } = useI18n();

  const getHighlightLabel = (variant: 'tip' | 'warning' | 'remember' | 'fun_fact') => {
    if (isTamil) {
      switch (variant) {
        case 'remember':
          return 'முக்கியக் குறிப்பு';
        case 'warning':
          return 'கவனம்';
        case 'fun_fact':
          return 'சுவாரஸ்ய தகவல்';
        default:
          return 'கற்றல் உதவிக்குறிப்பு';
      }
    }
    switch (variant) {
      case 'remember':
        return 'KEY PRINCIPLE';
      case 'warning':
        return 'WATCH OUT';
      case 'fun_fact':
        return 'DID YOU KNOW';
      default:
        return 'STUDY TIP';
    }
  };

  return (
    <View style={styles.blocksFlow}>
      {blocks.map((block, idx) => {
        if (block.type === 'text') {
          return (
            <FormattedText
              key={idx}
              text={block.content}
              style={[styles.bodyText, isTamil && styles.textTamil]}
              boldStyle={styles.boldInline}
              mathStyle={styles.mathInline}
            />
          );
        }

        if (block.type === 'highlight') {
          const calloutStyle =
            block.variant === 'remember'
              ? styles.calloutRemember
              : block.variant === 'warning'
              ? styles.calloutWarning
              : block.variant === 'fun_fact'
              ? styles.calloutFunFact
              : styles.calloutTip;

          const tagColor =
            block.variant === 'remember'
              ? Palette.warning
              : block.variant === 'warning'
              ? Palette.error
              : block.variant === 'fun_fact'
              ? Palette.subjectLiterature
              : Palette.brandPrimary;

          return (
            <View key={idx} style={[styles.calloutBox, calloutStyle]}>
              <Text style={[styles.calloutTag, { color: tagColor }]}>
                {getHighlightLabel(block.variant)}
              </Text>
              <FormattedText
                text={block.content}
                style={[styles.calloutText, isTamil && styles.textTamil]}
                boldStyle={styles.boldInline}
                mathStyle={styles.mathInline}
              />
            </View>
          );
        }

        if (block.type === 'equation') {
          return (
            <View key={idx} style={styles.equationPlate}>
              <Text style={styles.equationTag}>
                {isTamil ? 'கணித / அறிவியல் சமன்பாடு' : 'EQUATION & NOTATION'}
              </Text>
              <View style={styles.equationsList}>
                {block.equations.map((eq, eIdx) => (
                  <View key={eIdx} style={styles.equationRow}>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.mathScrollContent}
                      style={styles.mathContainer}
                    >
                      <Text style={styles.mathText}>{formatMathText(eq.latex)}</Text>
                    </ScrollView>
                    <FormattedText
                      text={eq.description}
                      style={[styles.mathDescription, isTamil && styles.textTamil]}
                      boldStyle={styles.boldInline}
                      mathStyle={styles.mathInline}
                    />
                  </View>
                ))}
              </View>
            </View>
          );
        }

        if (block.type === 'visual') {
          return (
            <View key={idx} style={styles.visualPlate}>
              <View style={styles.visualPlateHeader}>
                <Text style={styles.visualPlateTag}>
                  {isTamil ? 'காட்சி விளக்கம்' : 'SEE IT · VISUAL DIAGRAM'}
                </Text>
                <Text style={styles.visualTypeTag}>
                  {block.visualType.replace(/_/g, ' ').toUpperCase()}
                </Text>
              </View>
              <VisualDispatcher block={block} />
            </View>
          );
        }

        return null;
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  blocksFlow: {
    gap: 14,
  },
  bodyText: {
    fontSize: 15,
    lineHeight: 24,
    color: Palette.textSecondary,
  },
  textTamil: {
    lineHeight: 27,
  },
  boldInline: {
    color: Palette.textPrimary,
    fontWeight: '700',
  },
  mathInline: {
    color: Palette.subjectMath,
    fontWeight: '600',
  },
  calloutBox: {
    borderRadius: Radii.md,
    padding: 14,
    borderWidth: 1,
  },
  calloutRemember: {
    backgroundColor: Palette.warningBg,
    borderColor: Palette.warningBorder,
  },
  calloutTip: {
    backgroundColor: Palette.brandLight,
    borderColor: 'rgba(59, 130, 246, 0.35)',
  },
  calloutWarning: {
    backgroundColor: Palette.errorBg,
    borderColor: Palette.errorBorder,
  },
  calloutFunFact: {
    backgroundColor: 'rgba(244, 114, 182, 0.1)',
    borderColor: 'rgba(244, 114, 182, 0.3)',
  },
  calloutTag: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  calloutText: {
    fontSize: 14,
    lineHeight: 21,
    color: Palette.textPrimary,
  },
  equationPlate: {
    backgroundColor: Palette.surfaceSubtle,
    borderRadius: Radii.md,
    padding: 14,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  equationTag: {
    fontSize: 10,
    fontWeight: '800',
    color: Palette.textMuted,
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  equationsList: {
    gap: 10,
  },
  equationRow: {
    gap: 8,
  },
  mathContainer: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  mathScrollContent: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    minWidth: '100%',
    justifyContent: 'center',
  },
  mathText: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '700',
    color: Palette.subjectMath,
    textAlign: 'center',
  },
  mathDescription: {
    fontSize: 13,
    color: Palette.textSecondary,
    lineHeight: 19,
  },
  visualPlate: {
    backgroundColor: Palette.surfaceSubtle,
    borderRadius: Radii.md,
    padding: 12,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  visualPlateHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  visualPlateTag: {
    fontSize: 10,
    fontWeight: '800',
    color: Palette.subjectPhysics,
    letterSpacing: 0.7,
  },
  visualTypeTag: {
    fontSize: 10,
    color: Palette.textMuted,
    fontWeight: '600',
  },
});

