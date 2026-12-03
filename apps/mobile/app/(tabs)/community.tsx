import { useCallback, useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  TextInput, KeyboardAvoidingView, Platform, Modal, ScrollView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { useNetwork } from '@/hooks/useNetwork';
import { getQuestions, submitQuestion } from '@/api/community';
import { useCommunityStore } from '@/store/community.store';
import { QuestionCard } from '@/components/community/QuestionCard';
import type { CommunityQuestion } from '@/api/community';

const TAGS = ['housing', 'health', 'work', 'banking', 'documents', 'education'];

export default function CommunityScreen() {
  const { online } = useNetwork();
  const insets = useSafeAreaInsets();
  const tabBarH = 68 + Math.max(insets.bottom, 6);

  // Deep-link: ?search=<query> from chat screen
  const { search: deepSearch } = useLocalSearchParams<{ search?: string }>();

  const { questions, status, error, setQuestions, upsertQuestion, setStatus } = useCommunityStore();

  const [search, setSearch] = useState(deepSearch ?? '');
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showSubmit, setShowSubmit] = useState(false);

  // Submit form state
  const [qTitle, setQTitle] = useState('');
  const [qBody, setQBody] = useState('');
  const [qTags, setQTags] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    if (!online) return;
    setStatus('loading');
    try {
      const res = await getQuestions({ tag: activeTag ?? undefined, search: search || undefined });
      setQuestions(res.questions);
      setStatus('success');
    } catch {
      setStatus('error', 'Could not load questions');
    }
  }, [online, activeTag, search]);

  useEffect(() => { void load(); }, [load]);

  // Apply deep-link search on mount
  useEffect(() => {
    if (deepSearch) setSearch(deepSearch);
  }, [deepSearch]);

  const handleSubmit = async () => {
    if (!qTitle.trim()) return;
    setSubmitting(true);
    try {
      const q = await submitQuestion({ title: qTitle.trim(), body: qBody.trim(), tags: qTags });
      upsertQuestion(q);
      setShowSubmit(false);
      setQTitle(''); setQBody(''); setQTags([]);
      setExpandedId(q.id);
    } catch {
      // non-fatal — keep modal open
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = questions.filter((q) => {
    const matchSearch = !search || q.title.toLowerCase().includes(search.toLowerCase());
    const matchTag = !activeTag || q.tags.includes(activeTag);
    return matchSearch && matchTag;
  });

  const renderItem = ({ item }: { item: CommunityQuestion }) => (
    <QuestionCard
      question={item}
      expanded={expandedId === item.id}
      onPress={() => setExpandedId((prev) => (prev === item.id ? null : item.id))}
    />
  );

  return (
    <View style={s.screen}>
      {/* Header */}
      <LinearGradient
        colors={[colors.navBg, '#243258']}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={s.header}
      >
        <SafeAreaView edges={['top']}>
          <View style={s.headerRow}>
            <View>
              <Text style={s.headerTitle}>Community Q&A</Text>
              <Text style={s.headerSub}>Answers from settlement workers & neighbours</Text>
            </View>
            <TouchableOpacity
              style={s.askBtn}
              onPress={() => setShowSubmit(true)}
              activeOpacity={0.8}
              disabled={!online}
            >
              <Text style={s.askBtnText}>+ Ask</Text>
            </TouchableOpacity>
          </View>

          {/* Search */}
          <View style={s.searchRow}>
            <TextInput
              style={s.searchInput}
              placeholder="Search questions…"
              placeholderTextColor="rgba(255,255,255,0.45)"
              value={search}
              onChangeText={setSearch}
              returnKeyType="search"
            />
          </View>

          {/* Tag filters */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={s.tagScroll}
          >
            <TouchableOpacity
              style={[s.tagChip, !activeTag && s.tagChipActive]}
              onPress={() => setActiveTag(null)}
            >
              <Text style={[s.tagChipText, !activeTag && s.tagChipTextActive]}>All</Text>
            </TouchableOpacity>
            {TAGS.map((tag) => (
              <TouchableOpacity
                key={tag}
                style={[s.tagChip, activeTag === tag && s.tagChipActive]}
                onPress={() => setActiveTag((prev) => (prev === tag ? null : tag))}
              >
                <Text style={[s.tagChipText, activeTag === tag && s.tagChipTextActive]}>
                  {tag}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </SafeAreaView>
      </LinearGradient>

      {/* Offline banner */}
      {!online && (
        <View style={s.offlineBanner}>
          <Text style={s.offlineBannerText}>📴  Showing cached questions — you're offline</Text>
        </View>
      )}

      {/* List */}
      {status === 'loading' && questions.length === 0 ? (
        <View style={s.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : status === 'error' && questions.length === 0 ? (
        <View style={s.center}>
          <Text style={s.emptyIcon}>⚠️</Text>
          <Text style={s.emptyText}>{error}</Text>
          <TouchableOpacity style={s.retryBtn} onPress={load}>
            <Text style={s.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : filtered.length === 0 ? (
        <View style={s.center}>
          <Text style={s.emptyIcon}>💬</Text>
          <Text style={s.emptyText}>No questions yet. Be the first to ask!</Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={[s.list, { paddingBottom: tabBarH + spacing.md }]}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Submit modal */}
      <Modal visible={showSubmit} animationType="slide" presentationStyle="pageSheet">
        <KeyboardAvoidingView
          style={s.modal}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <SafeAreaView edges={['top']} style={s.modalInner}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Ask the community</Text>
              <TouchableOpacity onPress={() => setShowSubmit(false)}>
                <Text style={s.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={s.modalBody} keyboardShouldPersistTaps="handled">
              <Text style={s.fieldLabel}>Question *</Text>
              <TextInput
                style={s.fieldInput}
                placeholder="What do you need help with?"
                placeholderTextColor={colors.textMuted}
                value={qTitle}
                onChangeText={setQTitle}
                maxLength={200}
              />

              <Text style={s.fieldLabel}>Details (optional)</Text>
              <TextInput
                style={[s.fieldInput, s.fieldTextarea]}
                placeholder="Add more context…"
                placeholderTextColor={colors.textMuted}
                value={qBody}
                onChangeText={setQBody}
                multiline
                maxLength={1000}
                textAlignVertical="top"
              />

              <Text style={s.fieldLabel}>Tags</Text>
              <View style={s.tagPicker}>
                {TAGS.map((tag) => (
                  <TouchableOpacity
                    key={tag}
                    style={[s.tagChipModal, qTags.includes(tag) && s.tagChipModalActive]}
                    onPress={() =>
                      setQTags((prev) =>
                        prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
                      )
                    }
                  >
                    <Text style={[s.tagChipModalText, qTags.includes(tag) && s.tagChipModalTextActive]}>
                      {tag}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity
                style={[s.submitBtn, (!qTitle.trim() || submitting) && s.submitBtnDisabled]}
                onPress={handleSubmit}
                disabled={!qTitle.trim() || submitting}
                activeOpacity={0.8}
              >
                <Text style={s.submitBtnText}>{submitting ? 'Posting…' : 'Post question'}</Text>
              </TouchableOpacity>
            </ScrollView>
          </SafeAreaView>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },

  // Header
  header: { paddingBottom: spacing.sm },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
  },
  headerTitle: { ...typography.h2, color: '#fff' },
  headerSub: { ...typography.caption, color: 'rgba(255,255,255,0.55)', marginTop: 2 },
  askBtn: {
    backgroundColor: '#fff',
    borderRadius: 20,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
  },
  askBtnText: { ...typography.label, color: colors.primary, fontSize: 13 },

  // Search
  searchRow: { paddingHorizontal: spacing.md, marginBottom: spacing.sm },
  searchInput: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 10,
    paddingHorizontal: spacing.md,
    paddingVertical: 9,
    color: '#fff',
    ...typography.body,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },

  // Tag filter row
  tagScroll: { paddingHorizontal: spacing.md, gap: spacing.xs, paddingBottom: spacing.sm },
  tagChip: {
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 5,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  tagChipActive: { backgroundColor: '#fff' },
  tagChipText: { ...typography.caption, color: 'rgba(255,255,255,0.75)', fontWeight: '600' },
  tagChipTextActive: { color: colors.primary },

  // Offline
  offlineBanner: {
    backgroundColor: colors.warningLight,
    borderBottomWidth: 1,
    borderBottomColor: colors.warning,
    padding: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  offlineBannerText: { ...typography.caption, color: colors.warning, fontWeight: '600' },

  // List
  list: { padding: spacing.md },

  // Empty / loading
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  emptyIcon: { fontSize: 36, marginBottom: spacing.sm },
  emptyText: { ...typography.body, color: colors.textSecondary, textAlign: 'center' },
  retryBtn: {
    marginTop: spacing.md,
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  retryText: { ...typography.label, color: '#fff' },

  // Modal
  modal: { flex: 1, backgroundColor: colors.bg },
  modalInner: { flex: 1 },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: { ...typography.h3, color: colors.text },
  modalClose: { fontSize: 18, color: colors.textMuted, padding: spacing.xs },
  modalBody: { padding: spacing.md, gap: spacing.sm },
  fieldLabel: { ...typography.label, color: colors.textSecondary, marginBottom: 4 },
  fieldInput: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    ...typography.body,
    color: colors.text,
  },
  fieldTextarea: { minHeight: 100, paddingTop: 10 },
  tagPicker: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  tagChipModal: {
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tagChipModalActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  tagChipModalText: { ...typography.caption, color: colors.textSecondary, fontWeight: '600' },
  tagChipModalTextActive: { color: colors.primary },
  submitBtn: {
    marginTop: spacing.md,
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  submitBtnDisabled: { backgroundColor: colors.border },
  submitBtnText: { ...typography.label, color: '#fff', fontSize: 15 },
});
