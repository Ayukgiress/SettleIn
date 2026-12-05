import { useCallback, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, useWindowDimensions } from 'react-native';
import { runOnJS } from 'react-native-reanimated';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import { formatDateISO } from '@/lib/dates';
import { colors } from '@/theme/colors';

const DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
type DayStatus = 'overdue' | 'upcoming' | 'done' | null;
type StatusFn = (dateKey: string) => DayStatus;

interface Props {
  statusForDate: StatusFn;
  onSelectDate: (dateKey: string) => void;
  selectedDate: string | null;
}

function buildCalendar(year: number, month: number) {
  const first = new Date(year, month, 1).getDay();
  const days = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = Array(first).fill(null);
  for (let day = 1; day <= days; day += 1) cells.push(day);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export function Calendar({ statusForDate, onSelectDate, selectedDate }: Props) {
  const { width } = useWindowDimensions();
  const today = new Date();
  const todayKey = formatDateISO(today);
  const [visibleMonth, setVisibleMonth] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1),
  );
  const moveMonth = useCallback((direction: 1 | -1) => {
    setVisibleMonth((current) => new Date(current.getFullYear(), current.getMonth() + direction, 1));
  }, []);

  const swipe = Gesture.Pan()
    .activeOffsetX([-20, 20])
    .onEnd((event) => {
      if (event.translationX < -40) runOnJS(moveMonth)(1);
      else if (event.translationX > 40) runOnJS(moveMonth)(-1);
    });

  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();
  const isCurrentMonth = year === today.getFullYear() && month === today.getMonth();
  const cells = buildCalendar(year, month);
  const cellWidth = (width - 64) / 7;
  const monthLabel = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(visibleMonth);

  return (
    <GestureHandlerRootView>
      <GestureDetector gesture={swipe}>
        <View style={s.root}>
          <View style={s.header}>
            <TouchableOpacity
              onPress={() => moveMonth(-1)}
              style={s.navButton}
              accessibilityRole="button"
              accessibilityLabel="Previous month"
              hitSlop={8}
            >
              <Text style={s.navArrow}>‹</Text>
            </TouchableOpacity>
            <Text style={s.monthLabel}>{monthLabel}</Text>
            <View style={s.headerActions}>
              {(!isCurrentMonth || selectedDate !== todayKey) && (
                <TouchableOpacity
                  onPress={() => {
                    setVisibleMonth(new Date(today.getFullYear(), today.getMonth(), 1));
                    onSelectDate(todayKey);
                  }}
                  style={s.todayButton}
                  accessibilityRole="button"
                >
                  <Text style={s.todayButtonText}>Today</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                onPress={() => moveMonth(1)}
                style={s.navButton}
                accessibilityRole="button"
                accessibilityLabel="Next month"
                hitSlop={8}
              >
                <Text style={s.navArrow}>›</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={s.weekRow}>
            {DAYS.map((day, index) => (
              <Text key={`${day}-${index}`} style={[s.dayName, { width: cellWidth }]}>
                {day}
              </Text>
            ))}
          </View>

          <View style={s.grid}>
            {cells.map((day, index) => {
              if (!day) return <View key={`empty-${index}`} style={[s.cell, { width: cellWidth }]} />;
              const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const status = statusForDate(dateKey);
              const isToday = dateKey === todayKey;
              const isSelected = dateKey === selectedDate;

              return (
                <TouchableOpacity
                  key={dateKey}
                  style={[s.cell, { width: cellWidth }]}
                  onPress={() => onSelectDate(dateKey)}
                  activeOpacity={0.75}
                  accessibilityRole="button"
                  accessibilityLabel={`${new Intl.DateTimeFormat(undefined, { dateStyle: 'full' }).format(new Date(year, month, day))}${status ? `, ${status} tasks` : ', no tasks'}`}
                  accessibilityState={{ selected: isSelected }}
                >
                  <View style={[
                    s.dayCircle,
                    isToday && s.todayCircle,
                    isSelected && !isToday && s.selectedCircle,
                  ]}>
                    <Text style={[s.dayNumber, isToday && s.todayNumber, isSelected && !isToday && s.selectedNumber]}>
                      {day}
                    </Text>
                  </View>
                  <View style={s.markerSlot}>
                    {status ? <View style={[s.marker, markerColor(status)]} /> : null}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={s.legend}>
            <LegendDot color={colors.danger} label="Overdue" />
            <LegendDot color={colors.primary} label="Upcoming" />
            <LegendDot color={colors.success} label="Done" />
          </View>
        </View>
      </GestureDetector>
    </GestureHandlerRootView>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <View style={s.legendItem}>
      <View style={[s.legendMark, { backgroundColor: color }]} />
      <Text style={s.legendText}>{label}</Text>
    </View>
  );
}

function markerColor(status: Exclude<DayStatus, null>) {
  if (status === 'overdue') return { backgroundColor: colors.danger };
  if (status === 'upcoming') return { backgroundColor: colors.primary };
  return { backgroundColor: colors.success };
}

const s = StyleSheet.create({
  root: { paddingHorizontal: 16, paddingTop: 6, paddingBottom: 14 },
  header: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  navButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: colors.bg },
  navArrow: { color: colors.navBg, fontSize: 28, lineHeight: 30, fontWeight: '400' },
  monthLabel: { color: colors.text, fontSize: 17, fontWeight: '700' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  todayButton: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10, backgroundColor: colors.primaryFaint },
  todayButtonText: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  weekRow: { flexDirection: 'row', marginTop: 8, marginBottom: 4 },
  dayName: { textAlign: 'center', color: colors.textMuted, fontSize: 11, fontWeight: '700', paddingVertical: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { height: 46, alignItems: 'center', justifyContent: 'flex-start', paddingTop: 2 },
  dayCircle: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  todayCircle: { backgroundColor: colors.navBg },
  selectedCircle: { borderWidth: 1.5, borderColor: colors.primary, backgroundColor: colors.primaryFaint },
  dayNumber: { color: colors.text, fontSize: 13, fontWeight: '500' },
  todayNumber: { color: colors.surface, fontWeight: '700' },
  selectedNumber: { color: colors.primary, fontWeight: '700' },
  markerSlot: { height: 7, justifyContent: 'center' },
  marker: { width: 5, height: 5, borderRadius: 3 },
  legend: { flexDirection: 'row', justifyContent: 'center', gap: 18, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12, marginTop: 8 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendMark: { width: 7, height: 7, borderRadius: 4 },
  legendText: { color: colors.textSecondary, fontSize: 11, fontWeight: '500' },
});
