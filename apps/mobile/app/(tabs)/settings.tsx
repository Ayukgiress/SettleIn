import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  Linking,
  Modal,
  ActivityIndicator,
  FlatList,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { t } from '@/i18n';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { usePackStore } from '@/store/pack.store';
import { useTimelineStore } from '@/store/timeline.store';
import { useProfileStore } from '@/store/profile.store';
import { useAuthStore } from '@/store/auth.store';
import { useSettingsStore } from '@/store/settings.store';
import { updateProfile } from '@/api/profile';
import Constants from 'expo-constants';
import { DEMO_MODE } from '@/lib/demo';
import { useSync } from '@/hooks/useSync';
import { useNetwork } from '@/hooks/useNetwork';
import { NotificationPreferences } from '@/components/settings/NotificationPreferences';
import type { PermitType, UserProfile } from '@/store/profile.store';
import { useTheme } from '@/hooks/useTheme';

const PRIVACY_URL = 'https://settlein.ca/privacy';

const REGIONS = [
  { id: 'BC', label: 'British Columbia' },
  { id: 'ON', label: 'Ontario'          },
  { id: 'AB', label: 'Alberta'          },
] as const;

const STATUSES = [
  { id: 'abroad',       label: "Still abroad"  },
  { id: 'just_arrived', label: 'Just arrived'  },
  { id: 'settled',      label: 'Settled'       },
] as const;

const PERMITS = [
  { id: 'work_permit',      label: 'Work permit'       },
  { id: 'study_permit',     label: 'Study permit'      },
  { id: 'open_work_permit', label: 'Open work permit'  },
  { id: 'pr',               label: 'Permanent resident'},
  { id: 'visitor',          label: 'Visitor'           },
  { id: 'other',            label: 'Other'             },
] as const;

const LANGUAGES = [
  { id: 'en', label: 'English'  },
  { id: 'fr', label: 'Français' },
] as const;

