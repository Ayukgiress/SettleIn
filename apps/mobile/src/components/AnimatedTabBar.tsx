import { useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions, Platform } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
  withTiming,
  withRepeat,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';
import Svg, { Path, G, Circle, Rect, Line } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const { width: SCREEN_W } = Dimensions.get('window');

// ── Geometry ──────────────────────────────────────────────────────────────────
const BAR_H      = 68;
const BUMP_R     = 36;
const BUMP_DEPTH = 30;
const FAB_SIZE   = 68;

function buildBarPath(w: number, h: number, r: number, depth: number): string {
  const cx     = w / 2;
  const spread = r * 1.4;
  return [
    `M0,0`,
    `L${cx - spread},0`,
    `C${cx - spread * 0.5},0 ${cx - r},${depth} ${cx},${depth}`,
    `C${cx + r},${depth} ${cx + spread * 0.5},0 ${cx + spread},0`,
    `L${w},0`,
    `L${w},${h}`,
    `L0,${h}`,
    `Z`,
  ].join(' ');
}

type Tab = 'index' | 'calendar' | 'chat' | 'community' | 'settings';

const SPRING_SNAPPY = { damping: 16, stiffness: 280, mass: 0.7 };
const SPRING_BOUNCY = { damping: 11, stiffness: 220, mass: 0.9 };

// ── SVG Icons ─────────────────────────────────────────────────────────────────
function IconTimeline({ color, size = 24 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M3 5h18" stroke={color} strokeWidth={2} strokeLinecap="round" />
      <Path d="M3 10h14" stroke={color} strokeWidth={2} strokeLinecap="round" />
      <Path d="M3 15h10" stroke={color} strokeWidth={2} strokeLinecap="round" />
      <Circle cx="19" cy="17" r="3" stroke={color} strokeWidth={1.8} />
      <Path d="M21.5 19.5l1.5 1.5" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    </Svg>
  );
}

function IconCalendar({ color, size = 24 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x="3" y="4" width="18" height="17" rx="3" stroke={color} strokeWidth={1.8} />
      <Path d="M3 9h18" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
      <Path d="M8 2v4M16 2v4" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
      <Circle cx="8" cy="14" r="1.2" fill={color} />
      <Circle cx="12" cy="14" r="1.2" fill={color} />
      <Circle cx="16" cy="14" r="1.2" fill={color} />
    </Svg>
  );
}

