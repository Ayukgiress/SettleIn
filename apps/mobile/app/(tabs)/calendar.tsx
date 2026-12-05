import { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Calendar } from '@/components/Calendar';
import { useCalendar, useTimeline } from '@/hooks/useTimeline';
import { formatDateISO } from '@/lib/dates';
import { useTimelineStore, type TimelineEntry } from '@/store/timeline.store';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

function TaskRow({ item }: { item: TimelineEntry }) {
  const router = useRouter();
  const isDone = item.status === 'completed';
  const statusLabel = isDone ? 'DONE' : item.status === 'in_progress' ? 'IN PROGRESS' : 'TO DO';
  const statusColor = isDone ? colors.success : item.status === 'in_progress' ? colors.primary : colors.textSecondary;
  const priorityColor = item.priority === 'high' ? colors.danger : item.priority === 'medium' ? colors.warning : colors.textMuted;

  return (
    <TouchableOpacity
      style={s.taskCard}
      onPress={() => router.push(`/item/${item.key}`)}
      activeOpacity={0.75}
      accessibilityRole="button"
      accessibilityLabel={`${item.title}, ${statusLabel.toLowerCase()}, ${item.priority} priority`}
    >
      <View style={[s.priorityRail, { backgroundColor: priorityColor }]} />
      <View style={s.taskContent}>
        <Text style={[s.taskTitle, isDone && s.taskTitleDone]} numberOfLines={2}>{item.title}</Text>
        <View style={s.taskMeta}>
          <View style={[s.statusDot, { backgroundColor: statusColor }]} />
          <Text style={[s.statusText, { color: statusColor }]}>{statusLabel}</Text>
          <Text style={s.metaDivider}>·</Text>
          <Text style={s.priorityText}>{item.priority} priority</Text>
        </View>
      </View>
      <Text style={s.chevron}>›</Text>
    </TouchableOpacity>
  );
}

