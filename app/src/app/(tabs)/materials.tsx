import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { StudyDocument, SUPPORTED_BOARDS, SUPPORTED_SUBJECTS } from '@ai-vathi/shared';
import { useDocuments } from '../../stores/documents';
import { useI18n } from '../../hooks/useI18n';
import { Palette, Radii, Typography } from '../../theme/tokens';
import { getSubjectAccentColor } from '../../theme/subjectColors';
import { getSubjectDisplayName } from '../../utils/learningHelpers';
import { ScreenContainer } from '../../components/common/ScreenContainer';

export default function StudyMaterialsLibraryScreen() {
  const router = useRouter();
  const {
    documents,
    savedDocumentIds,
    serverHealth,
    isLoading,
    isRefreshing,
    serverError,
    refreshDocuments,
    renameStudyDocument,
    retryStudyDocument,
    deleteStudyDocument,
    toggleDocumentSaved,
  } = useDocuments();
  const { isTamil } = useI18n();

  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'title'>('recent');

  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [renameTarget, setRenameTarget] = useState<StudyDocument | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      void refreshDocuments(true);
    }, [refreshDocuments])
  );

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = documents.filter((d) => {
      if (subjectFilter !== 'all' && d.subject !== subjectFilter) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.originalFilename.toLowerCase().includes(q) ||
        d.subject.toLowerCase().includes(q)
      );
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'title') {
        return a.title.localeCompare(b.title);
      }
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }, [documents, searchQuery, subjectFilter, sortBy]);

  const toggleSelection = (docId: string) => {
    setSelectedIds((prev) =>
      prev.includes(docId) ? prev.filter((id) => id !== docId) : [...prev, docId]
    );
  };

  const handleConfirmDelete = (doc: StudyDocument) => {
    Alert.alert(
      isTamil ? 'பாடநூலை நீக்கவா?' : 'Delete Study Material?',
      isTamil
        ? `"${doc.title}" மற்றும் அதன் தேடல் குறியீடுகள் அனைத்தும் நிரந்தரமாக நீக்கப்படும்.`
        : `Delete "${doc.title}" along with its pages, OCR text, and search index?`,
      [
        { text: isTamil ? 'ரத்து' : 'Cancel', style: 'cancel' },
        {
          text: isTamil ? 'நீக்கு' : 'Delete',
          style: 'destructive',
          onPress: () => {
            void deleteStudyDocument(doc.id).catch((err) => {
              setActionError(err instanceof Error ? err.message : 'Delete failed.');
            });
          },
        },
      ]
    );
  };

  const handleSaveRename = async () => {
    if (!renameTarget) return;
    const trimmed = renameValue.trim();
    if (!trimmed) return;
    try {
      await renameStudyDocument(renameTarget.id, trimmed);
      setRenameTarget(null);
      setActionError(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not rename document.');
    }
  };

  const statusColor = (status: StudyDocument['status']) => {
    if (status === 'completed') return Palette.success;
    if (status === 'failed') return Palette.error;
    return '#60A5FA';
  };

  const statusLabel = (doc: StudyDocument) => {
    if (doc.status === 'completed') return isTamil ? 'தயார்' : 'Ready';
    if (doc.status === 'failed') return isTamil ? 'தோல்வி' : 'Failed';
    return `${isTamil ? 'செயலாக்கம்' : 'Processing'} ${doc.progressPct}%`;
  };

  return (
    <ScreenContainer
      edges={['top', 'left', 'right']}
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={() => void refreshDocuments(true)}
          tintColor="#60A5FA"
        />
      }
    >
      {/* Header & Add CTA */}
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, isTamil && styles.textTamil]}>
            {isTamil ? 'பாடநூல் நூலகம்' : 'Study Materials'}
          </Text>
          <Text style={styles.subtitle}>
            {isTamil
              ? 'உங்கள் பாடநூல்கள், குறிப்புகள் மற்றும் புகைப்படங்கள்'
              : 'Uploaded textbooks, notes, and page scans'}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.addBtn}
          activeOpacity={0.85}
          onPress={() => router.push('/(materials)/add')}
        >
          <Ionicons name="add" size={18} color="#FFFFFF" />
          <Text style={styles.addBtnText}>{isTamil ? 'சேர்' : 'Add'}</Text>
        </TouchableOpacity>
      </View>

      {/* Server & AI Grounding Status Strip */}
      {serverError ? (
        <View style={styles.warningCard}>
          <Ionicons name="cloud-offline-outline" size={18} color={Palette.warning} />
          <Text style={styles.warningText}>{serverError}</Text>
          <TouchableOpacity onPress={() => void refreshDocuments(false)}>
            <Text style={styles.retryLink}>{isTamil ? 'மீண்டும் முயற்சி' : 'Retry'}</Text>
          </TouchableOpacity>
        </View>
      ) : serverHealth && !serverHealth.geminiConfigured ? (
        <View style={styles.infoBanner}>
          <Ionicons name="information-circle-outline" size={16} color="#93C5FD" />
          <Text style={styles.infoBannerText}>
            {isTamil
              ? 'உள்ளூர் பாடப்பகுதி பிரிப்பு & தேடல் செயல்பாட்டில் உள்ளது (முழு Gemini AI பதில்களுக்கு சேவையகத்தில் GEMINI_API_KEY சேர்க்கவும்).'
              : 'Local extraction & retrieval active. Add GEMINI_API_KEY on server for full Gemini AI synthesis.'}
          </Text>
        </View>
      ) : null}

      {actionError ? (
        <View style={styles.warningCard}>
          <Text style={styles.warningText}>{actionError}</Text>
        </View>
      ) : null}

      {/* Search & Multi-Doc Toolbar */}
      <View style={styles.searchRow}>
        <Ionicons name="search-outline" size={17} color={Palette.textMuted} />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder={isTamil ? 'தலைப்பு அல்லது பாடம் தேடு...' : 'Search textbooks or notes...'}
          placeholderTextColor={Palette.textMuted}
          style={styles.searchInput}
        />
        {searchQuery ? (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={17} color={Palette.textMuted} />
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={styles.filterToolbar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsScroll}>
          <TouchableOpacity
            style={[styles.filterChip, subjectFilter === 'all' && styles.filterChipActive]}
            onPress={() => setSubjectFilter('all')}
          >
            <Text style={[styles.filterChipText, subjectFilter === 'all' && styles.filterChipTextActive]}>
              {isTamil ? 'அனைத்தும்' : 'All'}
            </Text>
          </TouchableOpacity>
          {SUPPORTED_SUBJECTS.map((s) => {
            const active = subjectFilter === s.id;
            return (
              <TouchableOpacity
                key={s.id}
                style={[styles.filterChip, active && styles.filterChipActive]}
                onPress={() => setSubjectFilter(s.id)}
              >
                <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                  {getSubjectDisplayName(s.id, isTamil)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.secondaryToolbar}>
          <TouchableOpacity
            style={styles.smallToggleBtn}
            onPress={() => setSortBy((s) => (s === 'recent' ? 'title' : 'recent'))}
          >
            <Ionicons name="swap-vertical-outline" size={14} color={Palette.textSecondary} />
            <Text style={styles.smallToggleText}>
              {sortBy === 'recent'
                ? isTamil
                  ? 'சமீபத்திய'
                  : 'Recent'
                : isTamil
                ? 'அகரவரிசை'
                : 'A–Z'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.smallToggleBtn, multiSelectMode && styles.smallToggleBtnActive]}
            onPress={() => {
              setMultiSelectMode((m) => !m);
              setSelectedIds([]);
            }}
          >
            <Ionicons
              name={multiSelectMode ? 'checkbox-outline' : 'layers-outline'}
              size={14}
              color={multiSelectMode ? '#93C5FD' : Palette.textSecondary}
            />
            <Text style={[styles.smallToggleText, multiSelectMode && { color: '#93C5FD' }]}>
              {isTamil ? 'பல நூல்கள் தேர்வு' : 'Multi-Doc Ask'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {multiSelectMode && selectedIds.length > 0 ? (
        <TouchableOpacity
          style={styles.multiAskBar}
          onPress={() =>
            router.push({
              pathname: '/(materials)/ask',
              params: { docIds: selectedIds.join(','), mode: 'selected_documents' },
            })
          }
        >
          <Ionicons name="chatbubbles-outline" size={18} color="#FFFFFF" />
          <Text style={styles.multiAskText}>
            {isTamil
              ? `${selectedIds.length} பாடநூல்களிலிருந்து வாத்தியிடம் கேள் →`
              : `Ask Vathi across ${selectedIds.length} selected materials →`}
          </Text>
        </TouchableOpacity>
      ) : null}

      {/* Materials List */}
      {isLoading && filteredDocs.length === 0 ? (
        <View style={styles.centerCard}>
          <ActivityIndicator size="large" color={Palette.brandPrimary} />
        </View>
      ) : filteredDocs.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons name="library-outline" size={32} color={Palette.textMuted} />
          <Text style={[styles.emptyTitle, isTamil && styles.textTamil]}>
            {documents.length === 0
              ? isTamil
                ? 'இன்னும் பாடநூல்கள் சேர்க்கப்படவில்லை'
                : 'No study materials uploaded yet'
              : isTamil
              ? 'தேடலுக்குப் பொருந்தும் பாடநூல் இல்லை'
              : 'No matching documents'}
          </Text>
          <Text style={styles.emptySub}>
            {isTamil
              ? 'PDF, DOCX அல்லது பக்கப் புகைப்படத்தைச் சேர்த்து நேரடியாகப் பாடநூலிலிருந்தே கேள்விகள் கேட்கலாம்.'
              : 'Upload PDF textbooks, Word notes, or page photos to read and ask grounded questions.'}
          </Text>
          <TouchableOpacity
            style={styles.emptyAddBtn}
            onPress={() => router.push('/(materials)/add')}
          >
            <Text style={styles.emptyAddBtnText}>
              {isTamil ? '+ புதிய பாடப்பொருள் சேர்' : '+ Add Study Material'}
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.list}>
          {filteredDocs.map((doc) => {
            const accent = getSubjectAccentColor(doc.subject);
            const boardShort =
              SUPPORTED_BOARDS.find((b) => b.id === doc.board)?.shortName ?? doc.board.toUpperCase();
            const isSaved = savedDocumentIds.includes(doc.id);
            const isSelected = selectedIds.includes(doc.id);

            return (
              <View key={doc.id} style={[styles.docCard, isSelected && styles.docCardSelected]}>
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => {
                    if (multiSelectMode) {
                      if (doc.status === 'completed') toggleSelection(doc.id);
                      return;
                    }
                    router.push(`/(materials)/${doc.id}`);
                  }}
                >
                  <View style={styles.cardTopRow}>
                    <Text style={[styles.metaTag, { color: accent }]}>
                      {doc.documentType.toUpperCase()} · {getSubjectDisplayName(doc.subject, isTamil).toUpperCase()} ·{' '}
                      {isTamil ? `வகுப்பு ${doc.classLevel}` : `CLASS ${doc.classLevel}`} · {boardShort}
                    </Text>
                    <View style={[styles.statusBadge, { borderColor: statusColor(doc.status) }]}>
                      <Text style={[styles.statusText, { color: statusColor(doc.status) }]}>
                        {statusLabel(doc)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.titleLine}>
                    {multiSelectMode && doc.status === 'completed' ? (
                      <Ionicons
                        name={isSelected ? 'checkbox' : 'square-outline'}
                        size={20}
                        color={isSelected ? '#60A5FA' : Palette.textMuted}
                      />
                    ) : null}
                    <Text style={[styles.docTitle, isTamil && styles.textTamil]}>{doc.title}</Text>
                  </View>

                  <Text style={styles.docMetaLine} numberOfLines={1}>
                    {doc.originalFilename}
                    {doc.pageCount !== null ? ` · ${doc.pageCount} ${isTamil ? 'பக்கங்கள்' : 'pages'}` : ''}
                    {doc.chapterCount > 0 ? ` · ${doc.chapterCount} ${isTamil ? 'அத்தியாயங்கள்' : 'chapters'}` : ''}
                  </Text>
                </TouchableOpacity>

                <View style={styles.cardActions}>
                  {doc.status === 'completed' ? (
                    <>
                      <TouchableOpacity
                        style={styles.cardBtn}
                        onPress={() => router.push(`/(materials)/reader/${doc.id}`)}
                      >
                        <Ionicons name="book-outline" size={14} color="#93C5FD" />
                        <Text style={styles.cardBtnText}>{isTamil ? 'படி' : 'Read'}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.cardBtn}
                        onPress={() =>
                          router.push({
                            pathname: '/(materials)/ask',
                            params: { docId: doc.id, mode: 'document' },
                          })
                        }
                      >
                        <Ionicons name="chatbubble-ellipses-outline" size={14} color="#93C5FD" />
                        <Text style={styles.cardBtnText}>{isTamil ? 'கேள்' : 'Ask'}</Text>
                      </TouchableOpacity>
                    </>
                  ) : doc.status === 'failed' ? (
                    <TouchableOpacity
                      style={[styles.cardBtn, { borderColor: Palette.errorBorder }]}
                      onPress={() => void retryStudyDocument(doc.id)}
                    >
                      <Ionicons name="refresh-outline" size={14} color="#FCA5A5" />
                      <Text style={[styles.cardBtnText, { color: '#FCA5A5' }]}>
                        {isTamil ? 'மீண்டும் முயற்சி' : 'Retry'}
                      </Text>
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.cardBtn}>
                      <ActivityIndicator size="small" color="#60A5FA" />
                      <Text style={styles.cardBtnText}>
                        {isTamil ? 'தயாராகிறது' : 'Indexing...'}
                      </Text>
                    </View>
                  )}

                  <View style={styles.iconGroup}>
                    <TouchableOpacity
                      onPress={() => void toggleDocumentSaved(doc.id)}
                      hitSlop={8}
                    >
                      <Ionicons
                        name={isSaved ? 'bookmark' : 'bookmark-outline'}
                        size={18}
                        color={isSaved ? '#60A5FA' : Palette.textMuted}
                      />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => {
                        setRenameTarget(doc);
                        setRenameValue(doc.title);
                      }}
                      hitSlop={8}
                    >
                      <Ionicons name="pencil-outline" size={17} color={Palette.textMuted} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleConfirmDelete(doc)} hitSlop={8}>
                      <Ionicons name="trash-outline" size={17} color={Palette.textMuted} />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      )}

      {/* Rename Modal */}
      <Modal
        visible={Boolean(renameTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setRenameTarget(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {isTamil ? 'பாடநூல் பெயரை மாற்று' : 'Rename Study Material'}
            </Text>
            <TextInput
              value={renameValue}
              onChangeText={setRenameValue}
              style={styles.modalInput}
              autoFocus
              placeholderTextColor={Palette.textMuted}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancel}
                onPress={() => setRenameTarget(null)}
              >
                <Text style={styles.modalCancelText}>{isTamil ? 'ரத்து' : 'Cancel'}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSave}
                onPress={() => void handleSaveRename()}
              >
                <Text style={styles.modalSaveText}>{isTamil ? 'சேமி' : 'Save'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 12,
    paddingBottom: 36,
    gap: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  title: {
    fontSize: Typography.h1.fontSize,
    fontWeight: Typography.h1.fontWeight,
    color: Palette.textPrimary,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 13.5,
    color: Palette.textSecondary,
    marginTop: 2,
  },
  textTamil: {
    lineHeight: 24,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Palette.brandPrimary,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: Radii.md,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13.5,
  },
  warningCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Palette.warningBg,
    borderWidth: 1,
    borderColor: Palette.warningBorder,
    borderRadius: Radii.md,
    padding: 10,
  },
  warningText: {
    flex: 1,
    color: '#FDE68A',
    fontSize: 12.5,
  },
  retryLink: {
    color: '#60A5FA',
    fontWeight: '700',
    fontSize: 12.5,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: Palette.brandLight,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.35)',
    borderRadius: Radii.md,
    padding: 10,
  },
  infoBannerText: {
    flex: 1,
    color: '#BFDBFE',
    fontSize: 12,
    lineHeight: 17,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  searchInput: {
    flex: 1,
    color: Palette.textPrimary,
    fontSize: 14,
  },
  filterToolbar: {
    gap: 8,
  },
  chipsScroll: {
    gap: 8,
    paddingRight: 10,
  },
  filterChip: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  filterChipActive: {
    backgroundColor: Palette.brandLight,
    borderColor: Palette.brandPrimary,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.textSecondary,
  },
  filterChipTextActive: {
    color: '#93C5FD',
  },
  secondaryToolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  smallToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Palette.surfaceSubtle,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  smallToggleBtnActive: {
    borderColor: Palette.brandPrimary,
    backgroundColor: Palette.brandLight,
  },
  smallToggleText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.textSecondary,
  },
  multiAskBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Palette.brandPrimary,
    borderRadius: Radii.md,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  multiAskText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13.5,
  },
  centerCard: {
    paddingVertical: 40,
    alignItems: 'center',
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
    fontSize: 16.5,
    fontWeight: '700',
    color: Palette.textPrimary,
    textAlign: 'center',
  },
  emptySub: {
    fontSize: 13,
    lineHeight: 19,
    color: Palette.textSecondary,
    textAlign: 'center',
  },
  emptyAddBtn: {
    marginTop: 4,
    backgroundColor: Palette.brandPrimary,
    borderRadius: Radii.md,
    paddingVertical: 11,
    paddingHorizontal: 18,
  },
  emptyAddBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13.5,
  },
  list: {
    gap: 12,
  },
  docCard: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    padding: 15,
    gap: 10,
  },
  docCardSelected: {
    borderColor: Palette.brandPrimary,
    backgroundColor: Palette.surfaceElevated,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  metaTag: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    flex: 1,
  },
  statusBadge: {
    borderWidth: 1,
    borderRadius: Radii.full,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  statusText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  docTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Palette.textPrimary,
    flex: 1,
  },
  docMetaLine: {
    fontSize: 12,
    color: Palette.textMuted,
    marginTop: 2,
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    paddingTop: 10,
  },
  cardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Palette.surfaceSubtle,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    borderRadius: Radii.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  cardBtnText: {
    color: '#93C5FD',
    fontSize: 12,
    fontWeight: '700',
  },
  iconGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: Palette.surfaceElevated,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    borderRadius: Radii.lg,
    padding: 18,
    gap: 12,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Palette.textPrimary,
  },
  modalInput: {
    backgroundColor: Palette.surfaceSubtle,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: Palette.textPrimary,
    fontSize: 14,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  modalCancel: {
    paddingVertical: 9,
    paddingHorizontal: 14,
  },
  modalCancelText: {
    color: Palette.textSecondary,
    fontWeight: '600',
  },
  modalSave: {
    backgroundColor: Palette.brandPrimary,
    borderRadius: Radii.md,
    paddingVertical: 9,
    paddingHorizontal: 16,
  },
  modalSaveText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});

