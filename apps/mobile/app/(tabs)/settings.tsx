import { updateProfile } from "@/api/profile";
import { NotificationPreferences } from "@/components/settings/NotificationPreferences";
import { useNetwork } from "@/hooks/useNetwork";
import { useSync } from "@/hooks/useSync";
import { useTheme } from "@/hooks/useTheme";
import { t } from "@/i18n";
import { DEMO_MODE } from "@/lib/demo";
import { useAuthStore } from "@/store/auth.store";
import { usePackStore } from "@/store/pack.store";
import type { PermitType, UserProfile } from "@/store/profile.store";
import { useProfileStore } from "@/store/profile.store";
import { useSettingsStore } from "@/store/settings.store";
import { useTimelineStore } from "@/store/timeline.store";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";
import { typography } from "@/theme/typography";
import DateTimePicker, {
    DateTimePickerAndroid,
} from "@react-native-community/datetimepicker";
import Constants from "expo-constants";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
    ActivityIndicator,
    FlatList,
    Linking,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const PRIVACY_URL = "https://settlein.ca/privacy";

const REGIONS = [
  { id: "BC", label: "British Columbia" },
  { id: "ON", label: "Ontario" },
  { id: "AB", label: "Alberta" },
] as const;

const BC_SUB_REGIONS = [
  { id: "lower-mainland", label: "Vancouver & Lower Mainland" },
  { id: "vancouver-island", label: "Vancouver Island" },
  { id: "interior", label: "Interior BC" },
  { id: "northern", label: "Northern BC" },
] as const;

const STATUSES = [
  { id: "abroad", label: "Still abroad" },
  { id: "just_arrived", label: "Just arrived" },
  { id: "settled", label: "Settled" },
] as const;

const PERMITS = [
  { id: "work_permit", label: "Work permit" },
  { id: "study_permit", label: "Study permit" },
  { id: "open_work_permit", label: "Open work permit" },
  { id: "pr", label: "Permanent resident" },
  { id: "visitor", label: "Visitor" },
  { id: "other", label: "Other" },
] as const;

const LANGUAGES = [
  { id: "en", label: "English" },
  { id: "fr", label: "Français" },
] as const;

type PickerField =
  | "region"
  | "subRegion"
  | "status"
  | "permitType"
  | "language";

function splitRegion(region: string | undefined) {
  if (!region) return { region: "BC", subRegion: "lower-mainland" };
  const [province, ...parts] = region.split("-");
  if (REGIONS.some((item) => item.id === province)) {
    return {
      region: province,
      subRegion: province === "BC" ? parts.join("-") || "lower-mainland" : "",
    };
  }
  if (BC_SUB_REGIONS.some((item) => item.id === region)) {
    return { region: "BC", subRegion: region };
  }
  return { region, subRegion: "" };
}

function destinationRegion(region: string, subRegion: string) {
  return region === "BC" && subRegion ? `BC-${subRegion}` : region;
}

function toApiStatus(status: string) {
  switch (status) {
    case "just_arrived":
      return "worker";
    case "settled":
      return "resident";
    default:
      return "visitor";
  }
}

function toApiPermit(permitType: string) {
  return permitType === "pr" ? "pr_card" : permitType;
}

