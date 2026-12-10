import { AppointmentModal } from "@/components/AppointmentModal";
import { packText } from "@/hooks/useLocalized";
import { useNetwork } from "@/hooks/useNetwork";
import { useReminders } from "@/hooks/useReminders";
import { t } from "@/i18n";
import {
    pickDocument,
    takeDocumentPhoto,
    uploadDocument,
} from "@/lib/documents";
import { useAppointmentStore } from "@/store/appointments.store";
import { useCostStore } from "@/store/cost.store";
import { useOutboxStore } from "@/store/outbox.store";
import { usePackStore } from "@/store/pack.store";
import { useProfileStore } from "@/store/profile.store";
import { useSettingsStore } from "@/store/settings.store";
import { useTimelineStore } from "@/store/timeline.store";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";
import { typography } from "@/theme/typography";
import { caBcPack } from "@settlein/country-packs";
import * as Calendar from "expo-calendar";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import {
    ActionSheetIOS,
    ActivityIndicator,
    Alert,
    Clipboard,
    Linking,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle, Path } from "react-native-svg";

// ── Status config ─────────────────────────────────────────────────────────────
const STATUSES: {
  value: "pending" | "in_progress" | "completed";
  label: string;
  color: string;
  bg: string;
}[] = [
  {
    value: "pending",
    label: "Not started",
    color: colors.textSecondary,
    bg: "#F1F5F9",
  },
  {
    value: "in_progress",
    label: "In progress",
    color: colors.primary,
    bg: colors.primaryLight,
  },
  {
    value: "completed",
    label: "Done ✓",
    color: colors.success,
    bg: colors.successLight,
  },
];

const PRIORITY_COLOR: Record<string, string> = {
  high: colors.danger,
  medium: colors.warning,
  low: colors.success,
};

// ── Back arrow icon ───────────────────────────────────────────────────────────
function BackIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path
        d="M19 12H5M5 12l7-7M5 12l7 7"
        stroke="#fff"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

