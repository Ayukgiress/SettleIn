import { useTimelineScreen } from "@/hooks/useTimeline";
import { useCelebrations, type CelebrationEvent } from "@/hooks/useCelebrations";
import { CelebrationToast } from "@/components/CelebrationToast";
import { t } from "@/i18n";
import { formatDateISO } from "@/lib/dates";
import { useAuthStore } from "@/store/auth.store";
import { useProfileStore } from "@/store/profile.store";
import type { TimelineEntry } from "@/store/timeline.store";
import { colors } from "@/theme/colors";
import { typography } from "@/theme/typography";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
    ActivityIndicator,
    FlatList,
    Pressable,
    RefreshControl,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withDelay,
    withSpring,
    withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle, Path } from "react-native-svg";

// Stable aliases — maps local P.* names to canonical theme tokens
const P = {
  navy: colors.navBg,
  blue: colors.primary,
  blueLight: colors.primaryLight,
  blueFaint: colors.primaryFaint,
  white: "#FFFFFF",
  bg: colors.bg,
  surface: colors.surface,
  slate: colors.text,
  slateLight: colors.textSecondary,
  muted: colors.textMuted,
  border: colors.border,
  danger: colors.danger,
  dangerBg: colors.dangerLight,
  dangerBorder: "#FECACA",
  warning: colors.warning,
  warningBg: colors.warningLight,
  success: colors.success,
  successBg: colors.successLight,
  successBorder: "#6EE7B7",
} as const;

type Filter = "all" | "pending" | "done";

// ─── What's next banner ───────────────────────────────────────────────────────
function WhatsNextBanner({
  item,
  onPress,
}: {
  item: TimelineEntry;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={wn.banner} onPress={onPress} activeOpacity={0.85}>
      <View style={wn.left}>
        <Text style={wn.label}>WHAT'S NEXT</Text>
        <Text style={wn.title} numberOfLines={1}>
          {item.title}
        </Text>
        {item.dueDate && (
          <Text style={wn.due}>
            Due {formatDateISO(new Date(item.dueDate))}
          </Text>
        )}
      </View>
      <Text style={wn.arrow}>›</Text>
    </TouchableOpacity>
  );
}
const wn = StyleSheet.create({
  banner: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 16,
    marginBottom: 10,
    backgroundColor: "rgba(255,255,255,0.14)",
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.22)",
  },
  left: { flex: 1 },
  label: {
    fontSize: 9,
    fontWeight: "800",
    color: "rgba(255,255,255,0.5)",
    letterSpacing: 1.2,
    marginBottom: 2,
  },
  title: { fontSize: 13, fontWeight: "700", color: P.white },
  due: { fontSize: 11, color: "rgba(255,255,255,0.55)", marginTop: 2 },
  arrow: { fontSize: 22, color: "rgba(255,255,255,0.5)", paddingLeft: 8 },
});

// ─── Bell ─────────────────────────────────────────────────────────────────────
function BellIcon({ alert }: { alert: boolean }) {
  const c = alert ? P.danger : "rgba(255,255,255,0.8)";
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path
        d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"
        stroke={c}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M13.73 21a2 2 0 01-3.46 0"
        stroke={c}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}

// ─── Progress ring (white on navy) ───────────────────────────────────────────
function ProgressRing({ pct, size = 48 }: { pct: number; size?: number }) {
  const r = (size - 5) / 2;
  const circ = 2 * Math.PI * r;
  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="rgba(255,255,255,0.2)"
          strokeWidth={4.5}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={P.white}
          strokeWidth={4.5}
          fill="none"
          strokeDasharray={`${circ}`}
          strokeDashoffset={circ * (1 - pct / 100)}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={StyleSheet.absoluteFill as any}>
        <View
          style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
        >
          <Text style={{ fontSize: 10, fontWeight: "800", color: P.white }}>
            {pct}%
          </Text>
        </View>
      </View>
    </View>
  );
}

