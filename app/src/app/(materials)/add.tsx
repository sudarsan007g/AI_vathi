import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import {
  DEFAULT_UPLOAD_LIMITS,
  SUPPORTED_BOARDS,
  SUPPORTED_CLASSES,
  SUPPORTED_SUBJECTS,
  ValidBoardId,
  ValidClassLevel,
  ValidLanguage,
  ValidSubjectId,
} from '@ai-vathi/shared';
import { usePreferences } from '../../stores/preferences';
import { useDocuments } from '../../stores/documents';
import { useI18n } from '../../hooks/useI18n';
import { ApiClientError, uploadDocumentFile } from '../../services/apiClient';
import { Palette, Radii, Typography } from '../../theme/tokens';
import { getSubjectDisplayName } from '../../utils/learningHelpers';
import { ScreenContainer } from '../../components/common/ScreenContainer';

interface SelectedFileState {
  uri: string;
  name: string;
  mimeType: string;
  sizeBytes: number | null;
  kind: 'pdf' | 'docx' | 'image' | 'text';
}

function formatBytes(bytes: number | null): string {
  if (!bytes || bytes <= 0) return 'Unknown size';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function deriveTitleFromFileName(name: string): string {
  return name
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/[_-]+/g, ' ')
    .trim()
    .slice(0, 120);
}

function inferFileKind(name: string, mime: string): SelectedFileState['kind'] {
  const lowName = name.toLowerCase();
  const lowMime = mime.toLowerCase();
  if (lowMime.includes('pdf') || lowName.endsWith('.pdf')) return 'pdf';
  if (lowMime.includes('wordprocessingml') || lowName.endsWith('.docx')) return 'docx';
  if (
    lowMime.startsWith('image/') ||
    lowName.endsWith('.jpg') ||
    lowName.endsWith('.jpeg') ||
    lowName.endsWith('.png')
  ) {
    return 'image';
  }
  return 'text';
}

