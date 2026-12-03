import { View, Text, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, runOnJS } from 'react-native-reanimated';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import { useState, useCallback } from 'react';
import { formatDateISO } from '@/lib/dates';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const { width: W } = Dimensions.get('window');
const CELL = Math.floor((W - 32) / 7);

type StatusFn = (dateKey: string) => 'overdue' | 'upcoming' | 'done' | null;

interface Props {
  statusForDate: StatusFn;
  onSelectDate: (dateKey: string) => void;
  selectedDate: string | null;
}

function buildCalendar(year: number, month: number) {
  const first = new Date(year, month, 1).getDay();
  const days  = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = Array(first).fill(null);
  for (let d = 1; d <= days; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

const MONTH_NAMES = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
];

export function Calendar({ statusForDate, onSelectDate, selectedDate }: Props) {
  const today = new Date();
  const [year,  setYear]  = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());

  const translateX = useSharedValue(0);
  const opacity    = useSharedValue(1);

  const navigate = useCallback((dir: 1 | -1) => {
    const toX = dir * -W * 0.3;
    translateX.value = withTiming(toX, { duration: 180 }, () => {
      runOnJS(setMonth)((m) => {
        const nm = m + dir;
        if (nm < 0) { runOnJS(setYear)((y) => y - 1); return 11; }
        if (nm > 11) { runOnJS(setYear)((y) => y + 1); return 0; }
        return nm;
      });
      translateX.value = dir * W * 0.3;
      translateX.value = withTiming(0, { duration: 180 });
    });
  }, []);

  const swipe = Gesture.Pan()
    .activeOffsetX([-20, 20])
    .onEnd((e) => {
      if (e.translationX < -40) runOnJS(navigate)(1);
      else if (e.translationX > 40) runOnJS(navigate)(-1);
    });

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
    opacity: opacity.value,
  }));

  const cells = buildCalendar(year, month);
  const todayKey = formatDateISO(today);

  return (
    <GestureHandlerRootView>
      <GestureDetector gesture={swipe}>
        <View style={s.root}>
          {/* Header */}
          <View style={s.header}>
            <TouchableOpacity onPress={() => navigate(-1)} style={s.navBtn} hitSlop={12}>
              <Text style={s.navArrow}>‹</Text>
            </TouchableOpacity>
            <Text style={s.monthLabel}>{MONTH_NAMES[month]} {year}</Text>
            <TouchableOpacity onPress={() => navigate(1)} style={s.navBtn} hitSlop={12}>
              <Text style={s.navArrow}>›</Text>
            </TouchableOpacity>
          </View>

          {/* Day-of-week row */}
          <View style={s.weekRow}>
            {DAYS.map((d) => (
              <Text key={d} style={s.dayName}>{d}</Text>
            ))}
          </View>

          {/* Grid */}
          <Animated.View style={[s.grid, animStyle]}>
            {cells.map((day, i) => {
              if (!day) return <View key={`e-${i}`} style={s.cell} />;
              const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const status  = statusForDate(dateKey);
              const isToday = dateKey === todayKey;
              const isSel   = dateKey === selectedDate;

              return (
                <TouchableOpacity
                  key={dateKey}
                  style={[s.cell, isSel && s.cellSelected]}
                  onPress={() => onSelectDate(dateKey)}
                  activeOpacity={0.7}
                >
                  <View style={[
                    s.dayCircle,
                    isToday && s.today,
                    isSel   && s.selectedCircle,
                  ]}>
                    <Text style={[
                      s.dayNum,
                      isToday && s.todayText,
                      isSel   && s.selectedText,
                    ]}>
                      {day}
                    </Text>
                  </View>
                  {status && (
                    <View style={[s.dot, dotColor(status)]} />
                  )}
                  {status === 'done' && (
                    <Text style={s.check}>✓</Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </Animated.View>
        </View>
      </GestureDetector>
    </GestureHandlerRootView>
  );
}

function dotColor(status: 'overdue' | 'upcoming' | 'done') {
  if (status === 'overdue')  return { backgroundColor: '#EF4444' };
  if (status === 'upcoming') return { backgroundColor: '#2563EB' };
  return { backgroundColor: '#10B981' };
}

const s = StyleSheet.create({
  root:     { paddingHorizontal: 16, paddingBottom: 8 },
  header:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12 },
  navBtn:   { padding: 4 },
  navArrow: { fontSize: 26, color: '#1E3A8A', fontWeight: '300', lineHeight: 30 },
  monthLabel:{ fontSize: 17, fontWeight: '700', color: '#0F172A' },

  weekRow:  { flexDirection: 'row', marginBottom: 4 },
  dayName:  { width: CELL, textAlign: 'center', fontSize: 11, fontWeight: '600', color: '#94A3B8', textTransform: 'uppercase' },

  grid:     { flexDirection: 'row', flexWrap: 'wrap' },
  cell:     { width: CELL, height: CELL + 8, alignItems: 'center', paddingTop: 4 },
  cellSelected: { backgroundColor: '#EFF6FF', borderRadius: 8 },

  dayCircle:     { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  today:         { backgroundColor: '#1E3A8A' },
  selectedCircle:{ borderWidth: 2, borderColor: '#2563EB' },
  dayNum:        { fontSize: 13, fontWeight: '500', color: '#0F172A' },
  todayText:     { color: '#FFFFFF', fontWeight: '700' },
  selectedText:  { color: '#2563EB', fontWeight: '700' },

  dot:   { width: 5, height: 5, borderRadius: 2.5, marginTop: 2 },
  check: { fontSize: 9, color: '#10B981', marginTop: 1, fontWeight: '700' },
});
