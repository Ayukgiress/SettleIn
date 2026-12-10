import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useSharedValue, useAnimatedStyle, withTiming, withDelay, withSequence,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/theme/colors';
import type { CelebrationEvent } from '@/hooks/useCelebrations';

const MESSAGES: Record<string, { emoji: string; title: string; sub: string }> = {
  first_task: { emoji: '🎉', title: 'First task done!', sub: 'Great start — keep going.' },
  milestone_30: { emoji: '📅', title: 'Day 30 reached!', sub: 'One month in BC. You\'re doing great.' },
  milestone_60: { emoji: '🌟', title: 'Day 60 reached!', sub: 'Two months settled. Impressive progress.' },
  milestone_90: { emoji: '🏆', title: 'Day 90 reached!', sub: 'Three months in BC. You\'ve come so far.' },
  high_priority: { emoji: '✅', title: 'Key deadline done!', sub: 'That was an important one.' },
};

function eventKey(event: CelebrationEvent): string {
  if (event.type === 'first_task') return 'first_task';
  if (event.type === 'milestone') return `milestone_${event.day}`;
  return 'high_priority';
}

interface Props {
  event: CelebrationEvent | null;
  onDismiss: () => void;
}

export function CelebrationToast({ event, onDismiss }: Props) {
  const insets = useSafeAreaInsets();
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(-12);

  useEffect(() => {
    if (!event) return;
    opacity.value = withSequence(
      withTiming(1, { duration: 300 }),
      withDelay(2800, withTiming(0, { duration: 400 })),
    );
    translateY.value = withSequence(
      withTiming(0, { duration: 300 }),
      withDelay(2800, withTiming(-12, { duration: 400 })),
    );
    const timer = setTimeout(onDismiss, 3600);
    return () => clearTimeout(timer);
  }, [event]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  if (!event) return null;

  const key = eventKey(event);
  const msg = MESSAGES[key] ?? MESSAGES.high_priority;
  const title = event.type === 'high_priority'
    ? `✅ ${(event as { type: 'high_priority'; taskTitle: string }).taskTitle} done!`
    : msg.title;

  return (
    <Animated.View style={[s.toast, { top: insets.top + 12 }, animStyle]}>
      <Text style={s.emoji}>{msg.emoji}</Text>
      <View style={s.text}>
        <Text style={s.title} numberOfLines={1}>{title}</Text>
        <Text style={s.sub}>{msg.sub}</Text>
      </View>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.navBg,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  emoji: { fontSize: 24 },
  text: { flex: 1 },
  title: { fontSize: 14, fontWeight: '700', color: '#fff' },
  sub: { fontSize: 12, color: 'rgba(255,255,255,0.6)', marginTop: 1 },
});
