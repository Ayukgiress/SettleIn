import { useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Alert, TextInput, Modal, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTimelineStore } from '@/store/timeline.store';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { caBcPack } from '@settlein/country-packs';

const DOC_TYPES = [
  'Passport', 'Permit / COPR', 'ID Card', 'Bank Statement',
  'Insurance', 'Tax Document', 'Employment Letter', 'Other',
];

interface DocMeta {
  type: string;
  expiryDate: string; // ISO date string or ''
  note: string;
}

interface DocEntry {
  compositeKey: string;
  itemKey: string;
  docKey: string;
  uri: string;
  meta?: DocMeta;
}

// All document keys required across all pack items
function getAllRequiredDocs(): Record<string, string[]> {
  const map: Record<string, string[]> = {};
  for (const item of caBcPack.items) {
    if (item.documents?.length) map[item.key] = item.documents;
  }
  return map;
}

function isExpiringSoon(iso: string): boolean {
  if (!iso) return false;
  const diff = new Date(iso).getTime() - Date.now();
  return diff > 0 && diff < 30 * 86_400_000;
}

function isExpired(iso: string): boolean {
  if (!iso) return false;
  return new Date(iso).getTime() < Date.now();
}

export default function DocumentsScreen() {
  const insets = useSafeAreaInsets();
  const tabBarH = 68 + Math.max(insets.bottom, 6);
  const documentAttachments = useTimelineStore((s) => s.documentAttachments);
  const removeDocumentAttachment = useTimelineStore((s) => s.removeDocumentAttachment);
  const setDocumentStatus = useTimelineStore((s) => s.setDocumentStatus);
  const items = useTimelineStore((s) => s.items);

  const [docMetas, setDocMetas] = useState<Record<string, DocMeta>>({});
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<DocMeta>({ type: 'Other', expiryDate: '', note: '' });
  const [previewUri, setPreviewUri] = useState<string | null>(null);

  const docs: DocEntry[] = Object.entries(documentAttachments).map(([key, uri]) => {
    const [itemKey, ...rest] = key.split(':');
    return { compositeKey: key, itemKey, docKey: rest.join(':'), uri, meta: docMetas[key] };
  });

  // Group by item
  const grouped = docs.reduce<Record<string, DocEntry[]>>((acc, d) => {
    (acc[d.itemKey] ??= []).push(d);
    return acc;
  }, {});

  const sections = Object.entries(grouped).map(([itemKey, entries]) => ({
    itemKey,
    title: items.find((i) => i.key === itemKey)?.title ?? itemKey,
    entries,
  }));

  // Tasks missing required documents
  const requiredDocs = getAllRequiredDocs();
  const missingTasks = items
    .filter((item) => item.status !== 'completed')
    .filter((item) => {
      const required = requiredDocs[item.key] ?? [];
      return required.some((doc) => !documentAttachments[`${item.key}:${doc}`]);
    })
    .slice(0, 5);

  const openEdit = (compositeKey: string) => {
    setEditingKey(compositeKey);
    setEditForm(docMetas[compositeKey] ?? { type: 'Other', expiryDate: '', note: '' });
  };

  const saveEdit = () => {
    if (!editingKey) return;
    setDocMetas((prev) => ({ ...prev, [editingKey]: editForm }));
    setEditingKey(null);
  };

  const deleteDoc = (doc: DocEntry) => {
    Alert.alert('Delete document', 'Remove this attachment?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: () => {
          removeDocumentAttachment(doc.itemKey, doc.docKey);
          setDocumentStatus(doc.itemKey, doc.docKey, 'need');
          setDocMetas((prev) => {
            const next = { ...prev };
            delete next[doc.compositeKey];
            return next;
          });
        },
      },
    ]);
  };

  return (
    <View style={s.screen}>
      <LinearGradient
        colors={[colors.navBg, '#243258']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={s.header}
      >
        <SafeAreaView edges={['top']}>
          <Text style={s.headerTitle}>Document Vault</Text>
          <Text style={s.headerSub}>
            {docs.length} file{docs.length !== 1 ? 's' : ''} · {sections.length} task{sections.length !== 1 ? 's' : ''}
          </Text>
        </SafeAreaView>
      </LinearGradient>

      <FlatList
        data={sections}
        keyExtractor={(item) => item.itemKey}
        contentContainerStyle={[s.list, { paddingBottom: tabBarH + spacing.md }]}
        ListHeaderComponent={
          <>
            {missingTasks.length > 0 && (
              <View style={s.missingCard}>
                <Text style={s.missingTitle}>⚠️  Tasks missing documents</Text>
                {missingTasks.map((task) => (
                  <Text key={task.key} style={s.missingItem}>• {task.title}</Text>
                ))}
              </View>
            )}
            {docs.length === 0 && (
              <View style={s.empty}>
                <Text style={s.emptyIcon}>📂</Text>
                <Text style={s.emptyTitle}>No documents yet</Text>
                <Text style={s.emptySub}>Attach photos to checklist items and they'll appear here.</Text>
              </View>
            )}
          </>
        }
        renderItem={({ item: section }) => (
          <View style={s.section}>
            <Text style={s.sectionTitle}>{section.title}</Text>
            <View style={s.grid}>
              {section.entries.map((doc) => {
                const meta = docMetas[doc.compositeKey];
                const expiring = meta?.expiryDate ? isExpiringSoon(meta.expiryDate) : false;
                const expired = meta?.expiryDate ? isExpired(meta.expiryDate) : false;
                return (
                  <View key={doc.compositeKey} style={s.thumbWrap}>
                    <TouchableOpacity
                      style={[s.thumb, expired && s.thumbExpired, expiring && s.thumbExpiring]}
                      onPress={() => setPreviewUri(doc.uri)}
                      activeOpacity={0.8}
                    >
                      <Image source={{ uri: doc.uri }} style={s.thumbImg} contentFit="cover" />
                      {(expired || expiring) && (
                        <View style={[s.expiryBadge, expired ? s.expiredBadge : s.expiringBadge]}>
                          <Text style={s.expiryBadgeText}>{expired ? 'Expired' : 'Expiring'}</Text>
                        </View>
                      )}
                    </TouchableOpacity>
                    <Text style={s.thumbLabel} numberOfLines={1}>{doc.docKey.replace(/_/g, ' ')}</Text>
                    {meta?.type && meta.type !== 'Other' && (
                      <Text style={s.thumbType}>{meta.type}</Text>
                    )}
                    <View style={s.thumbActions}>
                      <TouchableOpacity onPress={() => openEdit(doc.compositeKey)}>
                        <Text style={s.thumbAction}>✏️</Text>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => deleteDoc(doc)}>
                        <Text style={s.thumbAction}>🗑️</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        )}
      />

      {/* Edit metadata modal */}
      <Modal visible={!!editingKey} transparent animationType="slide">
        <View style={s.modalOverlay}>
          <View style={s.modalCard}>
            <Text style={s.modalTitle}>Document details</Text>
            <Text style={s.modalLabel}>Type</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.typeRow}>
              {DOC_TYPES.map((t) => (
                <TouchableOpacity
                  key={t}
                  style={[s.typePill, editForm.type === t && s.typePillActive]}
                  onPress={() => setEditForm((f) => ({ ...f, type: t }))}
                >
                  <Text style={[s.typePillText, editForm.type === t && s.typePillTextActive]}>{t}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <Text style={s.modalLabel}>Expiry date (YYYY-MM-DD)</Text>
            <TextInput
              style={s.input}
              value={editForm.expiryDate}
              onChangeText={(v) => setEditForm((f) => ({ ...f, expiryDate: v }))}
              placeholder="e.g. 2027-03-15"
              placeholderTextColor={colors.textMuted}
            />
            <Text style={s.modalLabel}>Note</Text>
            <TextInput
              style={[s.input, s.inputMulti]}
              value={editForm.note}
              onChangeText={(v) => setEditForm((f) => ({ ...f, note: v }))}
              placeholder="Optional note"
              placeholderTextColor={colors.textMuted}
              multiline
            />
            <View style={s.modalActions}>
              <TouchableOpacity style={s.modalCancel} onPress={() => setEditingKey(null)}>
                <Text style={s.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.modalSave} onPress={saveEdit}>
                <Text style={s.modalSaveText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Preview modal */}
      <Modal visible={!!previewUri} transparent animationType="fade">
        <TouchableOpacity style={s.previewOverlay} onPress={() => setPreviewUri(null)} activeOpacity={1}>
          {previewUri && (
            <Image source={{ uri: previewUri }} style={s.previewImg} contentFit="contain" />
          )}
          <Text style={s.previewClose}>✕ Close</Text>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const THUMB = 100;

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  header: { paddingBottom: spacing.md, paddingHorizontal: spacing.md },
  headerTitle: { ...typography.h2, color: '#fff', marginTop: spacing.xs },
  headerSub: { ...typography.caption, color: 'rgba(255,255,255,0.55)', marginTop: 2 },

  missingCard: {
    margin: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.warningLight,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.warning,
  },
  missingTitle: { ...typography.label, color: colors.warning, marginBottom: spacing.xs },
  missingItem: { ...typography.bodySmall, color: colors.text, marginTop: 2 },

  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, marginTop: 60 },
  emptyIcon: { fontSize: 48, marginBottom: spacing.md },
  emptyTitle: { ...typography.h3, color: colors.text, marginBottom: spacing.xs },
  emptySub: { ...typography.body, color: colors.textMuted, textAlign: 'center', lineHeight: 22 },

  list: { padding: spacing.md },
  section: { marginBottom: spacing.lg },
  sectionTitle: {
    ...typography.label,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    fontSize: 11,
    letterSpacing: 0.7,
    marginBottom: spacing.sm,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },

  thumbWrap: { width: THUMB, alignItems: 'center' },
  thumb: {
    width: THUMB,
    height: THUMB,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  thumbExpired: { borderColor: colors.danger, borderWidth: 2 },
  thumbExpiring: { borderColor: colors.warning, borderWidth: 2 },
  thumbImg: { width: THUMB, height: THUMB },
  expiryBadge: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    paddingVertical: 2, alignItems: 'center',
  },
  expiredBadge: { backgroundColor: colors.danger },
  expiringBadge: { backgroundColor: colors.warning },
  expiryBadgeText: { fontSize: 9, fontWeight: '700', color: '#fff' },
  thumbLabel: { ...typography.caption, color: colors.textSecondary, marginTop: 3, fontSize: 10, textAlign: 'center' },
  thumbType: { fontSize: 9, color: colors.primary, fontWeight: '600', textAlign: 'center' },
  thumbActions: { flexDirection: 'row', gap: 8, marginTop: 2 },
  thumbAction: { fontSize: 14 },

  // Edit modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: spacing.lg,
    paddingBottom: spacing.xl,
  },
  modalTitle: { ...typography.h3, color: colors.text, marginBottom: spacing.md },
  modalLabel: { ...typography.label, color: colors.textSecondary, marginBottom: spacing.xs, marginTop: spacing.sm },
  typeRow: { marginBottom: spacing.xs },
  typePill: {
    paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: 16, borderWidth: 1, borderColor: colors.border,
    marginRight: spacing.xs, backgroundColor: colors.bg,
  },
  typePillActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  typePillText: { fontSize: 12, color: colors.text },
  typePillTextActive: { color: '#fff', fontWeight: '600' },
  input: {
    borderWidth: 1, borderColor: colors.border, borderRadius: 10,
    padding: spacing.sm, color: colors.text, fontSize: 14,
    backgroundColor: colors.bg,
  },
  inputMulti: { height: 72, textAlignVertical: 'top' },
  modalActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
  modalCancel: {
    flex: 1, borderRadius: 12, borderWidth: 1, borderColor: colors.border,
    paddingVertical: 14, alignItems: 'center',
  },
  modalCancelText: { ...typography.label, color: colors.textSecondary },
  modalSave: {
    flex: 2, borderRadius: 12, backgroundColor: colors.primary,
    paddingVertical: 14, alignItems: 'center',
  },
  modalSaveText: { ...typography.label, color: '#fff' },

  // Preview modal
  previewOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.92)',
    alignItems: 'center', justifyContent: 'center',
  },
  previewImg: { width: '90%', height: '75%' },
  previewClose: { color: '#fff', marginTop: spacing.lg, fontSize: 16, fontWeight: '600' },
});