// ─── Filter pills (live inside navy header) ───────────────────────────────────
function FilterPills({
  active,
  onChange,
  counts,
}: {
  active: Filter;
  onChange: (f: Filter) => void;
  counts: Record<Filter, number>;
}) {
  const PILLS: { id: Filter; label: string }[] = [
    { id: "all", label: "All" },
    { id: "pending", label: "Pending" },
    { id: "done", label: "Done" },
  ];
  return (
    <View style={fp.row}>
      {PILLS.map((p) => (
        <TouchableOpacity
          key={p.id}
          style={[fp.pill, active === p.id && fp.pillActive]}
          onPress={() => onChange(p.id)}
          activeOpacity={0.75}
        >
          <Text style={[fp.label, active === p.id && fp.labelActive]}>
            {p.label}
          </Text>
          <View style={[fp.count, active === p.id && fp.countActive]}>
            <Text style={[fp.countText, active === p.id && fp.countTextActive]}>
              {counts[p.id]}
            </Text>
          </View>
        </TouchableOpacity>
      ))}
    </View>
  );
}
const fp = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.12)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  pillActive: { backgroundColor: P.white, borderColor: P.white },
  label: { fontSize: 13, fontWeight: "600", color: "rgba(255,255,255,0.7)" },
  labelActive: { color: P.navy },
  count: {
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  countActive: { backgroundColor: P.blueLight },
  countText: {
    fontSize: 11,
    fontWeight: "700",
    color: "rgba(255,255,255,0.8)",
  },
  countTextActive: { color: P.blue },
});

// ─── Task card ────────────────────────────────────────────────────────────────
const PRIORITY_LEFT: Record<string, string> = {
  high: P.danger,
  medium: P.warning,
  low: P.muted,
};

const STATUS_LABEL: Record<
  string,
  { label: string; color: string; bg: string }
> = {
  pending: { label: "Pending", color: P.muted, bg: "#F1F5F9" },
  in_progress: { label: "In progress", color: P.blue, bg: P.blueFaint },
  completed: { label: "Done", color: P.success, bg: P.successBg },
};

function TaskCard({ item, index }: { item: TimelineEntry; index: number }) {
  const router = useRouter();
  const op = useSharedValue(0);
  const ty = useSharedValue(10);
  const isDone = item.status === "completed";
  const isOverdue =
    !isDone && !!item.dueDate && new Date(item.dueDate) < new Date();
  const st = STATUS_LABEL[item.status] ?? STATUS_LABEL.pending;
  const leftColor = isOverdue
    ? P.danger
    : (PRIORITY_LEFT[item.priority] ?? P.muted);

  useEffect(() => {
    op.value = withDelay(index * 35, withTiming(1, { duration: 260 }));
    ty.value = withDelay(index * 35, withSpring(0, { damping: 20 }));
  }, []);

  const aStyle = useAnimatedStyle(() => ({
    opacity: op.value,
    transform: [{ translateY: ty.value }],
  }));

  const dueText = item.dueDate ? formatDateISO(new Date(item.dueDate)) : null;

  return (
    <Animated.View style={aStyle}>
      <Pressable
        style={[tc.card, isDone && tc.cardDone, isOverdue && tc.cardOverdue]}
        onPress={() => router.push(`/item/${item.key}`)}
        android_ripple={{ color: P.blueLight }}
      >
        {/* Left accent bar */}
        <View style={[tc.accent, { backgroundColor: leftColor }]} />

        {/* Content */}
        <View style={tc.body}>
          {/* Title row */}
          <View style={tc.titleRow}>
            <Text style={[tc.title, isDone && tc.titleDone]} numberOfLines={2}>
              {item.title}
            </Text>
            {/* Status badge */}
            <View style={[tc.badge, { backgroundColor: st.bg }]}>
              <Text style={[tc.badgeText, { color: st.color }]}>
                {st.label}
              </Text>
            </View>
          </View>

          {/* Meta row */}
          <View style={tc.metaRow}>
            {dueText && (
              <View style={tc.metaItem}>
                <Text style={tc.metaIcon}>📅</Text>
                <Text style={[tc.metaText, isOverdue && tc.metaOverdue]}>
                  {isOverdue ? `Overdue · ${dueText}` : dueText}
                </Text>
              </View>
            )}
            {item.category ? (
              <View style={tc.metaItem}>
                <Text style={tc.metaIcon}>🏷</Text>
                <Text style={tc.metaText}>{item.category}</Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* Chevron */}
        <Text style={[tc.chevron, isDone && { color: P.successBorder }]}>
          ›
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const tc = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "stretch",
    backgroundColor: P.surface,
    borderRadius: 14,
    marginHorizontal: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: P.border,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  cardDone: { borderColor: P.successBorder, backgroundColor: "#FAFFFE" },
  cardOverdue: { borderColor: P.dangerBorder, backgroundColor: P.dangerBg },

  accent: { width: 4, borderRadius: 0 },

  body: { flex: 1, paddingHorizontal: 12, paddingVertical: 12 },
  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    marginBottom: 6,
  },
  title: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: P.slate,
    lineHeight: 20,
  },
  titleDone: { color: P.muted, textDecorationLine: "line-through" },

  badge: {
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    flexShrink: 0,
    alignSelf: "flex-start",
  },
  badgeText: { fontSize: 11, fontWeight: "600" },

  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flexWrap: "wrap",
  },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaIcon: { fontSize: 11 },
  metaText: { fontSize: 12, color: P.muted },
  metaOverdue: { color: P.danger, fontWeight: "600" },

  chevron: {
    fontSize: 22,
    color: P.border,
    alignSelf: "center",
    paddingRight: 12,
    fontWeight: "300",
  },
});