// ── Check icon ────────────────────────────────────────────────────────────────
function CheckIcon({ checked }: { checked: boolean }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Circle
        cx="12"
        cy="12"
        r="10"
        fill={checked ? colors.success : "transparent"}
        stroke={checked ? colors.success : colors.border}
        strokeWidth={2}
      />
      {checked && (
        <Path
          d="M8 12l3 3 5-5"
          stroke="#fff"
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </Svg>
  );
}

// ── Link icon ─────────────────────────────────────────────────────────────────
function LinkIcon({ color }: { color: string }) {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
      <Path
        d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
      />
      <Path
        d="M15 3h6v6M10 14L21 3"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

// ── Section header ────────────────────────────────────────────────────────────
function SectionHead({ label, count }: { label: string; count?: number }) {
  return (
    <View style={s.sectionHead}>
      <Text style={s.sectionLabel}>{label}</Text>
      {count !== undefined && (
        <View style={s.sectionBadge}>
          <Text style={s.sectionBadgeText}>{count}</Text>
        </View>
      )}
    </View>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function ItemDetail() {
  const { key } = useLocalSearchParams<{ key?: string }>();
  const router = useRouter();

  const pack = usePackStore((s) => s.pack);
  const packStatus = usePackStore((s) => s.status);
  const packError = usePackStore((s) => s.error);
  const fetchPack = usePackStore((s) => s.fetchPack);
  const timelineStatus = useTimelineStore((s) => s.status);
  const items = useTimelineStore((s) => s.items);
  const allPackItems = caBcPack.items;
  const documentStatuses = useTimelineStore((s) => s.documentStatuses);
  const updateItemStatus = useTimelineStore((s) => s.updateItemStatus);
  const setDocumentStatus = useTimelineStore((s) => s.setDocumentStatus);
  const documentAttachments = useTimelineStore((s) => s.documentAttachments);
  const setDocumentAttachment = useTimelineStore(
    (s) => s.setDocumentAttachment,
  );
  const enqueueDocumentUpload = useTimelineStore(
    (s) => s.enqueueDocumentUpload,
  );
  const addChange = useOutboxStore((s) => s.addChange);
  const profile = useProfileStore((s) => s.profile);
  const language = useSettingsStore((s) => s.language);
  const deviceId = useSettingsStore((s) => s.deviceId);
  const { online } = useNetwork();
  const { schedule } = useReminders();

  // pack.content is { items: PackItemContent[] } from the backend
  type LocalizedText = { en: string; fr?: string };
  type PackItemContent = {
    key: string;
    title: LocalizedText;
    what_to_say?: LocalizedText | string;
    whatToSay?: LocalizedText | string;
    priority: string;
    steps: LocalizedText[];
    documents: string[];
    cost: {
      amount: number;
      currency: string;
      note?: string;
      minimum?: number;
      maximum?: number;
      mandatory?: boolean;
      optional?: boolean;
    };
    where: { official_url: string };
    source_url: string;
    verified_on?: string;
  };
  const rawPackItems = (
    pack?.content as
      | {
          items?: PackItemContent[] | Record<string, PackItemContent>;
        }
      | undefined
  )?.items;
  const packItems: PackItemContent[] = Array.isArray(rawPackItems)
    ? rawPackItems
    : rawPackItems && typeof rawPackItems === "object"
      ? Object.entries(rawPackItems).map(([itemKey, value]) => ({
          ...value,
          key: value.key || itemKey,
        }))
      : [];
  const item = key ? packItems.find((i) => i.key === key) : undefined;
  const entry = items.find((i) => i.key === key);
  const currentStatus = entry?.status ?? "pending";

  // Dependency helpers
  const localPackItem = allPackItems.find((p) => p.key === key);
  const prerequisites = localPackItem?.prerequisites ?? [];
  const dependents = allPackItems.filter((p) =>
    p.prerequisites?.includes(key ?? ""),
  );
  const prereqEntries = prerequisites.map((pKey) => ({
    key: pKey,
    title: allPackItems.find((p) => p.key === pKey)?.title.en ?? pKey,
    status: items.find((i) => i.key === pKey)?.status ?? "pending",
  }));
  const blockedPrereqs = prereqEntries.filter((p) => p.status !== "completed");
  const outOfSequence =
    blockedPrereqs.length > 0 && currentStatus !== "completed";

  const [copied, setCopied] = useState(false);
  const [calAdded, setCalAdded] = useState(false);
  const [showApptModal, setShowApptModal] = useState(false);

  const appointment = useAppointmentStore((s) => s.appointments[key ?? ""]);
  const payment = useCostStore((s) => s.payments[key ?? ""]);
  const markPaid = useCostStore((s) => s.markPaid);
  const unmarkPaid = useCostStore((s) => s.unmarkPaid);

  const addToCalendar = async () => {
    const { status } = await Calendar.requestCalendarPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Permission needed",
        "Calendar access is required to add reminders.",
      );
      return;
    }
    const calendars = await Calendar.getCalendarsAsync(
      Calendar.EntityTypes.EVENT,
    );
    const defaultCal =
      calendars.find((c) => c.allowsModifications) ?? calendars[0];
    if (!defaultCal) return;
    const start = entry?.dueDate ? new Date(entry.dueDate) : new Date();
    start.setHours(9, 0, 0, 0);
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    await Calendar.createEventAsync(defaultCal.id, {
      title: title.text,
      startDate: start,
      endDate: end,
      notes: `SettleIn checklist item: ${title.text}`,
      alarms: [{ relativeOffset: -60 }],
    });
    setCalAdded(true);
    setTimeout(() => setCalAdded(false), 3000);
  };

  if (
    packStatus === "loading" ||
    packStatus === "idle" ||
    timelineStatus === "loading"
  )
    return <LoadingScreen />;
  if (packStatus === "error") {
    return (
      <ErrorScreen
        error={packError}
        onRetry={() => {
          if (profile) void fetchPack(profile.country, profile.region);
        }}
      />
    );
  }
  if (!pack) {
    if (profile) void fetchPack(profile.country, profile.region);
    return <LoadingScreen />;
  }
  if (!key || !item) return <EmptyScreen onBack={() => router.back()} />;

  const title = packText(item.title, language);
  const phraseFromActivePack = packText(
    item.what_to_say ?? item.whatToSay,
    language,
  );
  const localItem = caBcPack.items.find((packItem) => packItem.key === key);
  const phraseFromBundledPack = packText(localItem?.what_to_say, language);
  const whatToSay = phraseFromActivePack.text
    ? phraseFromActivePack
    : phraseFromBundledPack;
  const phraseText =
    whatToSay.text ||
    (language === "fr"
      ? `Bonjour, j’ai besoin d’aide concernant « ${title.text} ». Pourriez-vous m’indiquer les documents à fournir et les prochaines étapes ?`
      : `Hello, I need help with “${title.text}”. Could you tell me which documents I need and what the next steps are?`);

  const docs = item.documents ?? [];
  const steps = item.steps ?? [];
  const docsHave = docs.filter(
    (doc) => (documentStatuses[`${key}:${doc}`] ?? "need") === "have",
  ).length;

  const setItemStatus = (value: "pending" | "in_progress" | "completed") => {
    if (value === "completed" && blockedPrereqs.length > 0) {
      Alert.alert(
        "Complete prerequisites first?",
        `This task depends on: ${blockedPrereqs.map((p) => p.title).join(", ")}. You can still mark it complete if you handled the prerequisite another way.`,
        [
          { text: "Keep pending", style: "cancel" },
          {
            text: "Complete anyway",
            style: "destructive",
            onPress: () => {
              updateItemStatus(key, "completed");
              addChange("item_status", key, "completed", deviceId);
              void schedule();
            },
          },
        ],
      );
      return;
    }

    updateItemStatus(key, value);
    addChange("item_status", key, value, deviceId);
    void schedule();
  };

  const copyPhrase = () => {
    Clipboard.setString(phraseText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const toggleDocument = (docKey: string) => {
    const current = documentStatuses[`${key}:${docKey}`] ?? "need";
    const next = current === "have" ? "need" : "have";
    setDocumentStatus(key, docKey, next);
    addChange("document_status", `${key}:${docKey}`, next, deviceId);
    void schedule();
  };

  const attachDocument = (docKey: string) => {
    const pick = async (source: "gallery" | "camera") => {
      const picked =
        source === "camera" ? await takeDocumentPhoto() : await pickDocument();
      if (!picked) return;
      // Store local URI immediately for instant preview
      setDocumentAttachment(key, docKey, picked.uri);
      // Mark as "have"
      setDocumentStatus(key, docKey, "have");
      addChange("document_status", `${key}:${docKey}`, "have", deviceId);
      void schedule();
      if (online) {
        try {
          const { fileUrl } = await uploadDocument(key, docKey, picked);
          setDocumentAttachment(key, docKey, fileUrl);
        } catch {
          // keep local URI; will retry via outbox on next sync
          enqueueDocumentUpload({
            id: `${key}:${docKey}:${Date.now()}`,
            itemKey: key,
            docKey,
            localUri: picked.uri,
            mimeType: picked.mimeType,
            fileName: picked.fileName,
            createdAt: new Date().toISOString(),
          });
        }
      } else {
        enqueueDocumentUpload({
          id: `${key}:${docKey}:${Date.now()}`,
          itemKey: key,
          docKey,
          localUri: picked.uri,
          mimeType: picked.mimeType,
          fileName: picked.fileName,
          createdAt: new Date().toISOString(),
        });
      }
    };

    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ["Cancel", "Take Photo", "Choose from Library"],
          cancelButtonIndex: 0,
        },
        (i) => {
          if (i === 1) void pick("camera");
          else if (i === 2) void pick("gallery");
        },
      );
    } else {
      Alert.alert("Add Document", undefined, [
        { text: "Take Photo", onPress: () => void pick("camera") },
        { text: "Choose from Library", onPress: () => void pick("gallery") },
        { text: "Cancel", style: "cancel" },
      ]);
    }
  };

  return (
    <SafeAreaView style={s.screen} edges={[]}>
      {/* ── Hero header ── */}
      <LinearGradient
        colors={[colors.primary, "#5B21B6"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={s.hero}
      >
        <TouchableOpacity
          style={s.backBtn}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <BackIcon />
        </TouchableOpacity>

        <View style={s.heroContent}>
          {/* Priority pill */}
          <View
            style={[
              s.priorityPill,
              {
                backgroundColor:
                  (PRIORITY_COLOR[item.priority] ?? colors.textMuted) + "33",
              },
            ]}
          >
            <View
              style={[
                s.priorityDot,
                {
                  backgroundColor:
                    PRIORITY_COLOR[item.priority] ?? colors.textMuted,
                },
              ]}
            />
            <Text style={[s.priorityText, { color: "#fff" }]}>
              {(item.priority ?? "medium").charAt(0).toUpperCase() +
                (item.priority ?? "medium").slice(1)}{" "}
              priority
            </Text>
          </View>

          <Text style={s.heroTitle}>{title.text}</Text>

          {/* Status selector */}
          <View style={s.statusRow}>
            {STATUSES.map((st) => (
              <TouchableOpacity
                key={st.value}
                style={[
                  s.statusPill,
                  currentStatus === st.value && s.statusPillActive,
                ]}
                onPress={() => setItemStatus(st.value)}
                activeOpacity={0.75}
              >
                <Text
                  style={[
                    s.statusPillText,
                    currentStatus === st.value && s.statusPillTextActive,
                  ]}
                >
                  {st.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Stats row */}
        <View style={s.statsRow}>
          <View style={s.statItem}>
            <Text style={s.statValue}>{steps.length}</Text>
            <Text style={s.statLabel}>Steps</Text>
          </View>
          <View style={s.statDivider} />
          <View style={s.statItem}>
            <Text style={s.statValue}>
              {docsHave}/{docs.length}
            </Text>
            <Text style={s.statLabel}>Documents</Text>
          </View>
          <View style={s.statDivider} />
          <View style={s.statItem}>
            <Text
              style={[s.statValue, item.cost.amount === 0 && s.freeTopStat]}
            >
              {item.cost.amount === 0 ? "Free" : `$${item.cost.amount}`}
            </Text>
            <Text style={s.statLabel}>Cost</Text>
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        style={s.scroll}
        contentContainerStyle={s.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Offline banner ── */}
        {!online && (
          <View style={s.offlineBanner}>
            <Text style={s.offlineBannerText}>📴 {t("timeline.offline")}</Text>
          </View>
        )}

        {/* ── Out-of-sequence warning ── */}
        {outOfSequence && (
          <View style={s.seqWarning}>
            <Text style={s.seqWarningTitle}>⚠️ Complete these first</Text>
            {blockedPrereqs.map((p) => (
              <TouchableOpacity
                key={p.key}
                onPress={() => router.push(`/item/${p.key}`)}
                activeOpacity={0.7}
              >
                <Text style={s.seqWarningItem}>→ {p.title}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* ── Why this is relevant ── */}
        {localPackItem?.why_relevant && (
          <>
            <SectionHead label="Why this matters now" />
            <View style={[s.card, s.whyCard]}>
              <Text style={s.whyText}>
                {packText(localPackItem.why_relevant, language).text}
              </Text>
            </View>
          </>
        )}

        {/* ── What to say ── */}
        <SectionHead label="What to say at the counter" />
        <View style={[s.card, s.phraseCard]}>
          <Text style={s.phrasePrompt}>
            {language === "fr" ? "Dites ceci :" : "Say this:"}
          </Text>
          <Text style={s.phrase}>{phraseText}</Text>
          {whatToSay.fallback && <Text style={s.fallbackTag}>EN</Text>}
          <TouchableOpacity
            style={s.copyBtn}
            onPress={copyPhrase}
            activeOpacity={0.75}
          >
            <Text style={s.copyBtnText}>
              {copied ? "Copied!" : "Copy phrase"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* ── Steps ── */}
        <SectionHead label="Steps to complete" count={steps.length} />
        <View style={s.card}>
          {steps.map((step, i) => {
            const stepText = packText(step, language);
            const isLast = i === steps.length - 1;
            return (
              <View key={i} style={s.stepRow}>
                {/* connector line */}
                <View style={s.stepLeft}>
                  <View
                    style={[s.stepBubble, i < steps.length && s.stepBubbleDone]}
                  >
                    <Text style={s.stepBubbleText}>{i + 1}</Text>
                  </View>
                  {!isLast && <View style={s.stepLine} />}
                </View>
                <View
                  style={[s.stepBody, !isLast && { paddingBottom: spacing.md }]}
                >
                  <Text style={s.stepText}>{stepText.text}</Text>
                  {stepText.fallback && <Text style={s.fallbackTag}>EN</Text>}
                </View>
              </View>
            );
          })}
        </View>

        {/* ── Documents ── */}
        <SectionHead label="Documents needed" count={docs.length} />
        <View style={s.card}>
          {docs.map((doc, i) => {
            const composite = `${key}:${doc}`;
            const have = (documentStatuses[composite] ?? "need") === "have";
            const attachUri = documentAttachments[composite];
            const isLast = i === docs.length - 1;
            return (
              <View key={doc} style={[s.docRow, !isLast && s.docRowBorder]}>
                <TouchableOpacity
                  onPress={() => toggleDocument(doc)}
                  activeOpacity={0.7}
                >
                  <CheckIcon checked={have} />
                </TouchableOpacity>
                <Text style={[s.docLabel, have && s.docLabelDone]}>
                  {t(`docs.${doc}`)}
                </Text>
                {attachUri ? (
                  <TouchableOpacity
                    onPress={() => attachDocument(doc)}
                    activeOpacity={0.8}
                  >
                    <Image
                      source={{ uri: attachUri }}
                      style={s.docThumb}
                      contentFit="cover"
                    />
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    style={s.attachBtn}
                    onPress={() => attachDocument(doc)}
                    activeOpacity={0.75}
                  >
                    <Text style={s.attachBtnText}>📎</Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          })}
        </View>

        {/* ── Cost ── */}
        {item.cost && (
          <>
            <SectionHead label="Cost" />
            <View style={[s.card, s.costCard]}>
              <Text
                style={[
                  s.costAmount,
                  item.cost.amount === 0 && s.freeCostAmount,
                ]}
              >
                {item.cost.amount === 0
                  ? "Free"
                  : `${item.cost.currency} ${item.cost.amount}`}
              </Text>
              {item.cost.minimum !== undefined &&
                item.cost.maximum !== undefined && (
                  <Text style={s.costNote}>
                    Estimated range: {item.cost.currency} {item.cost.minimum}–
                    {item.cost.maximum}
                  </Text>
                )}
              {item.cost.note && (
                <Text style={s.costNote}>{item.cost.note}</Text>
              )}
              {(item.cost.mandatory || item.cost.optional) && (
                <Text style={s.costNote}>
                  {item.cost.mandatory ? "Mandatory cost" : "Optional cost"}
                </Text>
              )}
              {item.cost.amount > 0 && (
                <TouchableOpacity
                  style={[s.copyBtn, payment ? s.calBtnDone : undefined]}
                  onPress={() =>
                    payment
                      ? unmarkPaid(key)
                      : markPaid({
                          taskKey: key,
                          amount: item.cost.amount,
                          currency: item.cost.currency,
                          paidAt: new Date().toISOString(),
                          mandatory: Boolean(item.cost.mandatory),
                        })
                  }
                  activeOpacity={0.75}
                >
                  <Text style={s.copyBtnText}>
                    {payment
                      ? "✓ Payment recorded — tap to undo"
                      : "Mark payment complete"}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </>
        )}

        {/* ── Where to go ── */}
        {item.where?.official_url ? (
          <>
            <SectionHead label="Where to go" />
            <TouchableOpacity
              style={[s.card, s.linkCard]}
              onPress={() => Linking.openURL(item.where.official_url)}
              activeOpacity={0.75}
            >
              <View style={s.linkCardLeft}>
                <Text style={s.linkCardTitle}>Official website</Text>
                <Text style={s.linkCardUrl} numberOfLines={1}>
                  {item.where.official_url}
                </Text>
              </View>
              <LinkIcon color={colors.primary} />
            </TouchableOpacity>
          </>
        ) : null}

        {/* ── Add to calendar ── */}
        <TouchableOpacity
          style={[s.calBtn, calAdded && s.calBtnDone]}
          onPress={addToCalendar}
          activeOpacity={0.8}
        >
          <Text style={s.calBtnText}>
            {calAdded
              ? "✓ Added to Calendar"
              : "📅 Add Appointment to Calendar"}
          </Text>
        </TouchableOpacity>

        {/* ── Before / After this ── */}
        {prereqEntries.length > 0 && (
          <>
            <SectionHead label="Before this" count={prereqEntries.length} />
            <View style={s.card}>
              {prereqEntries.map((p, i) => (
                <TouchableOpacity
                  key={p.key}
                  style={[
                    s.depRow,
                    i < prereqEntries.length - 1 && s.depRowBorder,
                  ]}
                  onPress={() => router.push(`/item/${p.key}`)}
                  activeOpacity={0.75}
                >
                  <View
                    style={[
                      s.depDot,
                      {
                        backgroundColor:
                          p.status === "completed"
                            ? colors.success
                            : colors.border,
                      },
                    ]}
                  />
                  <Text
                    style={[
                      s.depLabel,
                      p.status === "completed" && s.depLabelDone,
                    ]}
                  >
                    {p.title}
                  </Text>
                  <Text style={s.depChevron}>›</Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}
        {dependents.length > 0 && (
          <>
            <SectionHead label="After this" count={dependents.length} />
            <View style={s.card}>
              {dependents.map((d, i) => {
                const depEntry = items.find((it) => it.key === d.key);
                return (
                  <TouchableOpacity
                    key={d.key}
                    style={[
                      s.depRow,
                      i < dependents.length - 1 && s.depRowBorder,
                    ]}
                    onPress={() => router.push(`/item/${d.key}`)}
                    activeOpacity={0.75}
                  >
                    <View
                      style={[
                        s.depDot,
                        {
                          backgroundColor:
                            depEntry?.status === "completed"
                              ? colors.success
                              : colors.primaryLight,
                        },
                      ]}
                    />
                    <Text style={s.depLabel}>{d.title.en}</Text>
                    <Text style={s.depChevron}>›</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        )}

        {/* ── Source / verified ── */}
        <View style={s.sourceCard}>
          {item.verified_on && (
            <Text style={s.sourceText}>✓ Verified {item.verified_on}</Text>
          )}
          <TouchableOpacity
            onPress={() => Linking.openURL(item.source_url)}
            activeOpacity={0.7}
          >
            <Text style={s.sourceLink}>View source ↗</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      <AppointmentModal
        visible={showApptModal}
        taskKey={key}
        taskTitle={title.text}
        requiredDocs={docs}
        documentStatuses={documentStatuses}
        onClose={() => setShowApptModal(false)}
      />
    </SafeAreaView>
  );
}

// ── Loading / Error / Empty ───────────────────────────────────────────────────
function LoadingScreen() {
  return (
    <SafeAreaView style={s.screen}>
      <View style={s.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    </SafeAreaView>
  );
}

function ErrorScreen({
  error,
  onRetry,
}: {
  error: string | null;
  onRetry: () => void;
}) {
  return (
    <SafeAreaView style={s.screen}>
      <View style={s.center}>
        <Text style={s.errorIcon}>⚠️</Text>
        <Text style={s.errorTitle}>{t("common.error")}</Text>
        <Text style={s.errorBody}>{error ?? t("common.error")}</Text>
        <TouchableOpacity style={s.retryBtn} onPress={onRetry}>
          <Text style={s.retryText}>{t("common.retry")}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

function EmptyScreen({ onBack }: { onBack: () => void }) {
  return (
    <SafeAreaView style={s.screen}>
      <View style={s.center}>
        <Text style={s.errorIcon}>🔍</Text>
        <Text style={s.errorTitle}>Item not found</Text>
        <TouchableOpacity style={s.retryBtn} onPress={onBack}>
          <Text style={s.retryText}>Go back</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },

  // Hero
  hero: { paddingBottom: spacing.lg, paddingTop: spacing.xxl },
  backBtn: {
    marginTop: spacing.sm,
    marginLeft: spacing.md,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroContent: { paddingHorizontal: spacing.md, paddingTop: spacing.sm },
  priorityPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: spacing.sm,
  },
  priorityDot: { width: 6, height: 6, borderRadius: 3 },
  priorityText: { fontSize: 11, fontWeight: "600", letterSpacing: 0.3 },
  heroTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: "#fff",
    lineHeight: 30,
    marginBottom: spacing.md,
  },

  // Status pills
  statusRow: {
    flexDirection: "row",
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  statusPill: {
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: "rgba(255,255,255,0.15)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
  },
  statusPillActive: {
    backgroundColor: "#fff",
    borderColor: "#fff",
  },
  statusPillText: {
    fontSize: 12,
    fontWeight: "600",
    color: "rgba(255,255,255,0.8)",
  },
  statusPillTextActive: { color: colors.primary },

  // Stats row
  statsRow: {
    flexDirection: "row",
    marginHorizontal: spacing.md,
    backgroundColor: "rgba(255,255,255,0.15)",
    borderRadius: 14,
    paddingVertical: spacing.md,
  },
  statItem: { flex: 1, alignItems: "center" },
  statValue: { fontSize: 18, fontWeight: "800", color: "#fff" },
  freeTopStat: { color: "#86EFAC" },
  statLabel: {
    fontSize: 11,
    color: "rgba(255,255,255,0.7)",
    marginTop: 2,
    fontWeight: "500",
  },
  statDivider: { width: 1, backgroundColor: "rgba(255,255,255,0.25)" },

  // Scroll
  scroll: { flex: 1 },
  scrollContent: { paddingTop: spacing.md, paddingHorizontal: spacing.md },

  // Offline
  offlineBanner: {
    backgroundColor: colors.warningLight,
    borderRadius: 10,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.warning,
  },
  offlineBannerText: {
    ...typography.bodySmall,
    color: colors.warning,
    fontWeight: "600",
  },

  // Section head
  sectionHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    marginBottom: spacing.sm,
    marginTop: spacing.md,
  },
  sectionLabel: {
    ...typography.label,
    color: colors.textSecondary,
    textTransform: "uppercase",
    fontSize: 11,
    letterSpacing: 0.7,
    flex: 1,
  },
  sectionBadge: {
    backgroundColor: colors.primaryLight,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  sectionBadgeText: { fontSize: 11, fontWeight: "700", color: colors.primary },

  // Card
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
    marginBottom: spacing.xs,
  },

  // Steps
  stepRow: {
    flexDirection: "row",
    paddingTop: spacing.md,
    paddingHorizontal: spacing.md,
  },
  stepLeft: { alignItems: "center", marginRight: spacing.md, width: 28 },
  stepBubble: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  stepBubbleDone: { backgroundColor: colors.primary },
  stepBubbleText: { fontSize: 13, fontWeight: "700", color: "#fff" },
  stepLine: {
    width: 2,
    flex: 1,
    backgroundColor: colors.border,
    marginTop: 4,
    minHeight: 16,
  },
  stepBody: { flex: 1, paddingBottom: spacing.sm },
  stepText: { ...typography.body, color: colors.text, lineHeight: 22 },
  fallbackTag: {
    alignSelf: "flex-start",
    marginTop: 4,
    backgroundColor: colors.primaryLight,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    fontSize: 10,
    fontWeight: "700",
    color: colors.primary,
  },

  // Documents
  docRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    gap: spacing.sm,
  },
  docRowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  docLabel: { ...typography.body, color: colors.text, flex: 1 },
  docLabelDone: { color: colors.textMuted, textDecorationLine: "line-through" },
  haveTag: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.success,
    backgroundColor: colors.successLight,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  docThumb: {
    width: 44,
    height: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  attachBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.primary + "40",
  },
  attachBtnText: { fontSize: 16 },

  // Cost
  costCard: { padding: spacing.lg, alignItems: "center" },
  costAmount: { fontSize: 32, fontWeight: "800", color: colors.text },
  freeCostAmount: { color: colors.success },
  costNote: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    textAlign: "center",
  },

  // Link card
  linkCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.md,
    gap: spacing.sm,
  },
  linkCardLeft: { flex: 1 },
  linkCardTitle: { ...typography.label, color: colors.text, marginBottom: 2 },
  linkCardUrl: { ...typography.caption, color: colors.primary },

  // Phrase
  phraseCard: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary + "30",
  },
  phrasePrompt: {
    ...typography.label,
    color: colors.primary,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
  },
  phrase: {
    ...typography.body,
    color: colors.text,
    fontStyle: "italic",
    lineHeight: 24,
    padding: spacing.md,
    paddingBottom: spacing.sm,
  },
  copyBtn: {
    margin: spacing.md,
    marginTop: spacing.xs,
    backgroundColor: colors.primaryLight,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: "center",
  },
  copyBtnText: { ...typography.label, color: colors.primary, fontSize: 13 },

  // Calendar button
  calBtn: {
    marginTop: spacing.md,
    backgroundColor: colors.primaryLight,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.primary + "40",
  },
  calBtnDone: {
    backgroundColor: colors.successLight,
    borderColor: colors.success + "40",
  },
  calBtnText: { ...typography.label, color: colors.primary, fontSize: 14 },

  // Source
  sourceCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: spacing.md,
    marginTop: spacing.xs,
  },
  sourceText: {
    ...typography.caption,
    color: colors.success,
    fontWeight: "600",
  },
  sourceLink: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: "600",
  },

  // Sequence warning
  seqWarning: {
    backgroundColor: colors.warningLight,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.warning,
  },
  seqWarningTitle: {
    ...typography.label,
    color: colors.warning,
    marginBottom: spacing.xs,
  },
  seqWarningItem: {
    ...typography.bodySmall,
    color: colors.text,
    marginTop: 4,
    fontWeight: "500",
  },

  // Why relevant
  whyCard: {
    backgroundColor: colors.primaryFaint ?? colors.primaryLight,
    borderColor: colors.primary + "30",
  },
  whyText: {
    ...typography.body,
    color: colors.text,
    lineHeight: 22,
    padding: spacing.md,
  },

  // Dependencies
  depRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    gap: spacing.sm,
  },
  depRowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  depDot: { width: 10, height: 10, borderRadius: 5, flexShrink: 0 },
  depLabel: { ...typography.body, color: colors.text, flex: 1 },
  depLabelDone: { color: colors.textMuted, textDecorationLine: "line-through" },
  depChevron: { fontSize: 20, color: colors.border, fontWeight: "300" },

  // States
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.lg,
  },
  errorIcon: { fontSize: 40, marginBottom: spacing.md },
  errorTitle: {
    ...typography.h2,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  errorBody: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 22,
  },
  retryBtn: {
    marginTop: spacing.lg,
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
  },
  retryText: { ...typography.label, color: "#fff", fontSize: 15 },
});