export default function SettingsScreen() {
  const router = useRouter();
  const profile = useProfileStore((s) => s.profile);
  const language = useSettingsStore((s) => s.language);
  const setLanguage = useSettingsStore((s) => s.setLanguage);
  const themeMode = useSettingsStore((s) => s.themeMode);
  const setThemeMode = useSettingsStore((s) => s.setThemeMode);
  const deviceId = useSettingsStore((s) => s.deviceId);
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const { colors: tc } = useTheme();
  const { online } = useNetwork();
  const { pendingCount, lastSyncedAt, sync } = useSync();
  const [syncing, setSyncing] = useState(false);
  const [editing, setEditing] = useState(false);
  const [pickerField, setPickerField] = useState<string | null>(null);
  const [pickerOptions, setPickerOptions] = useState<readonly { id: string; label: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  const [draft, setDraftState] = useState({
    region:      profile?.region      ?? '',
    status:      profile?.status      ?? 'abroad',
    arrivalDate: profile?.arrivalDate ?? '',
    permitType:  profile?.permitType  ?? 'work_permit',
    language:    (profile?.language    ?? language) as 'en' | 'fr',
  });

  const setDraft = (field: string, value: string) => {
    setDraftState((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);
    setSaveMessage(null);
    try {
      const regionChanged = draft.region !== profile.region;

      await updateProfile({
        destinationRegion: draft.region,
        status: draft.status === 'just_arrived' ? 'worker' : draft.status === 'settled' ? 'resident' : 'visitor',
        arrivalDate: draft.arrivalDate,
        permitType: draft.permitType === 'pr' ? 'pr_card' : draft.permitType === 'open_work_permit' ? 'work_permit' : draft.permitType,
      });

      const updated: UserProfile = {
        ...profile, country: 'CA', region: draft.region,
        arrivalDate: draft.arrivalDate || null,
        status: draft.status as 'abroad' | 'just_arrived' | 'settled',
        permitType: draft.permitType as PermitType,
        language: draft.language,
      };
      useProfileStore.getState().setProfile(updated);

      if (draft.language !== language) {
        setLanguage(draft.language);
      }
      if (regionChanged) {
        await usePackStore.getState().fetchPack('CA', draft.region);
        await useTimelineStore.getState().fetchTimeline();
      }

      setSaveMessage(t('settings.saved'));
      setEditing(false);
    } catch {
      setSaveMessage(t('common.error'));
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    try {
      const { unregisterPushToken } = await import('@/api/profile');
      await unregisterPushToken(deviceId);
    } catch { /* best effort — sign out even when offline */ }
    await clearAuth();
    router.replace(DEMO_MODE ? '/(onboarding)' : '/(auth)/login');
  };

  const handleSync = async () => {
    if (syncing || !online) return;
    setSyncing(true);
    try { await sync(); } catch { /* non-fatal */ } finally { setSyncing(false); }
  };

  const handleDelete = async () => {
    try {
      const { unregisterPushToken } = await import('@/api/profile');
      await unregisterPushToken(deviceId);
    } catch { /* best effort */ }
    try {
      const { deleteAccount } = await import('@/api/profile');
      await deleteAccount();
    } catch { /* proceed regardless */ }
    await clearAuth();
    router.replace(DEMO_MODE ? '/(onboarding)' : '/(auth)/login');
  };

  const appVersion  = Constants.expoConfig?.version ?? '1.0.0';
  const regionLabel = REGIONS.find((r) => r.id === profile?.region)?.label ?? profile?.region ?? '—';
  const statusLabel = STATUSES.find((s) => s.id === profile?.status)?.label ?? '—';
  const permitLabel = PERMITS.find((p) => p.id === profile?.permitType)?.label ?? '—';
  const displayName = profile?.name || profile?.email?.split('@')[0] || '—';
  const initials = (profile?.name || profile?.email || 'S')
    .split(' ').map((w) => w[0] ?? '').slice(0, 2).join('').toUpperCase() || 'S';

  const openPicker = (field: string, options: readonly { id: string; label: string }[]) => {
    setPickerField(field);
    setPickerOptions(options);
  };

  const closePicker = () => setPickerField(null);

  const selectPickerOption = (id: string) => {
    if (pickerField) setDraft(pickerField, id);
    closePicker();
  };

  return (
    <View style={[s.screen, { backgroundColor: tc.bg }]}>
      <SafeAreaView edges={['top']} style={s.hero}>
        <View style={s.avatarRing}>
          <View style={s.avatar}>
            <Text style={s.avatarText}>{initials}</Text>
          </View>
        </View>
        <Text style={s.heroName}>{displayName}</Text>
        <Text style={s.heroEmail}>{profile?.email ?? '—'}</Text>
        <View style={s.heroBadge}>
          <Text style={s.heroBadgeText}>{statusLabel}</Text>
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>

        {/* ── Profile info card ── */}
        <SectionTitle label={t('settings.profile')} />
        <View style={s.card}>
          <InfoRow icon="📍" label={t('settings.region')}      value={regionLabel}                />
          <RowDivider />
          <InfoRow icon="🛂" label={t('settings.status')}      value={statusLabel}                />
          <RowDivider />
          <InfoRow icon="📅" label={t('settings.arrivalDate')} value={profile?.arrivalDate ?? '—'} />
          <RowDivider />
          <InfoRow icon="🪪" label={t('settings.permitType')}  value={permitLabel}                />
          <RowDivider />
          <InfoRow icon="🌐" label={t('settings.language')}    value={LANGUAGES.find((l) => l.id === (profile?.language ?? language))?.label ?? '—'} />
        </View>

        {!editing && (
          <TouchableOpacity style={s.editBtn} onPress={() => {
          setDraftState({
            region:      profile?.region      ?? '',
            status:      profile?.status      ?? 'abroad',
            arrivalDate: profile?.arrivalDate ?? '',
            permitType:  profile?.permitType  ?? 'work_permit',
            language:    (profile?.language    ?? language) as 'en' | 'fr',
          });
          setEditing(true);
        }} accessibilityRole="button">
            <Text style={s.editBtnText}>✎  {t('settings.editProfile')}</Text>
          </TouchableOpacity>
        )}

        {/* ── Edit form ── */}
        {editing && (
          <>
            <SectionTitle label={t('settings.editProfile')} />
            <View style={s.card}>
              <FieldRow label={t('settings.region')}      value={draft.region}      options={REGIONS}   onOpen={() => openPicker('region', REGIONS)} />
              <RowDivider />
              <FieldRow label={t('settings.status')}      value={draft.status}      options={STATUSES}  onOpen={() => openPicker('status', STATUSES)} />
              <RowDivider />
              <DateRow label={t('settings.arrivalDate')} value={draft.arrivalDate} onChange={(v) => setDraft('arrivalDate', v)} />
              <RowDivider />
              <FieldRow label={t('settings.permitType')}  value={draft.permitType}  options={PERMITS}   onOpen={() => openPicker('permitType', PERMITS)} />
              <RowDivider />
              <FieldRow label={t('settings.language')}    value={draft.language}    options={LANGUAGES} onOpen={() => openPicker('language', LANGUAGES)} />            </View>
            <View style={s.actionRow}>
              <TouchableOpacity style={s.cancelBtn} onPress={() => setEditing(false)} accessibilityRole="button">
                <Text style={s.cancelBtnText}>{t('common.cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.saveBtn} onPress={handleSave} disabled={saving} accessibilityRole="button">
                <Text style={s.saveBtnText}>{saving ? t('common.loading') : t('common.save')}</Text>
              </TouchableOpacity>
            </View>
            {saveMessage && <Text style={s.saveMsg}>{saveMessage}</Text>}
          </>
        )}

        {/* ── Appearance ── */}
        <SectionTitle label="Appearance" />
        <View style={s.langRow}>
          {(['system', 'light', 'dark'] as const).map((mode) => (
            <TouchableOpacity
              key={mode}
              style={[s.langChip, themeMode === mode && s.langChipActive]}
              onPress={() => setThemeMode(mode)}
              accessibilityRole="button"
              accessibilityState={{ selected: themeMode === mode }}
            >
              <Text style={[s.langChipText, themeMode === mode && s.langChipTextActive]}>
                {mode === 'system' ? '⚙️ System' : mode === 'light' ? '☀️ Light' : '🌙 Dark'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Language quick-switch ── */}
        <SectionTitle label={t('settings.language')} />
        <View style={s.langRow}>
          {LANGUAGES.map((l) => (
            <TouchableOpacity
              key={l.id}
              style={[s.langChip, language === l.id && s.langChipActive]}
              onPress={() => {
                setLanguage(l.id);
                void updateProfile({ destinationRegion: profile?.region ?? '', status: 'visitor', arrivalDate: profile?.arrivalDate ?? '', permitType: profile?.permitType ?? 'work_permit' }).catch(() => {});
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: language === l.id }}
            >
              <Text style={[s.langChipText, language === l.id && s.langChipTextActive]}>{l.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Quick links ── */}
        <SectionTitle label="Explore" />
        <View style={s.card}>
          <TouchableOpacity style={s.actionItem} onPress={() => router.push('/(tabs)/documents')} accessibilityRole="link">
            <Text style={s.actionItemIcon}>📂</Text>
            <Text style={s.actionItemText}>My Documents</Text>
            <Text style={s.chevron}>›</Text>
          </TouchableOpacity>
          <RowDivider />
          <TouchableOpacity style={s.actionItem} onPress={() => router.push('/(tabs)/offices')} accessibilityRole="link">
            <Text style={s.actionItemIcon}>📍</Text>
            <Text style={s.actionItemText}>Nearby Offices</Text>
            <Text style={s.chevron}>›</Text>
          </TouchableOpacity>
        </View>

        {/* ── Notification preferences ── */}
        <SectionTitle label="Notifications" />
        <NotificationPreferences />

        {/* ── Sync status card ── */}
        <SectionTitle label="Sync" />
        <View style={s.card}>
          <View style={s.infoRow}>
            <Text style={s.rowIcon}>🔄</Text>
            <Text style={s.rowLabel}>Last synced</Text>
            <Text style={s.rowValue} numberOfLines={1}>
              {lastSyncedAt ? new Date(lastSyncedAt).toLocaleString() : 'Never'}
            </Text>
          </View>
          <RowDivider />
          <View style={s.infoRow}>
            <Text style={s.rowIcon}>📤</Text>
            <Text style={s.rowLabel}>Pending changes</Text>
            <Text style={[s.rowValue, pendingCount > 0 && { color: colors.warning }]}>
              {pendingCount}
            </Text>
          </View>
          <RowDivider />
          <View style={s.infoRow}>
            <Text style={s.rowIcon}>📱</Text>
            <Text style={s.rowLabel}>Device ID</Text>
            <Text style={[s.rowValue, { fontSize: 10, color: colors.textMuted }]} numberOfLines={1}>
              {deviceId.slice(0, 8)}…
            </Text>
          </View>
        </View>
        <TouchableOpacity
          style={[s.editBtn, (!online || syncing) && { borderColor: colors.border }]}
          onPress={handleSync}
          disabled={!online || syncing}
          accessibilityRole="button"
        >
          {syncing
            ? <ActivityIndicator size="small" color={colors.primary} />
            : <Text style={[s.editBtnText, !online && { color: colors.textMuted }]}>
                {online ? '↑  Sync now' : '📴  Offline'}
              </Text>
          }
        </TouchableOpacity>

        {/* ── Account actions ── */}
        <SectionTitle label="Account" />
        <View style={s.card}>
          <TouchableOpacity style={s.actionItem} onPress={() => Linking.openURL(PRIVACY_URL)} accessibilityRole="link">
            <Text style={s.actionItemIcon}>🔒</Text>
            <Text style={s.actionItemText}>{t('settings.privacyPolicy')}</Text>
            <Text style={s.chevron}>›</Text>
          </TouchableOpacity>
          <RowDivider />
          <TouchableOpacity style={s.actionItem} onPress={handleSignOut} accessibilityRole="button">
            <Text style={s.actionItemIcon}>↩</Text>
            <Text style={s.actionItemText}>{t('settings.signOut')}</Text>
            <Text style={s.chevron}>›</Text>
          </TouchableOpacity>
          <RowDivider />
          <TouchableOpacity style={s.actionItem} onPress={() => setDeleteConfirm(true)} accessibilityRole="button">
            <Text style={s.actionItemIcon}>🗑</Text>
            <Text style={[s.actionItemText, { color: colors.danger }]}>{t('settings.deleteAccount')}</Text>
            <Text style={[s.chevron, { color: colors.danger }]}>›</Text>
          </TouchableOpacity>
        </View>

        <Text style={s.version}>{t('settings.appVersion', { version: appVersion })}</Text>
      </ScrollView>

      {/* ── Field picker modal ── */}
      <Modal visible={pickerField !== null} transparent animationType="slide" onRequestClose={closePicker}>
        <TouchableOpacity style={s.modalOverlay} activeOpacity={1} onPress={closePicker}>
          <View style={s.pickerSheet}>
            <View style={s.pickerHandle} />
            <FlatList
              data={pickerOptions}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    s.pickerOption,
                    draft[pickerField as keyof typeof draft] === item.id && s.pickerOptionActive,
                  ]}
                  onPress={() => selectPickerOption(item.id)}
                  accessibilityRole="button"
                >
                  <Text style={[
                    s.pickerOptionText,
                    draft[pickerField as keyof typeof draft] === item.id && s.pickerOptionTextActive,
                  ]}>
                    {item.label}
                  </Text>
                  {draft[pickerField as keyof typeof draft] === item.id && (
                    <Text style={s.pickerCheck}>✓</Text>
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>

      {/* ── Delete confirmation modal ── */}
      <Modal visible={deleteConfirm} transparent animationType="fade" onRequestClose={() => setDeleteConfirm(false)}>
        <View style={s.modalOverlay}>
          <View style={s.modal}>
            <Text style={s.modalTitle}>{t('settings.deleteTitle')}</Text>
            <Text style={s.modalBody}>{t('settings.deleteBody')}</Text>
            <View style={s.modalActions}>
              <TouchableOpacity style={s.cancelBtn} onPress={() => setDeleteConfirm(false)} accessibilityRole="button">
                <Text style={s.cancelBtnText}>{t('common.cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.dangerBtn} onPress={handleDelete} accessibilityRole="button">
                <Text style={s.dangerBtnText}>{t('settings.deleteConfirm')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

function SectionTitle({ label }: { label: string }) {
  return <Text style={s.sectionTitle}>{label}</Text>;
}

function InfoRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <View style={s.infoRow}>
      <Text style={s.rowIcon}>{icon}</Text>
      <Text style={s.rowLabel}>{label}</Text>
      <Text style={s.rowValue} numberOfLines={1}>{value}</Text>
    </View>
  );
}

function FieldRow({
  label, value, options, onOpen,
}: {
  label: string;
  value: string;
  options: readonly { id: string; label: string }[];
  onOpen: () => void;
}) {
  return (
    <View style={s.fieldRow}>
      <Text style={s.rowLabel}>{label}</Text>
      <TouchableOpacity style={s.fieldPicker} onPress={onOpen} accessibilityRole="button">
        <Text style={s.fieldPickerText} numberOfLines={1}>
          {options.find((o) => o.id === value)?.label ?? value}
        </Text>
        <Text style={s.chevron}>⌄</Text>
      </TouchableOpacity>
    </View>
  );
}

function DateRow({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [show, setShow] = useState(false);
  const date = value && !isNaN(new Date(value).getTime()) ? new Date(value) : new Date();
  return (
    <View style={s.fieldRow}>
      <Text style={s.rowLabel}>{label}</Text>
      <TouchableOpacity
        style={s.datePickerBtn}
        onPress={() => setShow(true)}
        accessibilityRole="button"
      >
        <Text style={[s.fieldPickerText, !value && { color: colors.textMuted }]}>
          {value || 'Select date'}
        </Text>
        <Text style={s.chevron}>📅</Text>
      </TouchableOpacity>
      {(show || Platform.OS === 'ios') && (
        <DateTimePicker
          value={date}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={(_, selected) => {
            if (Platform.OS === 'android') setShow(false);
            if (selected) onChange(selected.toISOString().slice(0, 10));
          }}
          maximumDate={new Date(Date.now() + 365 * 86400000)}
        />
      )}
    </View>
  );
}

function TextInputRow(_props: never) { return null; }

function RowDivider() {
  return <View style={s.divider} />;
}

// ── Styles ────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  scroll: { paddingBottom: 100 },

  // Hero — navy band
  hero: {
    alignItems: 'center',
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
    backgroundColor: '#1E3A8A',
  },
  avatarRing: {
    width: 80, height: 80, borderRadius: 40,
    borderWidth: 2, borderColor: 'rgba(255,255,255,0.35)',
    padding: 3, marginBottom: spacing.sm,
  },
  avatar: {
    flex: 1, borderRadius: 36,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { fontSize: 28, color: '#FFFFFF', fontWeight: '700' },
  heroName: { ...typography.h2, color: '#FFFFFF' },
  heroEmail: { ...typography.bodySmall, color: 'rgba(255,255,255,0.55)', marginTop: 2 },
  heroBadge: {
    marginTop: spacing.sm,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 20,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  heroBadgeText: { ...typography.label, color: '#FFFFFF', fontSize: 12 },

  // Section title
  sectionTitle: {
    ...typography.label,
    color: colors.textMuted,
    textTransform: 'uppercase',
    fontSize: 11,
    letterSpacing: 0.8,
    marginHorizontal: spacing.md,
    marginTop: spacing.lg,
    marginBottom: spacing.xs,
  },

  // Card
  card: {
    marginHorizontal: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  divider: { height: 1, backgroundColor: colors.border, marginLeft: spacing.md },

  // Info row
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    gap: spacing.sm,
  },
  rowIcon: { fontSize: 18, width: 26, textAlign: 'center' },
  rowLabel: { ...typography.body, color: colors.textSecondary, flex: 1 },
  rowValue: { ...typography.body, color: colors.text, maxWidth: '45%', textAlign: 'right' },
  chevron: { ...typography.body, color: colors.textMuted, marginLeft: 4 },

  // Field row
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    gap: spacing.sm,
  },
  fieldPicker: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
  },
  fieldPickerText: { ...typography.body, color: colors.text, maxWidth: '80%', textAlign: 'right' },
  datePickerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
  },

  // Edit button
  editBtn: {
    marginHorizontal: spacing.md,
    marginTop: spacing.md,
    borderWidth: 1,
    borderColor: '#2563EB',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  editBtnText: { ...typography.label, color: '#2563EB', fontSize: 15 },

  // Action row (save/cancel)
  actionRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginHorizontal: spacing.md,
    marginTop: spacing.md,
  },
  cancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  cancelBtnText: { ...typography.label, color: colors.text, fontSize: 15 },
  saveBtn: {
    flex: 1,
    backgroundColor: '#2563EB',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveBtnText: { ...typography.label, color: '#fff', fontSize: 15 },
  saveMsg: { ...typography.bodySmall, color: colors.success, textAlign: 'center', marginTop: spacing.sm },

  // Language chips
  langRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginHorizontal: spacing.md,
  },
  langChip: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  langChipActive: { backgroundColor: '#DBEAFE', borderColor: '#2563EB' },
  langChipText: { ...typography.label, color: colors.textSecondary, fontSize: 14 },
  langChipTextActive: { color: '#2563EB' },

  // Account action items
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    gap: spacing.sm,
  },
  actionItemIcon: { fontSize: 18, width: 26, textAlign: 'center' },
  actionItemText: { ...typography.body, color: colors.text, flex: 1 },

  // Danger button
  dangerBtn: {
    flex: 1,
    backgroundColor: colors.danger,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  dangerBtnText: { ...typography.label, color: '#fff', fontSize: 15 },

  version: {
    ...typography.caption,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modal: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: spacing.lg,
    width: '88%',
    maxWidth: 340,
  },

  // Picker sheet
  pickerSheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 32,
    maxHeight: '60%',
  },
  pickerHandle: {
    width: 36, height: 4, borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginTop: 10, marginBottom: 8,
  },
  pickerOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  pickerOptionActive: { backgroundColor: '#EFF6FF' },
  pickerOptionText: { ...typography.body, color: colors.text, flex: 1 },
  pickerOptionTextActive: { color: '#2563EB', fontWeight: '600' },
  pickerCheck: { color: '#2563EB', fontSize: 16, fontWeight: '700' },
  modalTitle: { ...typography.h2, color: colors.text, textAlign: 'center', marginBottom: spacing.sm },
  modalBody: { ...typography.body, color: colors.textSecondary, textAlign: 'center', lineHeight: 22, marginBottom: spacing.lg },
  modalActions: { flexDirection: 'row', gap: spacing.sm },
});