// ─── Section separator ────────────────────────────────────────────────────────
function GroupLabel({
  label,
  count,
  color,
}: {
  label: string;
  count: number;
  color: string;
}) {
  return (
    <View style={gl.row}>
      <View style={[gl.dot, { backgroundColor: color }]} />
      <Text style={gl.label}>{label}</Text>
      <View style={[gl.badge, { backgroundColor: color + "18" }]}>
        <Text style={[gl.badgeText, { color }]}>{count}</Text>
      </View>
    </View>
  );
}
const gl = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  dot: { width: 7, height: 7, borderRadius: 3.5 },
  label: {
    fontSize: 11,
    fontWeight: "700",
    color: P.slateLight,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    flex: 1,
  },
  badge: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { fontSize: 11, fontWeight: "700" },
});

// ─── Empty ────────────────────────────────────────────────────────────────────
function EmptyState({ filter }: { filter: Filter }) {
  const cfg = {
    all: {
      icon: "📋",
      title: "No tasks yet",
      sub: "Your timeline will appear here once loaded.",
    },
    pending: {
      icon: "🎉",
      title: "All caught up!",
      sub: "No pending tasks — great work.",
    },
    done: {
      icon: "✅",
      title: "Nothing done yet",
      sub: "Complete tasks to see them here.",
    },
  }[filter];
  return (
    <View style={em.wrap}>
      <Text style={em.icon}>{cfg.icon}</Text>
      <Text style={em.title}>{cfg.title}</Text>
      <Text style={em.sub}>{cfg.sub}</Text>
    </View>
  );
}
const em = StyleSheet.create({
  wrap: { alignItems: "center", paddingVertical: 72, paddingHorizontal: 32 },
  icon: { fontSize: 52, marginBottom: 16 },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: P.slate,
    marginBottom: 8,
    textAlign: "center",
  },
  sub: { fontSize: 14, color: P.muted, textAlign: "center", lineHeight: 21 },
});

// ─── Screen ───────────────────────────────────────────────────────────────────
type ListItem =
  | { type: "group"; id: string; label: string; count: number; color: string }
  | { type: "task"; id: string; item: TimelineEntry; index: number };