function IconCommunity({ color, size = 24 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a2 2 0 01-2-2v-1"
        stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M3 4h10a2 2 0 012 2v6a2 2 0 01-2 2H7l-4 4V6a2 2 0 012-2z"
        stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

function IconSettings({ color, size = 24 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="8" r="3.5" stroke={color} strokeWidth={1.8} />
      <Path
        d="M4 20c0-4 3.582-7 8-7s8 3 8 7"
        stroke={color} strokeWidth={1.8} strokeLinecap="round"
      />
    </Svg>
  );
}

// ── Bouncing Robot ────────────────────────────────────────────────────────────
function RobotIcon({ size = 44, active }: { size?: number; active: boolean }) {
  const hi  = '#FFFFFF';
  const mid  = active ? '#60A5FA'              : '#DBEAFE';
  const eye   = active ? '#93C5FD'              : '#BFDBFE';
  const glow  = active ? 'rgba(96,165,250,0.9)' : 'rgba(191,219,254,0.9)';

  return (
    <Svg width={size} height={size} viewBox="0 0 44 44" fill="none">
      {/* ── Antenna ── */}
      <Line x1="22" y1="1" x2="22" y2="7" stroke={hi} strokeWidth={2} strokeLinecap="round" />
      <Circle cx="22" cy="1.5" r="2.2" fill={mid} />

      {/* ── Head ── */}
      <Rect x="10" y="7" width="24" height="16" rx="4" fill={hi} />

      {/* ── Eyes (large glowing) ── */}
      <Circle cx="17" cy="15" r="4" fill={eye} />
      <Circle cx="27" cy="15" r="4" fill={eye} />
      {/* pupil */}
      <Circle cx="17" cy="15" r="2" fill="#1E1B4B" />
      <Circle cx="27" cy="15" r="2" fill="#1E1B4B" />
      {/* shine */}
      <Circle cx="18.2" cy="13.8" r="1" fill={hi} />
      <Circle cx="28.2" cy="13.8" r="1" fill={hi} />

      {/* ── Mouth ── */}
      <Path
        d={active ? 'M15 20.5 Q22 24 29 20.5' : 'M15 20.5 Q22 22.5 29 20.5'}
        stroke={mid} strokeWidth={2} strokeLinecap="round" fill="none"
      />

      {/* ── Ear bolts ── */}
      <Circle cx="10" cy="15" r="2" fill={mid} />
      <Circle cx="34" cy="15" r="2" fill={mid} />

      {/* ── Neck ── */}
      <Rect x="19" y="23" width="6" height="3" rx="1.5" fill={hi} opacity={0.8} />

      {/* ── Body ── */}
      <Rect x="8" y="26" width="28" height="15" rx="4" fill={hi} />

      {/* ── Chest panel ── */}
      <Rect x="13" y="29" width="18" height="9" rx="2.5" fill={mid} opacity={0.25} />
      {/* indicator lights */}
      <Circle cx="17" cy="33.5" r="2" fill={glow} />
      <Circle cx="22" cy="33.5" r="2" fill={active ? hi : mid} />
      <Circle cx="27" cy="33.5" r="2" fill={glow} />

      {/* ── Arms ── */}
      <Rect x="1" y="27" width="7" height="5" rx="2.5" fill={hi} opacity={0.9} />
      <Rect x="36" y="27" width="7" height="5" rx="2.5" fill={hi} opacity={0.9} />
      {/* hand dots */}
      <Circle cx="3" cy="34" r="1.5" fill={mid} />
      <Circle cx="41" cy="34" r="1.5" fill={mid} />

      {/* ── Legs ── */}
      <Rect x="12" y="41" width="8" height="3" rx="1.5" fill={hi} opacity={0.85} />
      <Rect x="24" y="41" width="8" height="3" rx="1.5" fill={hi} opacity={0.85} />
    </Svg>
  );
}

// ── Side tab ──────────────────────────────────────────────────────────────────
function SideTab({
  tabKey, label, active, onPress,
}: {
  tabKey: 'index' | 'calendar' | 'community' | 'settings';
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  const iconY    = useSharedValue(0);
  const iconScale = useSharedValue(1);
  const dotScale  = useSharedValue(active ? 1 : 0);
  const labelOp   = useSharedValue(active ? 1 : 0.45);

  useEffect(() => {
    iconScale.value = withSequence(
      withSpring(0.82, SPRING_SNAPPY),
      withSpring(1,    SPRING_BOUNCY),
    );
    iconY.value    = withSpring(active ? -3 : 0, SPRING_BOUNCY);
    dotScale.value = withSpring(active ? 1 : 0, SPRING_SNAPPY);
    labelOp.value  = withTiming(active ? 1 : 0.45, { duration: 180 });
  }, [active]);

  const iconStyle  = useAnimatedStyle(() => ({
    transform: [{ scale: iconScale.value }, { translateY: iconY.value }],
  }));
  const dotStyle   = useAnimatedStyle(() => ({
    transform: [{ scale: dotScale.value }],
    opacity: dotScale.value,
  }));
  const labelStyle = useAnimatedStyle(() => ({ opacity: labelOp.value }));

  return (
    <TouchableOpacity style={st.tab} onPress={onPress} activeOpacity={0.7}>
      <Animated.View style={iconStyle}>
        {tabKey === 'index'
          ? <IconTimeline  color={active ? '#FFFFFF' : 'rgba(255,255,255,0.4)'} size={24} />
          : tabKey === 'calendar'
          ? <IconCalendar  color={active ? '#FFFFFF' : 'rgba(255,255,255,0.4)'} size={24} />
          : tabKey === 'community'
          ? <IconCommunity color={active ? '#FFFFFF' : 'rgba(255,255,255,0.4)'} size={24} />
          : <IconSettings  color={active ? '#FFFFFF' : 'rgba(255,255,255,0.4)'} size={24} />}
      </Animated.View>
      <Animated.Text style={[st.label, active && st.labelActive, labelStyle]}>
        {label}
      </Animated.Text>
      <Animated.View style={[st.dot, dotStyle]} />
    </TouchableOpacity>
  );
}

// ── Center FAB with bouncing robot ────────────────────────────────────────────
function CenterFab({ active, onPress }: { active: boolean; onPress: () => void }) {
  const pressScale = useSharedValue(1);
  const bounceY    = useSharedValue(0);
  const glow       = useSharedValue(active ? 1 : 0);
  const isRunning  = useRef(false); // kept for future use

  // Continuous idle bounce
  useEffect(() => {
    bounceY.value = withRepeat(
      withSequence(
        withSpring(-5, { damping: 5, stiffness: 160, mass: 0.5 }),
        withSpring(0,  { damping: 5, stiffness: 160, mass: 0.5 }),
      ),
      -1,
      false,
    );
  }, []);

  // Press feedback + glow on active
  useEffect(() => {
    pressScale.value = withSequence(
      withSpring(0.84, { damping: 10, stiffness: 340 }),
      withSpring(1.1,  SPRING_BOUNCY),
      withSpring(1,    SPRING_SNAPPY),
    );
    glow.value = withTiming(active ? 1 : 0, { duration: 280 });
  }, [active]);

  const fabStyle  = useAnimatedStyle(() => ({
    transform: [{ scale: pressScale.value }],
  }));
  const robotStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: bounceY.value }],
  }));
  const glowStyle = useAnimatedStyle(() => ({
    opacity: interpolate(glow.value, [0, 1], [0, 0.5], Extrapolation.CLAMP),
    transform: [{ scale: interpolate(glow.value, [0, 1], [0.7, 1.5], Extrapolation.CLAMP) }],
  }));

  return (
    <TouchableOpacity
      style={st.fabTouch}
      onPress={onPress}
      activeOpacity={0.9}
      accessibilityLabel="Ask"
      accessibilityRole="button"
    >
      {/* Animated glow ring */}
      <Animated.View style={[st.fabGlow, glowStyle]} />

      <Animated.View style={fabStyle}>
        <LinearGradient
          colors={active ? ['#60A5FA', '#2563EB'] : ['#3B5FD4', colors.navBg]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={st.fab}
        >
          {/* Bouncing robot inside the FAB */}
          <Animated.View style={robotStyle}>
            <RobotIcon size={46} active={active} />
          </Animated.View>
        </LinearGradient>
      </Animated.View>

      <Text style={[st.fabLabel, active && st.fabLabelActive]}>Ask</Text>
    </TouchableOpacity>
  );
}