export default function CalendarScreen() {
  const router = useRouter();
  const today = formatDateISO(new Date());
  const [selected, setSelected] = useState(today);
  const { itemsForDate, statusForDate } = useCalendar();
  const { groups } = useTimeline();
  const timelineStatus = useTimelineStore((state) => state.status);
  const items = useMemo(() => [...itemsForDate(selected)].sort((a, b) => {
    if (a.status === 'completed' && b.status !== 'completed') return 1;
    if (a.status !== 'completed' && b.status === 'completed') return -1;
    const priority = { high: 0, medium: 1, low: 2 };
    return priority[a.priority] - priority[b.priority] || a.title.localeCompare(b.title);
  }), [itemsForDate, selected]);
  const selectedDate = new Date(`${selected}T12:00:00`);
  const selectedLabel = new Intl.DateTimeFormat(undefined, {
    weekday: 'long', month: 'long', day: 'numeric',
  }).format(selectedDate);
  const isToday = selected === today;

  return (
    <View style={s.screen}>
      <SafeAreaView edges={['top']} style={s.header}>
        <Text style={s.eyebrow}>YOUR SETTLEMENT PLAN</Text>
        <Text style={s.title}>Calendar</Text>
        <Text style={s.subtitle}>See when each next step is due.</Text>
      </SafeAreaView>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <View style={s.summaryRow}>
          <View style={s.summaryCard}>
            <View style={[s.summaryIcon, s.blueIcon]}><Text style={s.summaryGlyph}>↗</Text></View>
            <View>
              <Text style={s.summaryValue}>{groups.dueSoon.length}</Text>
              <Text style={s.summaryLabel}>Due this week</Text>
            </View>
          </View>
          <View style={s.summaryCard}>
            <View style={[s.summaryIcon, s.redIcon]}><Text style={[s.summaryGlyph, { color: colors.danger }]}>!</Text></View>
            <View>
              <Text style={s.summaryValue}>{groups.overdue.length}</Text>
              <Text style={s.summaryLabel}>Need attention</Text>
            </View>
          </View>
        </View>

        <View style={s.calendarCard}>
          <Calendar
            statusForDate={statusForDate}
            onSelectDate={setSelected}
            selectedDate={selected}
          />
        </View>

        <View style={s.agendaHeader}>
          <View style={s.agendaHeading}>
            <Text style={s.agendaEyebrow}>{isToday ? 'YOUR PLAN FOR TODAY' : 'SELECTED DAY'}</Text>
            <Text style={s.agendaTitle}>{selectedLabel}</Text>
          </View>
          <View style={s.countBadge}>
            <Text style={s.countText}>{items.length}</Text>
          </View>
        </View>

        {items.length > 0 ? (
          <View style={s.taskList}>
            {items.map((item) => <TaskRow key={item.key} item={item} />)}
          </View>
        ) : (
          <View style={s.emptyCard}>
            <View style={s.emptyIcon}><Text style={s.emptyIconText}>✓</Text></View>
            <Text style={s.emptyTitle}>{timelineStatus === 'loading' ? 'Loading your plan' : 'A clear day'}</Text>
            <Text style={s.emptyBody}>
              {timelineStatus === 'loading'
                ? 'Your scheduled steps will appear here.'
                : 'Choose a date with a marker to see what’s due, or check your full plan.'}
            </Text>
            <TouchableOpacity
              style={s.timelineButton}
              onPress={() => router.push('/(tabs)')}
              accessibilityRole="button"
            >
              <Text style={s.timelineButtonText}>View full plan <Text style={s.buttonArrow}>›</Text></Text>
            </TouchableOpacity>
          </View>
        )}
        <View style={s.bottomSpace} />
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  header: { backgroundColor: colors.navBg, paddingHorizontal: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.lg },
  eyebrow: { color: '#AFC7FF', fontSize: 10, fontWeight: '700', letterSpacing: 1.3, marginBottom: 5 },
  title: { ...typography.h1, color: colors.surface, fontSize: 26 },
  subtitle: { ...typography.bodySmall, color: '#D5E2FF', marginTop: 4 },
  scroll: { paddingTop: spacing.md },
  summaryRow: { flexDirection: 'row', gap: spacing.sm, marginHorizontal: spacing.md, marginBottom: spacing.md },
  summaryCard: { flex: 1, minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12, paddingVertical: 10 },
  summaryIcon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  blueIcon: { backgroundColor: colors.primaryFaint },
  redIcon: { backgroundColor: colors.dangerLight },
  summaryGlyph: { color: colors.primary, fontSize: 17, fontWeight: '800' },
  summaryValue: { color: colors.text, fontSize: 18, fontWeight: '800' },
  summaryLabel: { color: colors.textSecondary, fontSize: 11, fontWeight: '500', marginTop: 1 },
  calendarCard: { backgroundColor: colors.surface, marginHorizontal: spacing.md, borderRadius: 18, borderWidth: 1, borderColor: colors.border, shadowColor: '#0F172A', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.045, shadowRadius: 12, elevation: 2 },
  agendaHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: spacing.md, marginTop: spacing.lg, marginBottom: spacing.sm },
  agendaHeading: { flex: 1 },
  agendaEyebrow: { color: colors.textMuted, fontSize: 10, letterSpacing: 1, fontWeight: '700', marginBottom: 3 },
  agendaTitle: { color: colors.text, fontSize: 19, fontWeight: '700' },
  countBadge: { minWidth: 30, height: 30, borderRadius: 10, paddingHorizontal: 8, backgroundColor: colors.primaryFaint, alignItems: 'center', justifyContent: 'center' },
  countText: { color: colors.primary, fontSize: 13, fontWeight: '700' },
  taskList: { marginHorizontal: spacing.md, gap: spacing.sm },
  taskCard: { minHeight: 72, flexDirection: 'row', alignItems: 'center', overflow: 'hidden', backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.border },
  priorityRail: { width: 4, alignSelf: 'stretch' },
  taskContent: { flex: 1, paddingHorizontal: 13, paddingVertical: 12 },
  taskTitle: { color: colors.text, fontSize: 14, fontWeight: '600', lineHeight: 20 },
  taskTitleDone: { color: colors.textSecondary },
  taskMeta: { flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 5 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.35 },
  metaDivider: { color: colors.textMuted, fontSize: 12 },
  priorityText: { color: colors.textMuted, fontSize: 11, textTransform: 'capitalize' },
  chevron: { color: colors.textMuted, fontSize: 24, paddingHorizontal: 14 },
  emptyCard: { alignItems: 'center', marginHorizontal: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.lg, backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border },
  emptyIcon: { width: 44, height: 44, borderRadius: 15, backgroundColor: colors.successLight, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  emptyIconText: { color: colors.success, fontSize: 22, fontWeight: '800' },
  emptyTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
  emptyBody: { color: colors.textSecondary, fontSize: 13, lineHeight: 19, textAlign: 'center', marginTop: 5, maxWidth: 280 },
  timelineButton: { backgroundColor: colors.primary, borderRadius: 11, paddingHorizontal: 16, paddingVertical: 11, marginTop: 15 },
  timelineButtonText: { color: colors.surface, fontSize: 13, fontWeight: '700' },
  buttonArrow: { color: colors.surface, fontSize: 17 },
  bottomSpace: { height: 120 },
});