export default function TimelineScreen() {
  const router = useRouter();
  const profile = useProfileStore((s) => s.profile);
  const authUser = useAuthStore((s) => s.user);
  const [filter, setFilter] = useState<Filter>("all");
  const [celebration, setCelebration] = useState<CelebrationEvent | null>(null);

  useCelebrations((event) => setCelebration(event));

  const {
    groups,
    total,
    done,
    status,
    error,
    refreshing,
    onRefresh,
    online,
    retry,
  } = useTimelineScreen();

  const headerOp = useSharedValue(0);
  useEffect(() => {
    headerOp.value = withTiming(1, { duration: 400 });
  }, []);
  const headerStyle = useAnimatedStyle(() => ({ opacity: headerOp.value }));

  const allItems = useMemo(
    () => [
      ...groups.overdue,
      ...groups.dueSoon,
      ...groups.upcoming,
      ...groups.done,
    ],
    [groups],
  );

  const counts: Record<Filter, number> = {
    all: allItems.length,
    pending: allItems.filter((i) => i.status !== "completed").length,
    done: allItems.filter((i) => i.status === "completed").length,
  };

  // Build flat list with group label items interspersed
  const listData = useMemo((): ListItem[] => {
    const result: ListItem[] = [];

    const GROUPS: { key: keyof typeof groups; label: string; color: string }[] =
      [
        { key: "overdue", label: "Overdue", color: P.danger },
        { key: "dueSoon", label: "Due soon", color: P.warning },
        { key: "upcoming", label: "Upcoming", color: P.blue },
        { key: "done", label: "Done", color: P.success },
      ];

    for (const g of GROUPS) {
      let items = groups[g.key];

      if (filter === "pending")
        items = items.filter((i) => i.status !== "completed");
      else if (filter === "done")
        items = items.filter((i) => i.status === "completed");

      if (items.length === 0) continue;

      result.push({
        type: "group",
        id: `group-${g.key}`,
        label: g.label,
        count: items.length,
        color: g.color,
      });
      items.forEach((item, index) => {
        result.push({ type: "task", id: item.key, item, index });
      });
    }

    return result;
  }, [groups, filter]);

  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  const firstName =
    (profile?.name || authUser?.name || profile?.email || "U")
      .trim()
      .split(" ")[0] ||
    profile?.email?.split("@")[0] ||
    "there";
  const overdueCnt = groups.overdue.length;

  // What's next: first overdue, then dueSoon, then upcoming
  const nextItem =
    groups.overdue[0] ?? groups.dueSoon[0] ?? groups.upcoming[0] ?? null;

  if (status === "loading") {
    return (
      <View style={s.screen}>
        <SafeAreaView edges={["top"]} style={s.headerBand} />
        <View style={s.errorWrap}>
          <ActivityIndicator size="large" color="#2563EB" />
        </View>
      </View>
    );
  }

  if (status === "error") {
    return (
      <View style={s.screen}>
        <SafeAreaView edges={["top"]} style={s.headerBand} />
        <View style={s.errorWrap}>
          <Text style={s.errorIcon}>⚠️</Text>
          <Text style={s.errorTitle}>{t("common.error")}</Text>
          <Text style={s.errorSub}>{error}</Text>
          <TouchableOpacity style={s.retryBtn} onPress={retry}>
            <Text style={s.retryText}>{t("common.retry")}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={s.screen}>
      <CelebrationToast event={celebration} onDismiss={() => setCelebration(null)} />
      {/* ── Navy header band ── */}
      <SafeAreaView edges={["top"]} style={s.headerBand}>
        <Animated.View style={headerStyle}>
          {/* Top row */}
          <View style={s.topRow}>
            <TouchableOpacity
              style={s.avatar}
              onPress={() => router.push("/(tabs)/settings")}
              activeOpacity={0.8}
            >
              <Text style={s.avatarText}>
                {(profile?.name || authUser?.name || profile?.email || "U")
                  .split(" ")
                  .map((w) => w[0] ?? "")
                  .slice(0, 2)
                  .join("")
                  .toUpperCase() || "U"}
              </Text>
            </TouchableOpacity>

            <View style={s.greetingCol}>
              <Text style={s.greeting}>
                {t("home.greeting", { name: firstName })} 👋
              </Text>
              <Text style={s.subGreeting}>
                {overdueCnt > 0
                  ? `${overdueCnt} task${overdueCnt > 1 ? "s" : ""} need attention`
                  : `${total - done} task${total - done !== 1 ? "s" : ""} remaining`}
              </Text>
            </View>

            <View style={s.headerActions}>
              <ProgressRing pct={pct} size={48} />
              <TouchableOpacity
                style={[s.bellBtn, overdueCnt > 0 && s.bellBtnAlert]}
                activeOpacity={0.7}
              >
                <BellIcon alert={overdueCnt > 0} />
                {overdueCnt > 0 && <View style={s.bellDot} />}
              </TouchableOpacity>
            </View>
          </View>

          {/* What's next banner */}
          {nextItem && (
            <WhatsNextBanner
              item={nextItem}
              onPress={() => router.push(`/item/${nextItem.key}`)}
            />
          )}

          {/* Arrival / offline chips */}
          {(!online || profile?.arrivalDate) && (
            <View style={s.chipsRow}>
              {profile?.arrivalDate &&
                (() => {
                  const diff = Math.floor(
                    (Date.now() - new Date(profile.arrivalDate!).getTime()) /
                      86_400_000,
                  );
                  return (
                    <View style={s.chip}>
                      <Text style={s.chipText}>
                        {diff < 0
                          ? `✈️ Arriving in ${Math.abs(diff)}d`
                          : `✈️ Day ${diff}`}
                      </Text>
                    </View>
                  );
                })()}
              {!online && (
                <View style={[s.chip, { borderColor: P.warning + "60" }]}>
                  <Text style={[s.chipText, { color: P.warning }]}>
                    📴 Offline
                  </Text>
                </View>
              )}
            </View>
          )}

          {/* Filter pills */}
          <FilterPills active={filter} onChange={setFilter} counts={counts} />
        </Animated.View>
      </SafeAreaView>

      {/* ── Task list ── */}
      <FlatList
        data={listData}
        keyExtractor={(item) => item.id}
        contentContainerStyle={s.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={P.blue}
          />
        }
        renderItem={({ item }) => {
          if (item.type === "group") {
            return (
              <GroupLabel
                label={item.label}
                count={item.count}
                color={item.color}
              />
            );
          }
          return <TaskCard item={item.item} index={item.index} />;
        }}
        ListEmptyComponent={<EmptyState filter={filter} />}
        ListFooterComponent={<View style={{ height: 110 }} />}
      />
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: P.bg },
  headerBand: { backgroundColor: P.navy },

  topRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    gap: 12,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.15)",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.3)",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  avatarText: { fontSize: 14, fontWeight: "700", color: P.white },
  greetingCol: { flex: 1 },
  greeting: { fontSize: 16, fontWeight: "700", color: P.white },
  subGreeting: { fontSize: 12, color: "rgba(255,255,255,0.6)", marginTop: 1 },

  headerActions: { flexDirection: "row", alignItems: "center", gap: 10 },
  bellBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.12)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  bellBtnAlert: {
    borderColor: P.danger,
    backgroundColor: "rgba(239,68,68,0.2)",
  },
  bellDot: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: P.danger,
    borderWidth: 1.5,
    borderColor: P.navy,
  },

  chipsRow: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  chip: {
    backgroundColor: "rgba(255,255,255,0.12)",
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    flexDirection: "row",
    alignItems: "center",
  },
  chipText: {
    fontSize: 12,
    color: "rgba(255,255,255,0.85)",
    fontWeight: "500",
  },

  listContent: { paddingTop: 4 },

  errorWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
  },
  errorIcon: { fontSize: 40, marginBottom: 16 },
  errorTitle: { ...typography.h2, color: P.slate, marginBottom: 8 },
  errorSub: {
    ...typography.body,
    color: P.muted,
    textAlign: "center",
    marginBottom: 24,
    lineHeight: 22,
  },
  retryBtn: {
    backgroundColor: P.blue,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 32,
  },
  retryText: { fontSize: 15, fontWeight: "700", color: P.white },
});