// ── Main bar ──────────────────────────────────────────────────────────────────
interface AnimatedTabBarProps {
  state: any;
  descriptors: any;
  emitter: any;
  navigateToTab: (routeKey: string) => void;
}

export function AnimatedTabBar({ state, descriptors, emitter, navigateToTab }: AnimatedTabBarProps) {
  const insets    = useSafeAreaInsets();
  const activeKey = state.routes[state.index].name as Tab;
  const prevKey   = useRef<Tab>(activeKey);
  const barY      = useSharedValue(0);

  useEffect(() => {
    if (prevKey.current !== activeKey) {
      barY.value = withSequence(
        withTiming(2.5, { duration: 45 }),
        withSpring(0, SPRING_BOUNCY),
      );
      prevKey.current = activeKey;
    }
  }, [activeKey]);

  const barStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: barY.value }],
  }));

  const handlePress = (key: Tab) => {
    const route = state.routes.find((r: any) => r.name === key);
    if (!route) return;

    const isFocused = activeKey === key;

    emitter.emit('tabPress', {
      target: route.key,
      canPreventDefault: true,
      defaultPrevented: false,
      preventDefault() { this.defaultPrevented = true; },
    });

    if (!isFocused) {
      navigateToTab(route.key);
    }
  };

  const pb     = Math.max(insets.bottom, 6);
  const totalH = BAR_H + pb;
  const path   = buildBarPath(SCREEN_W, totalH, BUMP_R, BUMP_DEPTH);

  return (
    <View style={[st.outer, { height: totalH }]} pointerEvents="box-none">

      {/* ── SVG bar shape (shadow + fill + border) ── */}
      <Animated.View style={[StyleSheet.absoluteFill, barStyle]} pointerEvents="none">
        {/* Shadow layer */}
        <Svg width={SCREEN_W} height={totalH} style={StyleSheet.absoluteFill}>
          <G transform="translate(0,3)">
            <Path d={path} fill="rgba(0,0,0,0.07)" />
          </G>
        </Svg>
        {/* Fill + border */}
        <Svg width={SCREEN_W} height={totalH} style={StyleSheet.absoluteFill}>
          <Path d={path} fill={colors.navBg} />
          <Path d={path} fill="none" stroke={colors.navBgMid} strokeWidth={1} />
        </Svg>
      </Animated.View>

      {/* ── Tab row ── */}
      <View style={[st.row, { paddingBottom: pb }]} pointerEvents="box-none">
        <SideTab
          tabKey="index"
          label="Timeline"
          active={activeKey === 'index'}
          onPress={() => handlePress('index')}
        />
        <SideTab
          tabKey="calendar"
          label="Calendar"
          active={activeKey === 'calendar'}
          onPress={() => handlePress('calendar')}
        />
        {/* Spacer for the bump */}
        <View style={{ width: BUMP_R * 2 + 20 }} />
        <SideTab
          tabKey="community"
          label="Community"
          active={activeKey === 'community'}
          onPress={() => handlePress('community')}
        />
        <SideTab
          tabKey="settings"
          label="Me"
          active={activeKey === 'settings'}
          onPress={() => handlePress('settings')}
        />
      </View>

      {/* ── Floating robot FAB ── */}
      <View style={[st.fabContainer, { bottom: pb + 2 }]} pointerEvents="box-none">
        <CenterFab
          active={activeKey === 'chat'}
          onPress={() => handlePress('chat')}
        />
      </View>
    </View>
  );
}