export default function AddStudyMaterialScreen() {
  const router = useRouter();
  const { preferences } = usePreferences();
  const { documents, jobsByDocId, registerUploadedDocument, retryStudyDocument } = useDocuments();
  const { isTamil } = useI18n();

  const [selectedFile, setSelectedFile] = useState<SelectedFileState | null>(null);
  const [title, setTitle] = useState('');
  const [classLevel, setClassLevel] = useState<ValidClassLevel>(preferences.classLevel ?? 10);
  const [board, setBoard] = useState<ValidBoardId>(preferences.boardId ?? 'cbse');
  const [subject, setSubject] = useState<ValidSubjectId>('physics');
  const [language, setLanguage] = useState<ValidLanguage>(preferences.language ?? 'en');
  const [chapterLabel, setChapterLabel] = useState('');

  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [uploadedDocId, setUploadedDocId] = useState<string | null>(null);
  const [duplicateNotice, setDuplicateNotice] = useState(false);

  const trackedDoc = useMemo(
    () => (uploadedDocId ? documents.find((d) => d.id === uploadedDocId) ?? null : null),
    [documents, uploadedDocId]
  );
  const trackedJob = uploadedDocId ? jobsByDocId[uploadedDocId] ?? null : null;

  const validateAndApplyFile = (file: SelectedFileState) => {
    setErrorMessage(null);
    setDuplicateNotice(false);
    const maxBytes =
      file.kind === 'pdf'
        ? DEFAULT_UPLOAD_LIMITS.maxPdfSizeBytes
        : file.kind === 'docx'
          ? DEFAULT_UPLOAD_LIMITS.maxDocxSizeBytes
          : DEFAULT_UPLOAD_LIMITS.maxImageSizeBytes;

    if (file.sizeBytes !== null && file.sizeBytes > maxBytes) {
      const mbLimit = Math.round(maxBytes / (1024 * 1024));
      setErrorMessage(
        isTamil
          ? `கோப்பு அளவு வரம்பான ${mbLimit} MB-ஐ தாண்டியுள்ளது.`
          : `This file (${formatBytes(file.sizeBytes)}) exceeds the ${mbLimit} MB upload limit.`
      );
      return;
    }

    if (file.sizeBytes === 0) {
      setErrorMessage(
        isTamil ? 'தேர்ந்தெடுக்கப்பட்ட கோப்பு காலியாக உள்ளது.' : 'Selected file is empty (0 bytes).'
      );
      return;
    }

    setSelectedFile(file);
    if (!title.trim()) {
      setTitle(deriveTitleFromFileName(file.name) || 'Study Material');
    }
  };

  const handlePickDocument = async (mode: 'pdf' | 'docx') => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type:
          mode === 'pdf'
            ? 'application/pdf'
            : [
              'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
              'application/msword',
            ],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      const name = asset.name || (mode === 'pdf' ? 'document.pdf' : 'notes.docx');
      const mimeType =
        asset.mimeType ||
        (mode === 'pdf'
          ? 'application/pdf'
          : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');

      const kind = inferFileKind(name, mimeType);
      if (mode === 'docx' && name.toLowerCase().endsWith('.doc') && !name.toLowerCase().endsWith('.docx')) {
        setErrorMessage(
          isTamil
            ? 'பழைய .doc கோப்புகளுக்குப் பதிலாக .docx கோப்பைப் பதிவேற்றவும்.'
            : 'Please upload a modern .docx file instead of legacy binary .doc format.'
        );
        return;
      }

      validateAndApplyFile({
        uri: asset.uri,
        name,
        mimeType,
        sizeBytes: typeof asset.size === 'number' ? asset.size : null,
        kind,
      });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not open file picker.');
    }
  };

  const handlePickImage = async (source: 'gallery' | 'camera') => {
    try {
      if (source === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          setErrorMessage(
            isTamil
              ? 'படம் எடுக்க கேமரா அனுமதி தேவை.'
              : 'Camera permission is required to scan textbook pages.'
          );
          return;
        }
      }

      const res =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.9 })
          : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.9 });

      if (res.canceled || !res.assets?.[0]) return;
      const asset = res.assets[0];
      const name = asset.fileName || `page_${Date.now()}.jpg`;
      const mimeType = asset.mimeType || 'image/jpeg';

      validateAndApplyFile({
        uri: asset.uri,
        name,
        mimeType,
        sizeBytes: typeof asset.fileSize === 'number' ? asset.fileSize : null,
        kind: 'image',
      });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not access photo.');
    }
  };

  const handleUpload = async () => {
    if (!selectedFile || isUploading) return;
    const cleanTitle = title.trim() || deriveTitleFromFileName(selectedFile.name) || 'Study Material';

    setIsUploading(true);
    setUploadProgress(0.05);
    setErrorMessage(null);
    setDuplicateNotice(false);

    try {
      const response = await uploadDocumentFile(
        {
          fileUri: selectedFile.uri,
          fileName: selectedFile.name,
          mimeType: selectedFile.mimeType,
          title: cleanTitle,
          classLevel,
          board,
          subject,
          language,
          chapterLabel: chapterLabel.trim() || undefined,
        },
        (frac) => setUploadProgress(frac)
      );

      registerUploadedDocument(response.document, response.job);
      setUploadedDocId(response.document.id);
      setDuplicateNotice(Boolean(response.duplicate));
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Upload failed.';
      setErrorMessage(msg);
    } finally {
      setIsUploading(false);
    }
  };

  const stageDescription = (status?: string) => {
    switch (status) {
      case 'queued':
        return isTamil ? 'வரிசையில் உள்ளது...' : 'Queued for indexing...';
      case 'extracting':
        return isTamil ? 'பாடப்பகுதி பிரித்தெடுக்கப்படுகிறது...' : 'Extracting text and layout...';
      case 'ocr_processing':
        return isTamil ? 'படம் / ஸ்கேன் OCR வாசிப்பு...' : 'Running OCR on scanned pages...';
      case 'chunking':
        return isTamil ? 'அத்தியாயங்களாகப் பிரிக்கப்படுகிறது...' : 'Chunking by chapter and page...';
      case 'embedding':
        return isTamil ? 'தேடல் குறியீடு உருவாக்கப்படுகிறது...' : 'Generating retrieval index...';
      case 'indexing':
        return isTamil ? 'தரவுத்தளத்தில் சேமிக்கப்படுகிறது...' : 'Saving searchable textbook index...';
      case 'completed':
        return isTamil ? 'தயார்! கேள்விகள் கேட்கலாம்.' : 'Ready! You can read and ask Vathi now.';
      case 'failed':
        return isTamil ? 'செயலாக்கம் தோல்வியடைந்தது.' : 'Processing failed.';
      default:
        return isTamil ? 'செயலாக்கப்படுகிறது...' : 'Processing...';
    }
  };

  return (
    <ScreenContainer edges={['bottom', 'left', 'right']} contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.title, isTamil && styles.textTamil]}>
          {isTamil ? 'புதிய பாடநூல் / குறிப்பைச் சேர்' : 'Upload Textbook, Notes, or Page Photo'}
        </Text>
        <Text style={[styles.subtitle, isTamil && styles.textTamil]}>
          {isTamil
            ? 'PDF, DOCX அல்லது பக்கப் புகைப்படத்தைச் சேர்த்தால், AI Vathi அதிலிருந்து துல்லியமான ஆதாரங்களுடன் கற்பிக்கும்.'
            : 'Add PDFs, Word documents (.docx), or page photos. AI Vathi extracts text, chapters, and page references automatically.'}
        </Text>
      </View>

      {/* Source Type Picker */}
      <View style={styles.pickerGrid}>
        <TouchableOpacity
          style={styles.sourceTile}
          activeOpacity={0.85}
          onPress={() => void handlePickDocument('pdf')}
        >
          <Ionicons name="document-text-outline" size={22} color="#60A5FA" />
          <Text style={styles.sourceTitle}>PDF</Text>
          <Text style={styles.sourceSub}>{isTamil ? 'பாடநூல் PDF' : 'Textbooks & PDFs'}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.sourceTile}
          activeOpacity={0.85}
          onPress={() => void handlePickDocument('docx')}
        >
          <Ionicons name="reader-outline" size={22} color="#34D399" />
          <Text style={styles.sourceTitle}>DOCX</Text>
          <Text style={styles.sourceSub}>{isTamil ? 'Word குறிப்புகள்' : 'Word Notes'}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.sourceTile}
          activeOpacity={0.85}
          onPress={() => void handlePickImage('camera')}
        >
          <Ionicons name="camera-outline" size={22} color="#FBBF24" />
          <Text style={styles.sourceTitle}>{isTamil ? 'கேமரா' : 'Camera'}</Text>
          <Text style={styles.sourceSub}>{isTamil ? 'பக்கம் படம் பிடி' : 'Scan Page'}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.sourceTile}
          activeOpacity={0.85}
          onPress={() => void handlePickImage('gallery')}
        >
          <Ionicons name="image-outline" size={22} color="#F472B6" />
          <Text style={styles.sourceTitle}>{isTamil ? 'படம்' : 'Gallery'}</Text>
          <Text style={styles.sourceSub}>{isTamil ? 'JPG / PNG பக்கம்' : 'Photo Notes'}</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={styles.pasteLinkRow}
        activeOpacity={0.8}
        onPress={() => router.push('/(tabs)/learn')}
      >
        <Ionicons name="create-outline" size={16} color="#60A5FA" />
        <Text style={styles.pasteLinkText}>
          {isTamil
            ? 'அல்லது பாடப்பகுதியை நேரடியாக ஒட்டிப் படிக்க Teach Me திறக்க →'
            : 'Or paste a quick textbook paragraph directly in Teach Me →'}
        </Text>
      </TouchableOpacity>

      {errorMessage ? (
        <View style={styles.errorBox}>
          <Ionicons name="alert-circle-outline" size={18} color={Palette.error} />
          <Text style={styles.errorText}>{errorMessage}</Text>
        </View>
      ) : null}

      {/* Selected File Card */}
      {selectedFile ? (
        <View style={styles.fileCard}>
          <View style={styles.fileHeader}>
            <View style={styles.kindBadge}>
              <Text style={styles.kindBadgeText}>{selectedFile.kind.toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.fileName} numberOfLines={1}>
                {selectedFile.name}
              </Text>
              <Text style={styles.fileMeta}>{formatBytes(selectedFile.sizeBytes)}</Text>
            </View>
            <TouchableOpacity
              onPress={() => {
                setSelectedFile(null);
                setUploadedDocId(null);
                setErrorMessage(null);
              }}
              hitSlop={8}
            >
              <Ionicons name="close-circle-outline" size={20} color={Palette.textMuted} />
            </TouchableOpacity>
          </View>

          {/* Editable Metadata */}
          <Text style={styles.fieldLabel}>{isTamil ? 'தலைப்பு' : 'Document Title'}</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder={isTamil ? 'எ.கா: வகுப்பு 10 அறிவியல் அத்தியாயம் 2' : 'e.g., Class 10 Science Chapter 2'}
            placeholderTextColor={Palette.textMuted}
            style={styles.input}
          />

          <Text style={styles.fieldLabel}>{isTamil ? 'வகுப்பு' : 'Class Level'}</Text>
          <View style={styles.chipRow}>
            {SUPPORTED_CLASSES.map((c) => {
              const active = classLevel === c.level;
              return (
                <TouchableOpacity
                  key={c.level}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setClassLevel(c.level as ValidClassLevel)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {isTamil ? `வகுப்பு ${c.level}` : `${c.level}`}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.fieldLabel}>{isTamil ? 'கல்வி வாரியம்' : 'Curriculum Board'}</Text>
          <View style={styles.chipRow}>
            {SUPPORTED_BOARDS.map((b) => {
              const active = board === b.id;
              return (
                <TouchableOpacity
                  key={b.id}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setBoard(b.id as ValidBoardId)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{b.shortName}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.fieldLabel}>{isTamil ? 'பாடம்' : 'Subject'}</Text>
          <View style={styles.chipRow}>
            {SUPPORTED_SUBJECTS.map((s) => {
              const active = subject === s.id;
              return (
                <TouchableOpacity
                  key={s.id}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setSubject(s.id as ValidSubjectId)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {getSubjectDisplayName(s.id, isTamil)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.fieldLabel}>{isTamil ? 'மொழி' : 'Document Language'}</Text>
          <View style={styles.chipRow}>
            {[
              { id: 'en' as ValidLanguage, label: 'English' },
              { id: 'ta' as ValidLanguage, label: 'தமிழ் (Tamil)' },
              { id: 'mixed' as ValidLanguage, label: 'English + தமிழ்' },
            ].map((l) => {
              const active = language === l.id;
              return (
                <TouchableOpacity
                  key={l.id}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setLanguage(l.id)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{l.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.fieldLabel}>
            {isTamil ? 'அத்தியாயப் பெயர் (விருப்பம்)' : 'Optional Chapter Label'}
          </Text>
          <TextInput
            value={chapterLabel}
            onChangeText={setChapterLabel}
            placeholder={isTamil ? 'எ.கா: Chapter 3 Acids and Bases' : 'e.g., Chapter 3 — Acids and Bases'}
            placeholderTextColor={Palette.textMuted}
            style={styles.input}
          />

          <TouchableOpacity
            style={[styles.uploadBtn, isUploading && { opacity: 0.7 }]}
            activeOpacity={0.85}
            disabled={isUploading}
            onPress={() => void handleUpload()}
          >
            {isUploading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Ionicons name="cloud-upload-outline" size={18} color="#FFFFFF" />
            )}
            <Text style={styles.uploadBtnText}>
              {isUploading
                ? `${isTamil ? 'பதிவேற்றுகிறது' : 'Uploading'} ${Math.round(uploadProgress * 100)}%`
                : isTamil
                  ? 'பாடப்பொருளைச் சேர் & செயலாக்கு'
                  : 'Upload & Process Study Material'}
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Background Processing Status Card */}
      {trackedDoc ? (
        <View style={styles.jobCard}>
          <View style={styles.jobHeader}>
            <Text style={styles.jobTag}>
              {duplicateNotice
                ? isTamil
                  ? 'ஏற்கனவே உள்ள கோப்பு கண்டறியப்பட்டது'
                  : 'EXISTING DOCUMENT LINKED'
                : isTamil
                  ? 'செயலாக்க நிலை'
                  : 'INDEXING STATUS'}
            </Text>
            <Text style={styles.jobPct}>{trackedDoc.progressPct}%</Text>
          </View>

          <Text style={styles.jobTitle}>{trackedDoc.title}</Text>
          <Text style={styles.jobStatusText}>
            {trackedJob?.lastError || stageDescription(trackedJob?.status || trackedDoc.status)}
          </Text>

          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.max(5, Math.min(100, trackedDoc.progressPct))}%`,
                  backgroundColor:
                    trackedDoc.status === 'failed'
                      ? Palette.error
                      : trackedDoc.status === 'completed'
                        ? Palette.success
                        : Palette.brandPrimary,
                },
              ]}
            />
          </View>

          {trackedDoc.status === 'failed' ? (
            <View style={styles.failedBox}>
              <Text style={styles.failedMsg}>
                {trackedDoc.errorMessage || 'Document processing failed.'}
              </Text>
              <TouchableOpacity
                style={styles.retryBtn}
                onPress={() => void retryStudyDocument(trackedDoc.id)}
              >
                <Text style={styles.retryBtnText}>{isTamil ? 'மீண்டும் முயற்சி' : 'Retry Processing'}</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {trackedDoc.status === 'completed' ? (
            <View style={styles.completedActions}>
              <TouchableOpacity
                style={styles.actionPrimary}
                onPress={() => router.replace(`/(materials)/reader/${trackedDoc.id}`)}
              >
                <Text style={styles.actionPrimaryText}>
                  {isTamil ? 'வாசிப்பானில் திற' : 'Open Reader'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.actionSecondary}
                onPress={() =>
                  router.replace({
                    pathname: '/(materials)/ask',
                    params: { docId: trackedDoc.id, mode: 'document' },
                  })
                }
              >
                <Text style={styles.actionSecondaryText}>
                  {isTamil ? 'வாத்தியிடம் கேள்' : 'Ask Vathi'}
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.leaveNoteBtn}
              onPress={() => router.replace('/(tabs)/materials')}
            >
              <Text style={styles.leaveNoteText}>
                {isTamil
                  ? 'நீங்கள் இப்போது வெளியேறலாம் — பின்னணியில் செயலாக்கம் தொடரும் (Materials திறக்க →)'
                  : 'You can safely leave this screen — indexing continues in Materials Library →'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 10,
    paddingBottom: 40,
    gap: 16,
  },
  header: {
    gap: 6,
  },
  title: {
    fontSize: Typography.h2.fontSize,
    fontWeight: Typography.h2.fontWeight,
    color: Palette.textPrimary,
  },
  subtitle: {
    fontSize: 13.5,
    lineHeight: 20,
    color: Palette.textSecondary,
  },
  textTamil: {
    lineHeight: 24,
  },
  pickerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  sourceTile: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    padding: 14,
    gap: 5,
  },
  sourceTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.textPrimary,
  },
  sourceSub: {
    fontSize: 12,
    color: Palette.textSecondary,
  },
  pasteLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Palette.surfaceSubtle,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    padding: 12,
  },
  pasteLinkText: {
    fontSize: 12.5,
    color: '#93C5FD',
    fontWeight: '600',
    flex: 1,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: Palette.errorBg,
    borderWidth: 1,
    borderColor: Palette.errorBorder,
    borderRadius: Radii.md,
    padding: 12,
  },
  errorText: {
    color: '#FCA5A5',
    fontSize: 13,
    lineHeight: 19,
    flex: 1,
  },
  fileCard: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    borderRadius: Radii.lg,
    padding: 16,
    gap: 12,
  },
  fileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
  kindBadge: {
    backgroundColor: Palette.brandLight,
    borderWidth: 1,
    borderColor: Palette.brandPrimary,
    borderRadius: Radii.sm,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  kindBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#60A5FA',
  },
  fileName: {
    fontSize: 14.5,
    fontWeight: '700',
    color: Palette.textPrimary,
  },
  fileMeta: {
    fontSize: 12,
    color: Palette.textMuted,
  },
  fieldLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Palette.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: Palette.surfaceSubtle,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: Palette.textPrimary,
    fontSize: 14,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    backgroundColor: Palette.surfaceSubtle,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipActive: {
    backgroundColor: Palette.brandLight,
    borderColor: Palette.brandPrimary,
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Palette.textSecondary,
  },
  chipTextActive: {
    color: '#93C5FD',
  },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Palette.brandPrimary,
    borderRadius: Radii.md,
    paddingVertical: 14,
    marginTop: 4,
  },
  uploadBtnText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '700',
  },
  jobCard: {
    backgroundColor: Palette.surfaceElevated,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    borderRadius: Radii.lg,
    padding: 16,
    gap: 10,
  },
  jobHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  jobTag: {
    fontSize: 11,
    fontWeight: '800',
    color: '#60A5FA',
    letterSpacing: 0.7,
  },
  jobPct: {
    fontSize: 13,
    fontWeight: '800',
    color: Palette.textPrimary,
  },
  jobTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Palette.textPrimary,
  },
  jobStatusText: {
    fontSize: 13,
    color: Palette.textSecondary,
  },
  progressTrack: {
    height: 8,
    backgroundColor: Palette.surfaceSubtle,
    borderRadius: Radii.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: Radii.full,
  },
  failedBox: {
    gap: 8,
    marginTop: 4,
  },
  failedMsg: {
    color: '#FCA5A5',
    fontSize: 12.5,
  },
  retryBtn: {
    backgroundColor: Palette.error,
    paddingVertical: 10,
    borderRadius: Radii.md,
    alignItems: 'center',
  },
  retryBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  completedActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  actionPrimary: {
    flex: 1,
    backgroundColor: Palette.brandPrimary,
    borderRadius: Radii.md,
    paddingVertical: 11,
    alignItems: 'center',
  },
  actionPrimaryText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
  },
  actionSecondary: {
    flex: 1,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    borderRadius: Radii.md,
    paddingVertical: 11,
    alignItems: 'center',
  },
  actionSecondaryText: {
    color: Palette.textPrimary,
    fontSize: 13.5,
    fontWeight: '700',
  },
  leaveNoteBtn: {
    paddingTop: 4,
  },
  leaveNoteText: {
    color: '#93C5FD',
    fontSize: 12.5,
    fontWeight: '600',
    lineHeight: 18,
  },
});

