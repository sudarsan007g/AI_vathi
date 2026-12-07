import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { DocumentPage, StudyDocument } from '@ai-vathi/shared';
import { useDocuments } from '../../../stores/documents';
import { useI18n } from '../../../hooks/useI18n';
import {
  buildPageImageUrl,
  getAuthHeaders,
  getDocumentDetail,
  getDocumentPages,
} from '../../../services/apiClient';
import { Palette, Radii, Typography } from '../../../theme/tokens';
import { ScreenContainer } from '../../../components/common/ScreenContainer';

const SCREEN_WIDTH = Dimensions.get('window').width;

export default function DocumentReaderScreen() {
  const router = useRouter();
  const { id, page: pageParam, highlight } = useLocalSearchParams<{
    id: string;
    page?: string;
    highlight?: string;
  }>();
  const { markDocumentOpened } = useDocuments();
  const { isTamil } = useI18n();

  const [document, setDocument] = useState<StudyDocument | null>(null);
  const [pages, setPages] = useState<DocumentPage[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [jumpInput, setJumpInput] = useState('');
  const [authHeaders, setAuthHeaders] = useState<Record<string, string> | null>(null);
  const [showOriginalImage, setShowOriginalImage] = useState(true);
  const [zoomScale, setZoomScale] = useState<1 | 1.5 | 2>(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    void Promise.all([
      getDocumentDetail(id),
      getAuthHeaders(),
      getDocumentPages(id, { offset: 0, limit: 150 }),
    ])
      .then(([detail, headers, initialPages]) => {
        if (cancelled) return;
        setDocument(detail.document);
        setAuthHeaders(headers);
        setPages(initialPages);
        setError(null);
        markDocumentOpened(id);

        const requestedPageNum = pageParam ? Number(pageParam) : null;
        if (requestedPageNum && Number.isFinite(requestedPageNum) && initialPages.length > 0) {
          const matchIdx = initialPages.findIndex(
            (p) => p.pageNumber === requestedPageNum || p.sequenceOrder === requestedPageNum
          );
          if (matchIdx >= 0) {
            setActiveIndex(matchIdx);
          }
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Failed to open document reader.');
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, pageParam, markDocumentOpened]);

  if (isLoading) {
    return (
      <ScreenContainer edges={['bottom', 'left', 'right']} scrollable={false} contentContainerStyle={styles.center}>
        <ActivityIndicator size="large" color={Palette.brandPrimary} />
      </ScreenContainer>
    );
  }

  if (error || !document || pages.length === 0) {
    return (
      <ScreenContainer edges={['bottom', 'left', 'right']} contentContainerStyle={styles.container}>
        <View style={styles.warnBox}>
          <Text style={styles.warnText}>{error || 'No readable pages found in this material.'}</Text>
          <TouchableOpacity style={styles.primaryBtn} onPress={() => router.back()}>
            <Text style={styles.primaryBtnText}>{isTamil ? 'திரும்பு' : 'Go Back'}</Text>
          </TouchableOpacity>
        </View>
      </ScreenContainer>
    );
  }

  const boundedIdx = Math.min(Math.max(0, activeIndex), pages.length - 1);
  const activePage = pages[boundedIdx];
  const displayPageLabel =
    activePage.pageNumber !== null
      ? isTamil
        ? `பக்கம் ${activePage.pageNumber}`
        : `Page ${activePage.pageNumber}`
      : isTamil
      ? `பகுதி ${activePage.sequenceOrder}`
      : `Section ${activePage.sequenceOrder}`;

  const handleJump = () => {
    const num = Number(jumpInput.trim());
    if (!Number.isFinite(num) || num < 1) return;
    const targetIdx = pages.findIndex(
      (p) => p.pageNumber === num || p.sequenceOrder === num
    );
    if (targetIdx >= 0) {
      setActiveIndex(targetIdx);
      setJumpInput('');
    }
  };

  const imageWidth = Math.min(SCREEN_WIDTH - 40, 720) * zoomScale;

  return (
    <ScreenContainer edges={['bottom', 'left', 'right']} contentContainerStyle={styles.container}>
      {/* Reader Header */}
      <View style={styles.headerCard}>
        <Text style={styles.docTitle} numberOfLines={2}>
          {document.title}
        </Text>
        <View style={styles.navMetaRow}>
          <Text style={styles.pagePill}>
            {displayPageLabel} / {pages.length}
          </Text>
          {activePage.chapterTitle ? (
            <Text style={styles.chapterBadge} numberOfLines={1}>
              {activePage.chapterTitle}
            </Text>
          ) : null}
        </View>

        {/* Prev / Jump / Next Bar */}
        <View style={styles.pagerRow}>
          <TouchableOpacity
            style={[styles.pagerBtn, boundedIdx === 0 && styles.pagerBtnDisabled]}
            disabled={boundedIdx === 0}
            onPress={() => setActiveIndex((i) => Math.max(0, i - 1))}
          >
            <Ionicons name="chevron-back" size={16} color={Palette.textPrimary} />
            <Text style={styles.pagerBtnText}>{isTamil ? 'முந்தைய' : 'Prev'}</Text>
          </TouchableOpacity>

          <View style={styles.jumpWrap}>
            <TextInput
              value={jumpInput}
              onChangeText={setJumpInput}
              keyboardType="number-pad"
              placeholder={isTamil ? 'பக்கம் #' : 'Page #'}
              placeholderTextColor={Palette.textMuted}
              onSubmitEditing={handleJump}
              style={styles.jumpInput}
            />
            <TouchableOpacity style={styles.jumpGoBtn} onPress={handleJump}>
              <Text style={styles.jumpGoText}>{isTamil ? 'செல்' : 'Go'}</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.pagerBtn, boundedIdx >= pages.length - 1 && styles.pagerBtnDisabled]}
            disabled={boundedIdx >= pages.length - 1}
            onPress={() => setActiveIndex((i) => Math.min(pages.length - 1, i + 1))}
          >
            <Text style={styles.pagerBtnText}>{isTamil ? 'அடுத்த' : 'Next'}</Text>
            <Ionicons name="chevron-forward" size={16} color={Palette.textPrimary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Cited Highlight Callout (when navigated from Citation Reference) */}
      {highlight ? (
        <View style={styles.citationBanner}>
          <Ionicons name="bookmark" size={16} color="#60A5FA" />
          <View style={{ flex: 1 }}>
            <Text style={styles.citationLabel}>
              {isTamil ? 'குறிப்பிடப்பட்ட ஆதாரப் பகுதி' : 'CITED TEXTBOOK EXCERPT'}
            </Text>
            <Text style={styles.citationText}>{highlight}</Text>
          </View>
        </View>
      ) : null}

      {/* OCR Confidence / Scan Warning */}
      {activePage.warnings.length > 0 || activePage.confidence < 0.72 ? (
        <View style={styles.warnBox}>
          <Ionicons name="warning-outline" size={16} color={Palette.warning} />
          <Text style={styles.warnText}>
            {activePage.warnings[0] ||
              (isTamil
                ? 'OCR வாசிப்பு துல்லியம் குறைவாக இருக்கலாம் — கீழே உள்ள மூலப் பக்கப் படத்தையும் சரிபார்க்கவும்.'
                : 'OCR confidence is moderate on this scan — inspect the original page image below for diagrams or formulas.')}
          </Text>
        </View>
      ) : null}

      {/* Original Scanned Page / Photo Viewer */}
      {activePage.hasImageRef && authHeaders ? (
        <View style={styles.imageCard}>
          <View style={styles.imageToolbar}>
            <TouchableOpacity
              style={styles.toggleImageBtn}
              onPress={() => setShowOriginalImage((s) => !s)}
            >
              <Ionicons name="image-outline" size={15} color="#93C5FD" />
              <Text style={styles.toggleImageText}>
                {showOriginalImage
                  ? isTamil
                    ? 'மூலப் படத்தை மறை'
                    : 'Hide Original Image'
                  : isTamil
                  ? 'மூலப் படத்தைக் காட்டு'
                  : 'Show Original Image'}
              </Text>
            </TouchableOpacity>

            {showOriginalImage ? (
              <View style={styles.zoomBtns}>
                {([1, 1.5, 2] as const).map((scale) => (
                  <TouchableOpacity
                    key={scale}
                    style={[styles.zoomPill, zoomScale === scale && styles.zoomPillActive]}
                    onPress={() => setZoomScale(scale)}
                  >
                    <Text style={[styles.zoomText, zoomScale === scale && { color: '#FFFFFF' }]}>
                      {scale}x
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            ) : null}
          </View>

          {showOriginalImage ? (
            <ScrollView horizontal showsHorizontalScrollIndicator style={styles.imageScroll}>
              <Image
                source={{
                  uri: buildPageImageUrl(document.id, activePage.sequenceOrder),
                  headers: authHeaders,
                }}
                style={{ width: imageWidth, height: Math.round(imageWidth * 0.68), borderRadius: Radii.md }}
                resizeMode="contain"
              />
            </ScrollView>
          ) : null}
        </View>
      ) : null}

      {/* Extracted Readable Text Card */}
      <View style={styles.textCard}>
        <View style={styles.textMetaRow}>
          <Text style={styles.methodTag}>
            {activePage.extractionMethod.toUpperCase()}
            {activePage.confidence < 1 ? ` · ${Math.round(activePage.confidence * 100)}%` : ''}
          </Text>
          {activePage.sectionHeading ? (
            <Text style={styles.sectionHeading} numberOfLines={1}>
              {activePage.sectionHeading}
            </Text>
          ) : null}
        </View>

        <Text selectable style={[styles.bodyText, isTamil && styles.textTamil]}>
          {activePage.textContent ||
            (isTamil
              ? 'இந்தப் பக்கத்தில் உரை கண்டறியப்படவில்லை.'
              : 'No readable text extracted from this page.')}
        </Text>
      </View>

      {/* Ask Vathi CTA */}
      <TouchableOpacity
        style={styles.primaryBtn}
        onPress={() =>
          router.push({
            pathname: '/(materials)/ask',
            params: {
              docId: document.id,
              chapterId: activePage.chapterId || undefined,
              chapterTitle: activePage.chapterTitle || undefined,
              pageHint: activePage.pageNumber !== null ? String(activePage.pageNumber) : undefined,
              mode: activePage.chapterId ? 'chapter' : 'document',
            },
          })
        }
      >
        <Ionicons name="chatbubble-ellipses-outline" size={18} color="#FFFFFF" />
        <Text style={styles.primaryBtnText}>
          {isTamil
            ? `${displayPageLabel} பற்றி வாத்தியிடம் கேள்`
            : `Ask Vathi about ${displayPageLabel}`}
        </Text>
      </TouchableOpacity>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  container: { paddingTop: 10, paddingBottom: 40, gap: 14 },
  headerCard: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    borderRadius: Radii.lg,
    padding: 14,
    gap: 10,
  },
  docTitle: { fontSize: 16, fontWeight: '700', color: Palette.textPrimary },
  navMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pagePill: { fontSize: 12.5, fontWeight: '800', color: '#60A5FA' },
  chapterBadge: { flex: 1, fontSize: 12.5, color: Palette.textSecondary },
  pagerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  pagerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Palette.surfaceSubtle,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    borderRadius: Radii.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  pagerBtnDisabled: { opacity: 0.4 },
  pagerBtnText: { color: Palette.textPrimary, fontSize: 12.5, fontWeight: '700' },
  jumpWrap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  jumpInput: {
    width: 68,
    backgroundColor: Palette.surfaceSubtle,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.sm,
    paddingHorizontal: 8,
    paddingVertical: 6,
    color: Palette.textPrimary,
    fontSize: 13,
    textAlign: 'center',
  },
  jumpGoBtn: {
    backgroundColor: Palette.brandPrimary,
    borderRadius: Radii.sm,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  jumpGoText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  citationBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: Palette.brandLight,
    borderWidth: 1,
    borderColor: Palette.brandPrimary,
    borderRadius: Radii.md,
    padding: 12,
  },
  citationLabel: { fontSize: 10.5, fontWeight: '800', color: '#93C5FD', marginBottom: 3 },
  citationText: { fontSize: 13, color: Palette.textPrimary, lineHeight: 19 },
  warnBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: Palette.warningBg,
    borderWidth: 1,
    borderColor: Palette.warningBorder,
    borderRadius: Radii.md,
    padding: 12,
  },
  warnText: { flex: 1, fontSize: 12.5, lineHeight: 18, color: '#FDE68A' },
  imageCard: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    padding: 12,
    gap: 10,
  },
  imageToolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  toggleImageBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  toggleImageText: { fontSize: 12.5, fontWeight: '700', color: '#93C5FD' },
  zoomBtns: { flexDirection: 'row', gap: 6 },
  zoomPill: {
    backgroundColor: Palette.surfaceSubtle,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.sm,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  zoomPillActive: {
    backgroundColor: Palette.brandPrimary,
    borderColor: Palette.brandPrimary,
  },
  zoomText: { fontSize: 11.5, fontWeight: '700', color: Palette.textSecondary },
  imageScroll: { maxHeight: 360 },
  textCard: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    padding: 16,
    gap: 10,
  },
  textMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
    paddingBottom: 8,
  },
  methodTag: { fontSize: 10.5, fontWeight: '800', color: Palette.textMuted, letterSpacing: 0.6 },
  sectionHeading: { flex: 1, fontSize: 12.5, fontWeight: '700', color: '#93C5FD', textAlign: 'right' },
  bodyText: { fontSize: Typography.body.fontSize, lineHeight: 24, color: Palette.textPrimary },
  textTamil: { lineHeight: 28 },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Palette.brandPrimary,
    borderRadius: Radii.md,
    paddingVertical: 14,
  },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14.5 },
});