export function StandaloneAnimatedTabBar({
  activeTab,
  onNavigate,
}: {
  activeTab: Tab;
  onNavigate: (tab: Tab) => void;
}) {
  const routes = [
    { key: 'index',     name: 'index'     },
    { key: 'calendar',  name: 'calendar'  },
    { key: 'chat',      name: 'chat'      },
    { key: 'community', name: 'community' },
    { key: 'settings',  name: 'settings'  },
  ];
  const state = { routes, index: routes.findIndex((route) => route.name === activeTab) };

  return (
    <AnimatedTabBar
      state={state}
      descriptors={{}}
      emitter={{ emit: () => undefined }}
      navigateToTab={(routeKey) => onNavigate(routeKey as Tab)}
    />
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const st = StyleSheet.create({
  outer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  row: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: BAR_H,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },

  // Side tabs
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: spacing.sm,
    gap: 3,
  },
  label: {
    fontSize: 10,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.45)',
    letterSpacing: 0.3,
  },
  labelActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
  },

  // FAB
  fabContainer: {
    position: 'absolute',
    left: SCREEN_W / 2 - FAB_SIZE / 2,
    width: FAB_SIZE,
    alignItems: 'center',
  },
  fabTouch: {
    alignItems: 'center',
    gap: 4,
  },
  fabGlow: {
    position: 'absolute',
    top: -6,
    width: FAB_SIZE + 20,
    height: FAB_SIZE + 20,
    borderRadius: (FAB_SIZE + 20) / 2,
    backgroundColor: colors.primary,
  },
  fab: {
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: FAB_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.surface,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.55,
        shadowRadius: 16,
      },
      android: { elevation: 18 },
    }),
  },
  fabLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.5)',
    letterSpacing: 0.3,
  },
  fabLabelActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
