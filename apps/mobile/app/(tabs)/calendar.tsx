import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Calendar } from '@/components/Calendar';
import { useCalendar } from '@/hooks/useTimeline';
import { formatDateISO } from '@/lib/dates';
import type { TimelineEntry } from '@/store/timeline.store';

const P = {
  navy:    '#1E3A8A',
  blue:    '#2563EB',
  bg:      '#F1F5F9',
  surface: '#FFFFFF',
  slate:   '#0F172A',
  muted:   '#94A3B8',
  border:  '#E2E8F0',
  danger:  '#EF4444',
  success: '#10B981',
};

function TaskRow({ item }: { item: TimelineEntry }) {
  const router  = useRouter();
  const isDone  = item.status === 'completed';
  const today   = new Date(); today.setHours(0, 0, 0, 0);
  const isOverdue = !isDone && new Date(item.dueDate) < today;

  return (
    <TouchableOpacity
      style={[s.row, isOverdue && s.rowOverdue, isDone && s.rowDone]}
      onPress={() => router.push(`/item/${item.key}`)}
      activeOpacity={0.75}
    >
      <View style={[s.dot, { backgroundColor: isDone ? P.success : isOverdue ? P.danger : P.blue }]} />
      <Text style={[s.rowTitle, isDone && s.rowTitleDone]} numberOfLines={2}>{item.title}</Text>
      {isDone && <Text style={s.check}>✓</Text>}
    </TouchableOpacity>
  );
}

export default function CalendarScreen() {
  const today = formatDateISO(new Date());
  const [selected, setSelected] = useState<string>(today);
  const { itemsForDate, statusForDate } = useCalendar();

  const items = itemsForDate(selected);

  return (
    <View style={s.screen}>
      <SafeAreaView edges={['top']} style={s.header}>
        <Text style={s.title}>Calendar</Text>
      </SafeAreaView>

      <View style={s.calendarCard}>
        <Calendar
          statusForDate={statusForDate}
          onSelectDate={setSelected}
          selectedDate={selected}
        />
      </View>

      <View style={s.listHeader}>
        <Text style={s.listTitle}>
          {selected === today ? 'Today' : selected}
        </Text>
        <Text style={s.listCount}>{items.length} task{items.length !== 1 ? 's' : ''}</Text>
      </View>

      <FlatList
        data={items}
        keyExtractor={(i) => i.key}
        contentContainerStyle={s.list}
        renderItem={({ item }) => <TaskRow item={item} />}
        ListEmptyComponent={
          <View style={s.empty}>
            <Text style={s.emptyIcon}>📅</Text>
            <Text style={s.emptyText}>No tasks due this day</Text>
          </View>
        }
        ListFooterComponent={<View style={{ height: 110 }} />}
      />
    </View>
  );
}

const s = StyleSheet.create({
  screen:  { flex: 1, backgroundColor: P.bg },
  header:  { backgroundColor: P.navy, paddingHorizontal: 16, paddingBottom: 14 },
  title:   { fontSize: 20, fontWeight: '700', color: '#FFFFFF', paddingTop: 8 },

  calendarCard: {
    backgroundColor: P.surface,
    marginHorizontal: 12, marginTop: 12,
    borderRadius: 16, borderWidth: 1, borderColor: P.border,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },

  listHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8,
  },
  listTitle: { fontSize: 15, fontWeight: '700', color: P.slate },
  listCount: { fontSize: 13, color: P.muted },

  list: { paddingHorizontal: 12 },

  row: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: P.surface, borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 12,
    marginBottom: 8, borderWidth: 1, borderColor: P.border,
  },
  rowOverdue: { borderColor: '#FECACA', backgroundColor: '#FEF2F2' },
  rowDone:    { borderColor: '#6EE7B7', backgroundColor: '#FAFFFE' },
  dot:        { width: 8, height: 8, borderRadius: 4, flexShrink: 0 },
  rowTitle:   { flex: 1, fontSize: 14, fontWeight: '500', color: P.slate },
  rowTitleDone:{ color: P.muted, textDecorationLine: 'line-through' },
  check:      { fontSize: 14, color: P.success, fontWeight: '700' },

  empty:     { alignItems: 'center', paddingVertical: 40 },
  emptyIcon: { fontSize: 36, marginBottom: 10 },
  emptyText: { fontSize: 14, color: P.muted },
});
