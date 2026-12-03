import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Svg, { Path, Circle } from 'react-native-svg';
import { useTimelineScreen } from '@/hooks/useTimeline';
import { useProfileStore } from '@/store/profile.store';
import { TaskRow, type BadgeVariant } from '@/components/ui';
import { t } from '@/i18n';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { formatDateISO } from '@/lib/dates';

const DAYS   = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

const GROUP_KEYS: { id: 'overdue' | 'dueSoon' | 'upcoming' | 'done'; key: string; color: string }[] = [
  { id: 'overdue',  key: 'timeline.overdue',  color: colors.danger  },
  { id: 'dueSoon',  key: 'timeline.dueSoon',  color: colors.warning },
  { id: 'upcoming', key: 'timeline.upcoming', color: colors.primary },
  { id: 'done',     key: 'timeline.done',     color: colors.success },
];

// ── Sub-components ────────────────────────────────────────────────────────────

function BellIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path
        d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"
        stroke={colors.textSecondary} strokeWidth={1.8}
        strokeLinecap="round" strokeLinejoin="round"
      />
      <Path
        d="M13.73 21a2 2 0 01-3.46 0"
        stroke={colors.textSecondary} strokeWidth={1.8} strokeLinecap="round"
      />
    </Svg>
  );
}

function Avatar({ name, onPress }: { name: string; onPress: () => void }) {
  const initials = name
    .split(' ')
    .map((w) => w[0] ?? '')
    .slice(0, 2)
    .join('')
    .toUpperCase();
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel="View profile"
      style={s.avatar}
    >
      <Text style={s.avatarText}>{initials}</Text>
      {/* Online indicator dot */}
      <View style={s.avatarDot} />
    </TouchableOpacity>
  );
}

// ── Screen ────────────────────────────────────────────────────────────────────