function toDate(value: string) {
  if (!value) return new Date();
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function toDateString(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function SettingsScreen() {
  const router = useRouter();
  const profile = useProfileStore((s) => s.profile);
  const authUser = useAuthStore((s) => s.user);
  const language = useSettingsStore((s) => s.language);
  const setLanguage = useSettingsStore((s) => s.setLanguage);
  const themeMode = useSettingsStore((s) => s.themeMode);
  const setThemeMode = useSettingsStore((s) => s.setThemeMode);
  const deviceId = useSettingsStore((s) => s.deviceId);
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const patchAuthUser = useAuthStore((s) => s.patchUser);
  const { colors: tc } = useTheme();
  const { online } = useNetwork();
  const { pendingCount, lastSyncedAt, sync } = useSync();
  const [draft, setDraftState] = useState(() => {
    const region = splitRegion(profile?.region);
    return {
      name: profile?.name || authUser?.name || "",
      region: region.region,
      subRegion: region.subRegion,
      status: profile?.status ?? "abroad",
      arrivalDate: profile?.arrivalDate ?? "",
      jobStartDate: profile?.jobStartDate ?? "",
      permitType: profile?.permitType ?? "work_permit",
      language: (profile?.language ?? language) as "en" | "fr",
    };
  });
  const [syncing, setSyncing] = useState(false);
  const [editing, setEditing] = useState(false);
  const [pickerField, setPickerField] = useState<PickerField | null>(null);
  const [pickerTitle, setPickerTitle] = useState("");
  const [pickerOptions, setPickerOptions] = useState<
    readonly { id: string; label: string }[]
  >([]);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  const setDraft = (field: keyof typeof draft, value: string) => {
    setDraftState((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);
    setSaveMessage(null);
    try {
      const nextDestinationRegion = destinationRegion(
        draft.region,
        draft.subRegion,
      );
      const currentDestinationRegion = destinationRegion(
        splitRegion(profile.region).region,
        splitRegion(profile.region).subRegion,
      );
      const regionChanged = nextDestinationRegion !== currentDestinationRegion;

      await updateProfile({
        name: draft.name.trim(),
        language: draft.language,
        destinationRegion: nextDestinationRegion,
        status: toApiStatus(draft.status),
        arrivalDate: draft.arrivalDate,
        permitType: toApiPermit(draft.permitType),
        jobStartDate: draft.jobStartDate || null,
        originCountry: profile.originCountry,
        educationLevel: profile.educationLevel,
      });

      const trimmedName = draft.name.trim();
      const updated: UserProfile = {
        ...profile,
        name: trimmedName,
        country: "CA",
        region: nextDestinationRegion,
        arrivalDate: draft.arrivalDate || null,
        status: draft.status as "abroad" | "just_arrived" | "settled",
        permitType: draft.permitType as PermitType,
        language: draft.language,
        jobStartDate: draft.jobStartDate || undefined,
      };
      useProfileStore.getState().setProfile(updated);
      patchAuthUser({ name: trimmedName, language: draft.language });

      if (draft.language !== language) {
        setLanguage(draft.language);
      }
      if (regionChanged) {
        await usePackStore.getState().fetchPack("CA", draft.region);
        await useTimelineStore.getState().fetchTimeline();
      }

      setSaveMessage(t("settings.saved"));
      setEditing(false);
    } catch {
      setSaveMessage(t("common.error"));
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    try {
      const { unregisterPushToken } = await import("@/api/profile");
      await unregisterPushToken(deviceId);
    } catch {
      /* best effort — sign out even when offline */
    }
    await clearAuth();
    router.replace(DEMO_MODE ? "/(onboarding)" : "/(auth)/login");
  };

  const handleSync = async () => {
    if (syncing || !online) return;
    setSyncing(true);
    try {
      await sync();
    } catch {
      /* non-fatal */
    } finally {
      setSyncing(false);
    }
  };

  const handleDelete = async () => {
    try {
      const { unregisterPushToken } = await import("@/api/profile");
      await unregisterPushToken(deviceId);
    } catch {
      /* best effort */
    }
    try {
      const { deleteAccount } = await import("@/api/profile");
      await deleteAccount();
    } catch {
      /* proceed regardless */
    }
    await clearAuth();
    router.replace(DEMO_MODE ? "/(onboarding)" : "/(auth)/login");
  };

  const appVersion = Constants.expoConfig?.version ?? "1.0.0";
  const regionLabel =
    REGIONS.find((r) => r.id === splitRegion(profile?.region).region)?.label ??
    splitRegion(profile?.region).region ??
    "—";
  const subRegionLabel = BC_SUB_REGIONS.find(
    (item) => item.id === splitRegion(profile?.region).subRegion,
  )?.label;
  const statusLabel =
    STATUSES.find((s) => s.id === profile?.status)?.label ?? "—";
  const permitLabel =
    PERMITS.find((p) => p.id === profile?.permitType)?.label ?? "—";
  const regionDisplay = subRegionLabel
    ? `${regionLabel} · ${subRegionLabel}`
    : regionLabel;
  const displayName =
    profile?.name?.trim() ||
    authUser?.name?.trim() ||
    profile?.email?.split("@")[0] ||
    "—";
  const initials =
    (displayName !== "—"
      ? displayName
      : profile?.email || authUser?.email || "S"
    )
      .split(" ")
      .map((w) => w[0] ?? "")
      .slice(0, 2)
      .join("")
      .toUpperCase() || "S";

  const openPicker = (
    field: PickerField,
    title: string,
    options: readonly { id: string; label: string }[],
  ) => {
    setPickerField(field);
    setPickerTitle(title);
    setPickerOptions(options);
  };

  const closePicker = () => setPickerField(null);

  const selectPickerOption = (id: string) => {
    if (pickerField) {
      if (pickerField === "region") {
        setDraftState((prev) => ({
          ...prev,
          region: id,
          subRegion:
            id === "BC"
              ? prev.region === "BC" && prev.subRegion
                ? prev.subRegion
                : "lower-mainland"
              : "",
        }));
      } else {
        setDraft(pickerField, id);
      }
    }
    closePicker();
  };

  return (
    <View style={[s.screen, { backgroundColor: tc.bg }]}>
      <SafeAreaView edges={["top"]} style={s.hero}>
        <View style={s.avatarRing}>
          <View style={s.avatar}>
            <Text style={s.avatarText}>{initials}</Text>
          </View>
        </View>
        <Text style={s.heroName}>{displayName}</Text>
        <Text style={s.heroEmail}>{profile?.email ?? "—"}</Text>
        <View style={s.heroBadge}>
          <Text style={s.heroBadgeText}>{statusLabel}</Text>
        </View>
      </SafeAreaView>

      <ScrollView
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Profile info card ── */}
        <SectionTitle label={t("settings.profile")} />
        <View style={s.card}>
          <InfoRow
            icon="📍"
            label={t("settings.region")}
            value={regionDisplay}
          />
          <RowDivider />
          <InfoRow icon="🛂" label={t("settings.status")} value={statusLabel} />
          <RowDivider />
          <InfoRow
            icon="📅"
            label={t("settings.arrivalDate")}
            value={profile?.arrivalDate ?? "—"}
          />
          <RowDivider />
          <InfoRow
            icon="💼"
            label={t("settings.jobStartDate")}
            value={profile?.jobStartDate ?? "—"}
          />
          <RowDivider />
          <InfoRow
            icon="🪪"
            label={t("settings.permitType")}
            value={permitLabel}
          />
          <RowDivider />
          <InfoRow
            icon="🌐"
            label={t("settings.language")}
            value={
              LANGUAGES.find((l) => l.id === (profile?.language ?? language))
                ?.label ?? "—"
            }
          />
        </View>

        {!editing && (
          <TouchableOpacity
            style={s.editBtn}
            onPress={() => {
              setDraftState({
                name: profile?.name || authUser?.name || "",
                ...splitRegion(profile?.region),
                status: profile?.status ?? "abroad",
                arrivalDate: profile?.arrivalDate ?? "",
                jobStartDate: profile?.jobStartDate ?? "",
                permitType: profile?.permitType ?? "work_permit",
                language: (profile?.language ?? language) as "en" | "fr",
              });
              setEditing(true);
            }}
            accessibilityRole="button"
          >
            <Text style={s.editBtnText}>✎ {t("settings.editProfile")}</Text>
          </TouchableOpacity>
        )}

        {/* ── Edit form ── */}
        {editing && (
          <>
            <SectionTitle label={t("settings.editProfile")} />
            <View style={s.card}>
              <TextInputRow
                label={t("settings.name")}
                value={draft.name}
                onChange={(value) => setDraft("name", value)}
              />
              <RowDivider />
              <FieldRow
                label={t("settings.region")}
                value={draft.region}
                options={REGIONS}
                onOpen={() =>
                  openPicker("region", t("settings.region"), REGIONS)
                }
              />
              {draft.region === "BC" && (
                <>
                  <RowDivider />
                  <FieldRow
                    label={t("settings.subRegion")}
                    value={draft.subRegion}
                    options={BC_SUB_REGIONS}
                    onOpen={() =>
                      openPicker(
                        "subRegion",
                        t("settings.subRegion"),
                        BC_SUB_REGIONS,
                      )
                    }
                  />
                </>
              )}
              <RowDivider />
              <FieldRow
                label={t("settings.status")}
                value={draft.status}
                options={STATUSES}
                onOpen={() =>
                  openPicker("status", t("settings.status"), STATUSES)
                }
              />
              <RowDivider />
              <DateRow
                label={t("settings.arrivalDate")}
                value={draft.arrivalDate}
                onChange={(v) => setDraft("arrivalDate", v)}
              />
              <RowDivider />
              <DateRow
                label={t("settings.jobStartDate")}
                value={draft.jobStartDate}
                onChange={(v) => setDraft("jobStartDate", v)}
                optional
              />
              <RowDivider />
              <FieldRow
                label={t("settings.permitType")}
                value={draft.permitType}
                options={PERMITS}
                onOpen={() =>
                  openPicker("permitType", t("settings.permitType"), PERMITS)
                }
              />
              <RowDivider />
              <FieldRow
                label={t("settings.language")}
                value={draft.language}
                options={LANGUAGES}
                onOpen={() =>
                  openPicker("language", t("settings.language"), LANGUAGES)
                }
              />
            </View>
            <View style={s.actionRow}>
              <TouchableOpacity
                style={s.cancelBtn}
                onPress={() => setEditing(false)}
                accessibilityRole="button"
              >
                <Text style={s.cancelBtnText}>{t("common.cancel")}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={s.saveBtn}
                onPress={handleSave}
                disabled={saving}
                accessibilityRole="button"
              >
                <Text style={s.saveBtnText}>
                  {saving ? t("common.loading") : t("common.save")}
                </Text>
              </TouchableOpacity>
            </View>
            {saveMessage && <Text style={s.saveMsg}>{saveMessage}</Text>}
          </>
        )}

        {/* ── Appearance ── */}
        <SectionTitle label="Appearance" />
        <View style={s.langRow}>
          {(["system", "light", "dark"] as const).map((mode) => (
            <TouchableOpacity
              key={mode}
              style={[s.langChip, themeMode === mode && s.langChipActive]}
              onPress={() => setThemeMode(mode)}
              accessibilityRole="button"
              accessibilityState={{ selected: themeMode === mode }}
            >
              <Text
                style={[
                  s.langChipText,
                  themeMode === mode && s.langChipTextActive,
                ]}
              >
                {mode === "system"
                  ? "⚙️ System"
                  : mode === "light"
                    ? "☀️ Light"
                    : "🌙 Dark"}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Language quick-switch ── */}
        <SectionTitle label={t("settings.language")} />
        <View style={s.langRow}>
          {LANGUAGES.map((l) => (
            <TouchableOpacity
              key={l.id}
              style={[s.langChip, language === l.id && s.langChipActive]}
              onPress={() => {
                setLanguage(l.id);
                if (!profile) return;
                useProfileStore.getState().patchProfile({ language: l.id });
                patchAuthUser({ language: l.id });
                void updateProfile({
                  name: profile.name,
                  language: l.id,
                  destinationRegion: destinationRegion(
                    splitRegion(profile.region).region,
                    splitRegion(profile.region).subRegion,
                  ),
                  status: toApiStatus(profile.status),
                  arrivalDate: profile.arrivalDate ?? "",
                  permitType: toApiPermit(profile.permitType),
                  jobStartDate: profile.jobStartDate ?? null,
                  originCountry: profile.originCountry,
                  educationLevel: profile.educationLevel,
                }).catch(() => {});
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: language === l.id }}
            >
              <Text
                style={[
                  s.langChipText,
                  language === l.id && s.langChipTextActive,
                ]}
              >
                {l.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Quick links ── */}
        <SectionTitle label="Explore" />
        <View style={s.card}>
          <TouchableOpacity
            style={s.actionItem}
            onPress={() => router.push("/(tabs)/documents")}
            accessibilityRole="link"
          >
            <Text style={s.actionItemIcon}>📂</Text>
            <Text style={s.actionItemText}>My Documents</Text>
            <Text style={s.chevron}>›</Text>
          </TouchableOpacity>
          <RowDivider />
          <TouchableOpacity
            style={s.actionItem}
            onPress={() => router.push("/(tabs)/offices")}
            accessibilityRole="link"
          >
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
              {lastSyncedAt ? new Date(lastSyncedAt).toLocaleString() : "Never"}
            </Text>
          </View>
          <RowDivider />
          <View style={s.infoRow}>
            <Text style={s.rowIcon}>📤</Text>
            <Text style={s.rowLabel}>Pending changes</Text>
            <Text
              style={[
                s.rowValue,
                pendingCount > 0 && { color: colors.warning },
              ]}
            >
              {pendingCount}
            </Text>
          </View>
          <RowDivider />
          <View style={s.infoRow}>
            <Text style={s.rowIcon}>📱</Text>
            <Text style={s.rowLabel}>Device ID</Text>
            <Text
              style={[s.rowValue, { fontSize: 10, color: colors.textMuted }]}
              numberOfLines={1}
            >
              {deviceId.slice(0, 8)}…
            </Text>
          </View>
        </View>
        <TouchableOpacity
          style={[
            s.editBtn,
            (!online || syncing) && { borderColor: colors.border },
          ]}
          onPress={handleSync}
          disabled={!online || syncing}
          accessibilityRole="button"
        >
          {syncing ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Text
              style={[s.editBtnText, !online && { color: colors.textMuted }]}
            >
              {online ? "↑  Sync now" : "📴  Offline"}
            </Text>
          )}
        </TouchableOpacity>

        {/* ── Account actions ── */}
        <SectionTitle label="Account" />
        <View style={s.card}>
          <TouchableOpacity
            style={s.actionItem}
            onPress={() => Linking.openURL(PRIVACY_URL)}
            accessibilityRole="link"
          >
            <Text style={s.actionItemIcon}>🔒</Text>
            <Text style={s.actionItemText}>{t("settings.privacyPolicy")}</Text>
            <Text style={s.chevron}>›</Text>
          </TouchableOpacity>
          <RowDivider />
          <TouchableOpacity
            style={s.actionItem}
            onPress={handleSignOut}
            accessibilityRole="button"
          >
            <Text style={s.actionItemIcon}>↩</Text>
            <Text style={s.actionItemText}>{t("settings.signOut")}</Text>
            <Text style={s.chevron}>›</Text>
          </TouchableOpacity>
          <RowDivider />
          <TouchableOpacity
            style={s.actionItem}
            onPress={() => setDeleteConfirm(true)}
            accessibilityRole="button"
          >
            <Text style={s.actionItemIcon}>🗑</Text>
            <Text style={[s.actionItemText, { color: colors.danger }]}>
              {t("settings.deleteAccount")}
            </Text>
            <Text style={[s.chevron, { color: colors.danger }]}>›</Text>
          </TouchableOpacity>
        </View>

        <Text style={s.version}>
          {t("settings.appVersion", { version: appVersion })}
        </Text>
      </ScrollView>

      {/* ── Field picker modal ── */}
      <Modal
        visible={pickerField !== null}
        transparent
        animationType="slide"
        onRequestClose={closePicker}
      >
        <View style={s.sheetOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={closePicker}
            accessibilityRole="button"
            accessibilityLabel={t("common.cancel")}
          />
          <View style={s.pickerSheet}>
            <View style={s.pickerHandle} />
            <View style={s.sheetHeader}>
              <Text style={s.sheetTitle}>{pickerTitle}</Text>
              <TouchableOpacity
                onPress={closePicker}
                accessibilityRole="button"
              >
                <Text style={s.sheetClose}>{t("common.done")}</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={pickerOptions}
              keyExtractor={(item) => item.id}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => {
                const selected =
                  pickerField !== null && draft[pickerField] === item.id;
                return (
                  <TouchableOpacity
                    style={[s.pickerOption, selected && s.pickerOptionActive]}
                    onPress={() => selectPickerOption(item.id)}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                  >
                    <Text
                      style={[
                        s.pickerOptionText,
                        selected && s.pickerOptionTextActive,
                      ]}
                    >
                      {item.label}
                    </Text>
                    {selected && <Text style={s.pickerCheck}>✓</Text>}
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        </View>
      </Modal>

      {/* ── Delete confirmation modal ── */}
      <Modal
        visible={deleteConfirm}
        transparent
        animationType="fade"
        onRequestClose={() => setDeleteConfirm(false)}
      >
        <View style={s.modalOverlay}>
          <View style={s.modal}>
            <Text style={s.modalTitle}>{t("settings.deleteTitle")}</Text>
            <Text style={s.modalBody}>{t("settings.deleteBody")}</Text>
            <View style={s.modalActions}>
              <TouchableOpacity
                style={s.cancelBtn}
                onPress={() => setDeleteConfirm(false)}
                accessibilityRole="button"
              >
                <Text style={s.cancelBtnText}>{t("common.cancel")}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={s.dangerBtn}
                onPress={handleDelete}
                accessibilityRole="button"
              >
                <Text style={s.dangerBtnText}>
                  {t("settings.deleteConfirm")}
                </Text>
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

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: string;
  label: string;
  value: string;
}) {
  return (
    <View style={s.infoRow}>
      <Text style={s.rowIcon}>{icon}</Text>
      <Text style={s.rowLabel}>{label}</Text>
      <Text style={s.rowValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

function FieldRow({
  label,
  value,
  options,
  onOpen,
}: {
  label: string;
  value: string;
  options: readonly { id: string; label: string }[];
  onOpen: () => void;
}) {
  return (
    <View style={s.fieldRow}>
      <Text style={s.rowLabel}>{label}</Text>
      <TouchableOpacity
        style={s.fieldPicker}
        onPress={onOpen}
        accessibilityRole="button"
      >
        <Text style={s.fieldPickerText} numberOfLines={1}>
          {options.find((o) => o.id === value)?.label ?? value}
        </Text>
        <Text style={s.chevron}>⌄</Text>
      </TouchableOpacity>
    </View>
  );
}

function DateRow({
  label,
  value,
  onChange,
  optional = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  optional?: boolean;
}) {
  const [show, setShow] = useState(false);
  const [pendingDate, setPendingDate] = useState(
    value ? toDate(value) : new Date(),
  );
  const open = () => {
    const selectedDate = value ? toDate(value) : new Date();
    setPendingDate(selectedDate);
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        value: selectedDate,
        mode: "date",
        display: "default",
        onChange: (event, date) => {
          if (event.type === "set" && date) onChange(toDateString(date));
        },
      });
      return;
    }
    setShow(true);
  };
  return (
    <>
      <View style={s.fieldRow}>
        <Text style={s.rowLabel}>{label}</Text>
        <TouchableOpacity
          style={s.datePickerBtn}
          onPress={open}
          accessibilityRole="button"
          accessibilityLabel={`${label}, ${value || t("settings.selectDate")}`}
        >
          <Text
            style={[s.fieldPickerText, !value && { color: colors.textMuted }]}
          >
            {value || t("settings.selectDate")}
          </Text>
          <Text style={s.chevron}>⌄</Text>
        </TouchableOpacity>
        {optional && value ? (
          <TouchableOpacity
            onPress={() => onChange("")}
            accessibilityRole="button"
            accessibilityLabel={t("common.clear")}
          >
            <Text style={s.clearDate}>{t("common.clear")}</Text>
          </TouchableOpacity>
        ) : null}
      </View>
      <Modal
        visible={show}
        transparent
        animationType="slide"
        onRequestClose={() => setShow(false)}
      >
        <View style={s.sheetOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setShow(false)}
          />
          <View style={s.dateSheet}>
            <View style={s.pickerHandle} />
            <Text style={s.sheetTitle}>{label}</Text>
            {Platform.OS === "ios" ? (
              <DateTimePicker
                value={pendingDate}
                mode="date"
                display="spinner"
                onChange={(_, date) => {
                  if (date) setPendingDate(date);
                }}
              />
            ) : (
              <TextInput
                style={s.dateFallbackInput}
                value={toDateString(pendingDate)}
                onChangeText={(text) => {
                  if (/^\d{4}-\d{2}-\d{2}$/.test(text))
                    setPendingDate(toDate(text));
                }}
                placeholder="YYYY-MM-DD"
                keyboardType="numbers-and-punctuation"
                accessibilityLabel={label}
              />
            )}
            <View style={s.modalActions}>
              {optional && (
                <TouchableOpacity
                  style={s.cancelBtn}
                  onPress={() => {
                    onChange("");
                    setShow(false);
                  }}
                  accessibilityRole="button"
                >
                  <Text style={s.cancelBtnText}>{t("common.clear")}</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={s.saveBtn}
                onPress={() => {
                  onChange(toDateString(pendingDate));
                  setShow(false);
                }}
                accessibilityRole="button"
              >
                <Text style={s.saveBtnText}>{t("common.done")}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

function TextInputRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <View style={s.fieldRow}>
      <Text style={s.rowLabel}>{label}</Text>
      <TextInput
        style={s.nameInput}
        value={value}
        onChangeText={onChange}
        autoCapitalize="words"
        autoComplete="name"
        placeholder="Your name"
        placeholderTextColor={colors.textMuted}
      />
    </View>
  );
}

function RowDivider() {
  return <View style={s.divider} />;
}

// ── Styles ────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  scroll: { paddingBottom: 100 },

  // Hero — navy band
  hero: {
    alignItems: "center",
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
    backgroundColor: "#1E3A8A",
  },
  avatarRing: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.35)",
    padding: 3,
    marginBottom: spacing.sm,
  },
  avatar: {
    flex: 1,
    borderRadius: 36,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 28, color: "#FFFFFF", fontWeight: "700" },
  heroName: { ...typography.h2, color: "#FFFFFF" },
  heroEmail: {
    ...typography.bodySmall,
    color: "rgba(255,255,255,0.55)",
    marginTop: 2,
  },
  heroBadge: {
    marginTop: spacing.sm,
    backgroundColor: "rgba(255,255,255,0.15)",
    borderRadius: 20,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
  },
  heroBadgeText: { ...typography.label, color: "#FFFFFF", fontSize: 12 },

  // Section title
  sectionTitle: {
    ...typography.label,
    color: colors.textMuted,
    textTransform: "uppercase",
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
    overflow: "hidden",
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: spacing.md,
  },

  // Info row
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    gap: spacing.sm,
  },
  rowIcon: { fontSize: 18, width: 26, textAlign: "center" },
  rowLabel: { ...typography.body, color: colors.textSecondary, flex: 1 },
  rowValue: {
    ...typography.body,
    color: colors.text,
    maxWidth: "45%",
    textAlign: "right",
  },
  chevron: { ...typography.body, color: colors.textMuted, marginLeft: 4 },

  // Field row
  fieldRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    gap: spacing.sm,
  },
  fieldPicker: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 4,
  },
  fieldPickerText: {
    ...typography.body,
    color: colors.text,
    maxWidth: "80%",
    textAlign: "right",
  },
  datePickerBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 6,
  },
  nameInput: {
    flex: 1,
    ...typography.body,
    color: colors.text,
    textAlign: "right",
    paddingVertical: 4,
  },

  // Edit button
  editBtn: {
    marginHorizontal: spacing.md,
    marginTop: spacing.md,
    borderWidth: 1,
    borderColor: "#2563EB",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },
  editBtnText: { ...typography.label, color: "#2563EB", fontSize: 15 },

  // Action row (save/cancel)
  actionRow: {
    flexDirection: "row",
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
    alignItems: "center",
  },
  cancelBtnText: { ...typography.label, color: colors.text, fontSize: 15 },
  saveBtn: {
    flex: 1,
    backgroundColor: "#2563EB",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },
  saveBtnText: { ...typography.label, color: "#fff", fontSize: 15 },
  saveMsg: {
    ...typography.bodySmall,
    color: colors.success,
    textAlign: "center",
    marginTop: spacing.sm,
  },

  // Language chips
  langRow: {
    flexDirection: "row",
    gap: spacing.sm,
    marginHorizontal: spacing.md,
  },
  langChip: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
    backgroundColor: colors.surface,
  },
  langChipActive: { backgroundColor: "#DBEAFE", borderColor: "#2563EB" },
  langChipText: {
    ...typography.label,
    color: colors.textSecondary,
    fontSize: 14,
  },
  langChipTextActive: { color: "#2563EB" },

  // Account action items
  actionItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    gap: spacing.sm,
  },
  actionItemIcon: { fontSize: 18, width: 26, textAlign: "center" },
  actionItemText: { ...typography.body, color: colors.text, flex: 1 },

  // Danger button
  dangerBtn: {
    flex: 1,
    backgroundColor: colors.danger,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },
  dangerBtnText: { ...typography.label, color: "#fff", fontSize: 15 },

  version: {
    ...typography.caption,
    color: colors.textMuted,
    textAlign: "center",
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  modal: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: spacing.lg,
    width: "88%",
    maxWidth: 340,
  },

  // Picker sheet
  sheetOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  pickerSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 32,
    maxHeight: "60%",
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  sheetTitle: {
    ...typography.h3,
    color: colors.text,
    textAlign: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  sheetClose: { ...typography.label, color: colors.primary },
  dateSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 32,
    paddingHorizontal: spacing.md,
  },
  dateFallbackInput: {
    ...typography.body,
    color: colors.text,
    textAlign: "center",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: spacing.md,
    marginVertical: spacing.md,
  },
  clearDate: { ...typography.caption, color: colors.primary },
  pickerHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: "center",
    marginTop: 10,
    marginBottom: 8,
  },
  pickerOption: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  pickerOptionActive: { backgroundColor: "#EFF6FF" },
  pickerOptionText: { ...typography.body, color: colors.text, flex: 1 },
  pickerOptionTextActive: { color: "#2563EB", fontWeight: "600" },
  pickerCheck: { color: "#2563EB", fontSize: 16, fontWeight: "700" },
  modalTitle: {
    ...typography.h2,
    color: colors.text,
    textAlign: "center",
    marginBottom: spacing.sm,
  },
  modalBody: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 22,
    marginBottom: spacing.lg,
  },
  modalActions: { flexDirection: "row", gap: spacing.sm },
});