export default function TimelineScreen() {
  const router  = useRouter();
  const profile = useProfileStore((s) => s.profile);
  const { groups, total, done, status, error, refreshing, onRefresh, online, retry } =
    useTimelineScreen();

  if (status === 'error') {
    return (
      <SafeAreaView style={s.screen}>
        <View style={s.center}>
          <Text style={s.errorIcon}>⚠️</Text>
          <Text style={s.errorTitle}>{t('common.error')}</Text>
          <Text style={s.errorSubtitle}>{error}</Text>
          <TouchableOpacity style={s.retryBtn} onPress={retry} accessibilityRole="button">
            <Text style={s.retryText}>{t('common.retry')}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const items = Object.values(groups).flat();
  const pct   = total === 0 ? 0 : Math.round((done / total) * 100);

  const now      = new Date();
  const dayName  = DAYS[now.getDay()];
  const dateStr  = `${MONTHS[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()}`;
  const firstName = profile?.email?.split('@')[0] ?? 'there';

  return (
    <SafeAreaView style={s.screen}>
      <ScrollView
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
      >
        {/* ── Top bar ── */}
        <View style={s.topBar}>
          {/* Left: avatar + greeting */}
          <View style={s.topLeft}>
            <Avatar
              name={profile?.email ?? 'U'}
              onPress={() => router.push('/(tabs)/settings')}
            />
            <View style={s.topGreeting}>
              <Text style={s.topHello}>Hello, {firstName} 👋</Text>
              <Text style={s.topDate}>{dayName} · {dateStr}</Text>
            </View>
          </View>

          {/* Right: notification bell */}
          <TouchableOpacity style={s.bellBtn} activeOpacity={0.7} accessibilityRole="button" accessibilityLabel="Notifications">
            <BellIcon />
            {/* Unread dot — shown when there are overdue items */}
            {groups.overdue.length > 0 && <View style={s.bellDot} />}
          </TouchableOpacity>
        </View>

        {/* ── Divider ── */}
        <View style={s.divider} />

        {/* ── Progress hero card ── */}
        <View style={s.heroCard}>
          <View style={s.heroTop}>
            <View>
              <Text style={s.heroPct}>{pct}%</Text>
              <Text style={s.heroLabel}>{t('timeline.complete')}</Text>
            </View>
            <View style={s.heroRight}>
              <View style={s.heroRing}>
                <Text style={s.heroRingText}>{done}</Text>
                <Text style={s.heroRingLabel}>done</Text>
              </View>
              <View style={s.heroRing}>
                <Text style={s.heroRingText}>{total - done}</Text>
                <Text style={s.heroRingLabel}>left</Text>
              </View>
            </View>
          </View>
          <View style={s.track}>
            <View style={[s.fill, { width: `${pct}%` as any }]} />
          </View>
          <Text style={s.heroHint}>{t('timeline.progressHint', { done, total })}</Text>
        </View>

        {/* ── Offline banner ── */}
        {!online && (
          <View style={s.banner}>
            <Text style={s.bannerIcon}>📴</Text>
            <Text style={s.bannerText}>{t('timeline.offline')}</Text>
          </View>
        )}

        {/* ── Empty state ── */}
        {items.length === 0 && (
          <View style={s.emptyWrap}>
            <Text style={s.emptyIcon}>✅</Text>
            <Text style={s.emptyTitle}>{t('timeline.empty')}</Text>
            <Text style={s.emptyHelper}>{t('timeline.emptyHelper')}</Text>
          </View>
        )}

        {/* ── Task groups ── */}
        {GROUP_KEYS.map((group) => {
          const groupItems = groups[group.id];
          if (groupItems.length === 0) return null;
          return (
            <View key={group.id} style={s.groupWrap}>
              <View style={s.groupHeader}>
                <View style={[s.groupDot, { backgroundColor: group.color }]} />
                <Text style={s.groupLabel}>{t(group.key)}</Text>
                <View style={[s.groupCount, { backgroundColor: group.color + '22' }]}>
                  <Text style={[s.groupCountText, { color: group.color }]}>{groupItems.length}</Text>
                </View>
              </View>
              {groupItems.map((item) => (
                <TaskRow
                  key={item.key}
                  title={item.title}
                  meta={item.dueDate ? formatDateISO(new Date(item.dueDate)) : '—'}
                  priority={item.priority}
                  status={item.status as BadgeVariant}
                  onPress={() => router.push(`/item/${item.key}`)}
                />
              ))}
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const AVATAR_SIZE = 44;

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  scroll: { paddingBottom: 100 },

  // ── Top bar
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  topLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.primaryLight,
  },
  avatarText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 0.5,
  },
  avatarDot: {
    position: 'absolute',
    bottom: 1,
    right: 1,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.success,
    borderWidth: 2,
    borderColor: colors.bg,
  },
  topGreeting: { flex: 1 },
  topHello: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    letterSpacing: 0.1,
  },
  topDate: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 1,
    fontWeight: '400',
  },
  bellBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.danger,
    borderWidth: 1.5,
    borderColor: colors.surface,
  },

  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    opacity: 0.6,
  },

  // ── Hero card
  heroCard: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    backgroundColor: colors.primary,
    borderRadius: 20,
    padding: spacing.lg,
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  heroPct: { fontSize: 42, fontWeight: '800', color: '#fff', lineHeight: 46 },
  heroLabel: { ...typography.bodySmall, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
  heroRight: { flexDirection: 'row', gap: spacing.sm },
  heroRing: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroRingText: { fontSize: 16, fontWeight: '800', color: '#fff', lineHeight: 18 },
  heroRingLabel: { fontSize: 9, color: 'rgba(255,255,255,0.65)', fontWeight: '600', letterSpacing: 0.4 },
  track: { height: 6, backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: 3, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: '#fff', borderRadius: 3 },
  heroHint: { ...typography.caption, color: 'rgba(255,255,255,0.6)', marginTop: spacing.sm, textAlign: 'center' },

  // ── Offline banner
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.warningLight,
    borderRadius: 12,
    padding: spacing.md,
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.warning,
    gap: spacing.sm,
  },
  bannerIcon: { fontSize: 16 },
  bannerText: { ...typography.bodySmall, color: colors.warning, fontWeight: '600', flex: 1 },

  // ── Groups
  groupWrap: { paddingHorizontal: spacing.md, marginBottom: spacing.md },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
    gap: spacing.xs,
  },
  groupDot: { width: 6, height: 6, borderRadius: 3 },
  groupLabel: {
    ...typography.label,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    fontSize: 11,
    letterSpacing: 0.6,
    flex: 1,
  },
  groupCount: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  groupCountText: { fontSize: 11, fontWeight: '700' },

  // ── Empty
  emptyWrap: { paddingHorizontal: spacing.md, alignItems: 'center', paddingVertical: spacing.xxl },
  emptyIcon: { fontSize: 48, marginBottom: spacing.md },
  emptyTitle: { ...typography.h3, color: colors.text, marginBottom: spacing.sm, textAlign: 'center' },
  emptyHelper: { ...typography.body, color: colors.textSecondary, textAlign: 'center', lineHeight: 22 },

  // ── Error
  center: { flex: 1, padding: spacing.lg, alignItems: 'center', justifyContent: 'center' },
  errorIcon: { fontSize: 40, marginBottom: spacing.md },
  errorTitle: { ...typography.h2, color: colors.text, marginBottom: spacing.sm },
  errorSubtitle: { ...typography.body, color: colors.textSecondary, textAlign: 'center', marginBottom: spacing.lg, lineHeight: 22 },
  retryBtn: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    marginTop: spacing.sm,
  },
  retryText: { ...typography.label, color: '#fff', fontSize: 15 },
});
