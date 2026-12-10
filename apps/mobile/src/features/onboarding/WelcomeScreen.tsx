import { useSettingsStore } from "@/store/settings.store";
import { useEffect, useState } from "react";
import {
    Dimensions,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import Animated, {
    Easing,
    Extrapolation,
    SharedValue,
    cancelAnimation,
    interpolate,
    useAnimatedStyle,
    useSharedValue,
    withDelay,
    withRepeat,
    withSequence,
    withSpring,
    withTiming,
} from "react-native-reanimated";
import Carousel from "react-native-reanimated-carousel";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, {
    Circle,
    Defs,
    Ellipse,
    G,
    Path,
    Polygon,
    RadialGradient,
    Stop,
    LinearGradient as SvgGradient,
} from "react-native-svg";

const { width, height } = Dimensions.get("window");

// ─── Palette ──────────────────────────────────────────────────────────────────
const P = {
  bg: "#FFFFFF",
  offWhite: "#F8FAFC",
  blue: "#2563EB", // strong, trustworthy blue
  blueDark: "#1D4ED8",
  blueDeep: "#1E3A8A",
  blueLight: "#DBEAFE",
  blueGlow: "#60A5FA",
  slate: "#0F172A",
  slateLight: "#475569",
  muted: "#94A3B8",
  border: "#E2E8F0",
};

// ─── Slides ───────────────────────────────────────────────────────────────────
const SLIDES = [
  {
    key: "a",
    title: "Your first 90 days,\nsimplified.",
    subtitle:
      "A personal checklist built around your arrival date, region, and permit.",
  },
  {
    key: "b",
    title: "Deadlines you\ncan trust.",
    subtitle:
      "Every step cites an official government source with a verified date.",
  },
  {
    key: "c",
    title: "Your data stays\nwith you.",
    subtitle: "Progress is stored on your device. No account needed to start.",
  },
];

// ─── Language toggle ─────────────────────────────────────────────────────────
function LangToggle() {
  const language = useSettingsStore((s) => s.language);
  const setLanguage = useSettingsStore((s) => s.setLanguage);
  return (
    <View style={lt.wrap}>
      {(["en", "fr"] as const).map((l) => (
        <TouchableOpacity
          key={l}
          style={[lt.pill, language === l && lt.pillActive]}
          onPress={() => setLanguage(l)}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityState={{ selected: language === l }}
        >
          <Text style={[lt.label, language === l && lt.labelActive]}>
            {l === "en" ? "EN" : "FR"}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const lt = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
  },
  pill: { paddingHorizontal: 14, paddingVertical: 6 },
  pillActive: { backgroundColor: "rgba(255,255,255,0.18)" },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: "rgba(255,255,255,0.55)",
    letterSpacing: 0.8,
  },
  labelActive: { color: "#FFFFFF" },
});

// ─── Zigzag slash ─────────────────────────────────────────────────────────────
// Sits at the bottom of the blue top section, teeth point downward into white
function ZigzagSlash() {
  const teeth = 7;
  const toothW = width / teeth;
  const amp = 18;
  const svgH = amp + 2;

  // Top edge is flat (0), zigzag cuts downward
  let pts = `0,0 `;
  for (let i = 0; i <= teeth; i++) {
    const x = i * toothW;
    const y = i % 2 === 0 ? 0 : amp;
    pts += `${x},${y} `;
  }
  pts += `${width},0`;

  return (
    <View pointerEvents="none" style={{ marginTop: -1 }}>
      <Svg width={width} height={svgH} viewBox={`0 0 ${width} ${svgH}`}>
        <Polygon points={pts} fill={P.blueDeep} />
      </Svg>
    </View>
  );
}

// ─── Animated pin logo ────────────────────────────────────────────────────────
function PinLogo({ size = 52 }: { size?: number }) {
  const drop = useSharedValue(-size * 0.4);
  const dropOp = useSharedValue(0);
  const shadow = useSharedValue(0);
  const pulse1 = useSharedValue(0);
  const pulse2 = useSharedValue(0);
  const bob = useSharedValue(0);

  useEffect(() => {
    dropOp.value = withDelay(100, withTiming(1, { duration: 250 }));
    drop.value = withDelay(100, withSpring(0, { damping: 10, stiffness: 130 }));
    shadow.value = withDelay(400, withSpring(1, { damping: 12 }));
    pulse1.value = withDelay(
      600,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 1500, easing: Easing.out(Easing.ease) }),
          withTiming(0, { duration: 0 }),
        ),
        -1,
        false,
      ),
    );
    pulse2.value = withDelay(
      1000,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 1500, easing: Easing.out(Easing.ease) }),
          withTiming(0, { duration: 0 }),
        ),
        -1,
        false,
      ),
    );
    bob.value = withDelay(
      800,
      withRepeat(
        withSequence(
          withTiming(-5, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        true,
      ),
    );
    return () => {
      cancelAnimation(drop);
      cancelAnimation(pulse1);
      cancelAnimation(pulse2);
      cancelAnimation(bob);
      cancelAnimation(shadow);
    };
  }, []);

  const pinStyle = useAnimatedStyle(() => ({
    opacity: dropOp.value,
    transform: [{ translateY: drop.value + bob.value }],
  }));
  const p1Style = useAnimatedStyle(() => ({
    opacity: interpolate(
      pulse1.value,
      [0, 0.2, 1],
      [0, 0.55, 0],
      Extrapolation.CLAMP,
    ),
    transform: [
      {
        scale: interpolate(
          pulse1.value,
          [0, 1],
          [0.3, 2.8],
          Extrapolation.CLAMP,
        ),
      },
    ],
  }));
  const p2Style = useAnimatedStyle(() => ({
    opacity: interpolate(
      pulse2.value,
      [0, 0.2, 1],
      [0, 0.35, 0],
      Extrapolation.CLAMP,
    ),
    transform: [
      {
        scale: interpolate(
          pulse2.value,
          [0, 1],
          [0.3, 3.6],
          Extrapolation.CLAMP,
        ),
      },
    ],
  }));
  const shadowStyle = useAnimatedStyle(() => ({
    opacity: interpolate(shadow.value, [0, 1], [0, 0.22], Extrapolation.CLAMP),
    transform: [{ scaleX: shadow.value }],
  }));

  const pw = size * 0.44;
  const ph = size * 0.6;
  const cr = pw / 2;

  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {/* Pulse rings */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            alignItems: "center",
            justifyContent: "center",
            marginBottom: size * 0.1,
          },
          p2Style,
        ]}
      >
        <View
          style={{
            width: size * 0.46,
            height: size * 0.46,
            borderRadius: size * 0.23,
            borderWidth: 1.5,
            borderColor: "#FFFFFF",
            opacity: 0.4,
          }}
        />
      </Animated.View>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            alignItems: "center",
            justifyContent: "center",
            marginBottom: size * 0.1,
          },
          p1Style,
        ]}
      >
        <View
          style={{
            width: size * 0.46,
            height: size * 0.46,
            borderRadius: size * 0.23,
            borderWidth: 2,
            borderColor: "#FFFFFF",
          }}
        />
      </Animated.View>

      {/* Pin */}
      <Animated.View style={[{ marginBottom: size * 0.1 }, pinStyle]}>
        <Svg width={pw} height={ph} viewBox={`0 0 ${pw} ${ph}`}>
          <Defs>
            <SvgGradient id="pinG" x1="0" y1="0" x2="0.6" y2="1">
              <Stop offset="0%" stopColor="#FFFFFF" />
              <Stop offset="100%" stopColor="#CBD5E1" />
            </SvgGradient>
            <RadialGradient id="shine" cx="30%" cy="28%" r="50%">
              <Stop offset="0%" stopColor="#fff" stopOpacity="0.6" />
              <Stop offset="100%" stopColor="#fff" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx={cr} cy={cr} r={cr} fill="url(#pinG)" />
          <Circle cx={cr} cy={cr} r={cr} fill="url(#shine)" />
          <Path
            d={`M ${cr - cr * 0.44} ${cr * 1.62} Q ${cr} ${ph * 1.04} ${cr + cr * 0.44} ${cr * 1.62}`}
            fill="#CBD5E1"
          />
          <Circle
            cx={cr}
            cy={cr}
            r={cr * 0.4}
            fill={P.blueDeep}
            opacity={0.9}
          />
          <Circle cx={cr} cy={cr} r={cr * 0.15} fill="#FFFFFF" />
        </Svg>
      </Animated.View>

      {/* Shadow */}
      <Animated.View style={[{ position: "absolute", bottom: 0 }, shadowStyle]}>
        <Svg width={size * 0.5} height={8} viewBox={`0 0 ${size * 0.5} 8`}>
          <Ellipse
            cx={size * 0.25}
            cy={4}
            rx={size * 0.2}
            ry={3}
            fill="rgba(255,255,255,0.35)"
          />
        </Svg>
      </Animated.View>
    </View>
  );
}

// ─── Floating particles (white section only) ──────────────────────────────────
const TOP_H = height * 0.26;

const PARTICLES = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  x: Math.random() * (width - 20),
  y: TOP_H * 0.1 + Math.random() * (TOP_H * 0.85),
  type: i % 3,
  size: 3 + Math.random() * 5,
  delay: Math.random() * 2500,
  duration: 5500 + Math.random() * 4500,
  drift: (Math.random() - 0.5) * 40,
}));

function Particle({ p }: { p: (typeof PARTICLES)[0] }) {
  const ty = useSharedValue(0);
  const tx = useSharedValue(0);
  const op = useSharedValue(0);

  useEffect(() => {
    op.value = withDelay(
      p.delay,
      withRepeat(
        withSequence(
          withTiming(0.45, { duration: p.duration * 0.3 }),
          withTiming(0, { duration: p.duration * 0.7 }),
        ),
        -1,
        false,
      ),
    );
    ty.value = withDelay(
      p.delay,
      withRepeat(
        withTiming(-TOP_H, { duration: p.duration, easing: Easing.linear }),
        -1,
        false,
      ),
    );
    tx.value = withDelay(
      p.delay,
      withRepeat(
        withSequence(
          withTiming(p.drift, {
            duration: p.duration * 0.5,
            easing: Easing.inOut(Easing.sin),
          }),
          withTiming(-p.drift, {
            duration: p.duration * 0.5,
            easing: Easing.inOut(Easing.sin),
          }),
        ),
        -1,
        true,
      ),
    );
    return () => {
      cancelAnimation(ty);
      cancelAnimation(tx);
      cancelAnimation(op);
    };
  }, []);

  const style = useAnimatedStyle(() => ({
    opacity: op.value,
    transform: [{ translateY: ty.value }, { translateX: tx.value }],
  }));

  const sz = p.size;
  return (
    <Animated.View
      style={[{ position: "absolute", left: p.x, top: p.y }, style]}
    >
      <Svg width={sz} height={sz} viewBox={`0 0 ${sz} ${sz}`}>
        {p.type === 0 && (
          <Circle cx={sz / 2} cy={sz / 2} r={sz / 2} fill={P.blueGlow} />
        )}
        {p.type === 1 && (
          <Circle
            cx={sz / 2}
            cy={sz / 2}
            r={sz / 2 - 0.8}
            fill="none"
            stroke={P.blueGlow}
            strokeWidth={1.2}
          />
        )}
        {p.type === 2 && (
          <G>
            <Path
              d={`M ${sz / 2} 0 L ${sz / 2} ${sz}`}
              stroke={P.blue}
              strokeWidth={1.2}
              strokeLinecap="round"
            />
            <Path
              d={`M 0 ${sz / 2} L ${sz} ${sz / 2}`}
              stroke={P.blue}
              strokeWidth={1.2}
              strokeLinecap="round"
            />
          </G>
        )}
      </Svg>
    </Animated.View>
  );
}

// ─── White section background animations ─────────────────────────────────────
const BOTTOM_H = height - TOP_H - 20;

// Rotating dashed rings — clearly visible
function RotatingRings() {
  const rot1 = useSharedValue(0);
  const rot2 = useSharedValue(0);
  const breathe = useSharedValue(0.92);

  useEffect(() => {
    rot1.value = withRepeat(
      withTiming(360, { duration: 12000, easing: Easing.linear }),
      -1,
      false,
    );
    rot2.value = withRepeat(
      withTiming(-360, { duration: 18000, easing: Easing.linear }),
      -1,
      false,
    );
    breathe.value = withRepeat(
      withSequence(
        withTiming(1.1, { duration: 3000, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.9, { duration: 3000, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      true,
    );
    return () => {
      cancelAnimation(rot1);
      cancelAnimation(rot2);
      cancelAnimation(breathe);
    };
  }, []);

  const s1 = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rot1.value}deg` }, { scale: breathe.value }],
  }));
  const s2 = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rot2.value}deg` }, { scale: breathe.value }],
  }));

  const R1 = width * 0.78;
  const R2 = width * 0.52;
  const cx = width / 2;
  const cy = BOTTOM_H * 0.38;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View
        style={[
          {
            position: "absolute",
            top: cy - R1 / 2,
            left: cx - R1 / 2,
            width: R1,
            height: R1,
            borderRadius: R1 / 2,
            borderWidth: 1.5,
            borderColor: P.blue,
            borderStyle: "dashed",
            opacity: 0.18,
          },
          s1,
        ]}
      />
      <Animated.View
        style={[
          {
            position: "absolute",
            top: cy - R2 / 2,
            left: cx - R2 / 2,
            width: R2,
            height: R2,
            borderRadius: R2 / 2,
            borderWidth: 1.5,
            borderColor: P.blueGlow,
            borderStyle: "dashed",
            opacity: 0.22,
          },
          s2,
        ]}
      />
    </View>
  );
}

// Floating orbs — use actual blue with real opacity
const ORBS = [
  { id: 0, x: -50, y: BOTTOM_H * 0.02, r: 110, delay: 0, dur: 8000 },
  { id: 1, x: width * 0.58, y: BOTTOM_H * 0.0, r: 90, delay: 800, dur: 10000 },
  {
    id: 2,
    x: width * 0.68,
    y: BOTTOM_H * 0.48,
    r: 120,
    delay: 400,
    dur: 12000,
  },
  { id: 3, x: -30, y: BOTTOM_H * 0.58, r: 85, delay: 1600, dur: 9000 },
  { id: 4, x: width * 0.3, y: BOTTOM_H * 0.72, r: 100, delay: 600, dur: 11000 },
];

function FloatOrb({ orb }: { orb: (typeof ORBS)[0] }) {
  const ty = useSharedValue(0);
  const tx = useSharedValue(0);
  const sc = useSharedValue(0.88);

  useEffect(() => {
    ty.value = withDelay(
      orb.delay,
      withRepeat(
        withSequence(
          withTiming(-28, {
            duration: orb.dur * 0.5,
            easing: Easing.inOut(Easing.sin),
          }),
          withTiming(0, {
            duration: orb.dur * 0.5,
            easing: Easing.inOut(Easing.sin),
          }),
        ),
        -1,
        true,
      ),
    );
    tx.value = withDelay(
      orb.delay,
      withRepeat(
        withSequence(
          withTiming(18, {
            duration: orb.dur * 0.55,
            easing: Easing.inOut(Easing.sin),
          }),
          withTiming(-18, {
            duration: orb.dur * 0.45,
            easing: Easing.inOut(Easing.sin),
          }),
        ),
        -1,
        true,
      ),
    );
    sc.value = withDelay(
      orb.delay,
      withRepeat(
        withSequence(
          withTiming(1.15, {
            duration: orb.dur * 0.5,
            easing: Easing.inOut(Easing.ease),
          }),
          withTiming(0.88, {
            duration: orb.dur * 0.5,
            easing: Easing.inOut(Easing.ease),
          }),
        ),
        -1,
        true,
      ),
    );
    return () => {
      cancelAnimation(ty);
      cancelAnimation(tx);
      cancelAnimation(sc);
    };
  }, []);

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateY: ty.value },
      { translateX: tx.value },
      { scale: sc.value },
    ],
  }));

  const d = orb.r * 2;
  return (
    <Animated.View
      style={[{ position: "absolute", left: orb.x, top: orb.y }, style]}
      pointerEvents="none"
    >
      <Svg width={d} height={d} viewBox={`0 0 ${d} ${d}`}>
        <Defs>
          <RadialGradient id={`og${orb.id}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={P.blueGlow} stopOpacity="0.55" />
            <Stop offset="55%" stopColor={P.blue} stopOpacity="0.22" />
            <Stop offset="100%" stopColor={P.blue} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Circle cx={orb.r} cy={orb.r} r={orb.r} fill={`url(#og${orb.id})`} />
      </Svg>
    </Animated.View>
  );
}

// Shimmer sweep — wider, more opaque, clearly visible
function ShimmerSweep() {
  const tx = useSharedValue(-width);

  useEffect(() => {
    tx.value = withDelay(
      800,
      withRepeat(
        withSequence(
          withTiming(width * 1.5, {
            duration: 1400,
            easing: Easing.inOut(Easing.ease),
          }),
          withTiming(-width, { duration: 0 }),
          withTiming(-width, { duration: 4000 }),
        ),
        -1,
        false,
      ),
    );
    return () => cancelAnimation(tx);
  }, []);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }],
  }));

  const sw = width * 0.45;
  return (
    <View
      style={[StyleSheet.absoluteFill, { overflow: "hidden" }]}
      pointerEvents="none"
    >
      <Animated.View
        style={[{ position: "absolute", top: 0, bottom: 0, width: sw }, style]}
      >
        <Svg width={sw} height={BOTTOM_H} viewBox={`0 0 ${sw} ${BOTTOM_H}`}>
          <Defs>
            <SvgGradient id="shimG" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0%" stopColor={P.blueGlow} stopOpacity="0" />
              <Stop offset="50%" stopColor={P.blueGlow} stopOpacity="0.22" />
              <Stop offset="100%" stopColor={P.blueGlow} stopOpacity="0" />
            </SvgGradient>
          </Defs>
          <Path
            d={`M 0 0 L ${sw} 0 L ${sw} ${BOTTOM_H} L 0 ${BOTTOM_H} Z`}
            fill="url(#shimG)"
          />
        </Svg>
      </Animated.View>
    </View>
  );
}

// ─── Slide ────────────────────────────────────────────────────────────────────
function Slide({
  item,
  animationValue,
}: {
  item: (typeof SLIDES)[0];
  animationValue: SharedValue<number>;
}) {
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(
      animationValue.value,
      [-1, 0, 1],
      [0, 1, 0],
      Extrapolation.CLAMP,
    ),
    transform: [
      {
        translateY: interpolate(
          animationValue.value,
          [-1, 0, 1],
          [18, 0, 18],
          Extrapolation.CLAMP,
        ),
      },
    ],
  }));
  return (
    <Animated.View style={[ss.slide, style]}>
      <Text style={ss.slideTitle}>{item.title}</Text>
      <Text style={ss.slideSub}>{item.subtitle}</Text>
    </Animated.View>
  );
}

// ─── Dot ──────────────────────────────────────────────────────────────────────
function Dot({ active }: { active: boolean }) {
  const w = useSharedValue(8);
  useEffect(() => {
    w.value = withSpring(active ? 22 : 8, { damping: 14 });
  }, [active]);
  const style = useAnimatedStyle(() => ({ width: w.value }));
  return (
    <Animated.View
      style={[
        ss.dot,
        { backgroundColor: active ? P.blue : P.slateLight },
        style,
      ]}
    />
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────
export default function WelcomeScreen({
  onGetStarted,
}: {
  onGetStarted: () => void;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const btnScale = useSharedValue(1);
  const fadeIn = useSharedValue(0);
  const slideUp = useSharedValue(20);

  useEffect(() => {
    fadeIn.value = withTiming(1, { duration: 550 });
    slideUp.value = withSpring(0, { damping: 18 });
  }, []);

  const mountStyle = useAnimatedStyle(() => ({
    opacity: fadeIn.value,
    transform: [{ translateY: slideUp.value }],
  }));
  const btnStyle = useAnimatedStyle(() => ({
    transform: [{ scale: btnScale.value }],
  }));

  return (
    <View style={ss.screen}>
      {/* ── Blue top band ── */}
      <View style={ss.topBand}>
        {/* Particles float inside the blue band */}
        {PARTICLES.map((p) => (
          <Particle key={p.id} p={p} />
        ))}

        <SafeAreaView edges={["top"]}>
          <Animated.View style={[ss.logoRow, mountStyle]}>
            <PinLogo size={52} />
            <View style={ss.logoText}>
              <Text style={ss.wordmark}>SettleIn</Text>
              <Text style={ss.tagline}>Your guide to Canada</Text>
            </View>
            <View style={{ flex: 1 }} />
            <LangToggle />
          </Animated.View>
        </SafeAreaView>
      </View>

      {/* ── Zigzag slash ── */}
      <ZigzagSlash />

      {/* ── White bottom — carousel + footer ── */}
      <View style={ss.bottom}>
        {/* Background animations */}
        <RotatingRings />
        {ORBS.map((orb) => (
          <FloatOrb key={orb.id} orb={orb} />
        ))}
        <ShimmerSweep />
        <View style={ss.carouselWrap}>
          <Carousel
            width={width}
            height={170}
            data={SLIDES}
            onSnapToItem={setActiveIndex}
            renderItem={({ item, animationValue }) => (
              <Slide item={item} animationValue={animationValue} />
            )}
            mode="parallax"
            modeConfig={{
              parallaxScrollingScale: 0.94,
              parallaxScrollingOffset: 22,
            }}
            loop={false}
          />
        </View>

        <Animated.View style={[ss.footer, mountStyle]}>
          <View style={ss.dots}>
            {SLIDES.map((sl, i) => (
              <Dot key={sl.key} active={i === activeIndex} />
            ))}
          </View>

          <Animated.View style={btnStyle}>
            <TouchableOpacity
              style={ss.btn}
              onPress={onGetStarted}
              onPressIn={() => {
                btnScale.value = withSpring(0.95, { damping: 10 });
              }}
              onPressOut={() => {
                btnScale.value = withSpring(1, { damping: 10 });
              }}
              activeOpacity={1}
              accessibilityRole="button"
            >
              <Text style={ss.btnText}>
                {activeIndex === SLIDES.length - 1 ? "Get started" : "Next  →"}
              </Text>
            </TouchableOpacity>
          </Animated.View>

          <Text style={ss.hint}>Swipe to explore</Text>
        </Animated.View>
      </View>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const ss = StyleSheet.create({
  screen: { flex: 1, backgroundColor: P.bg },

  // Blue band — compact, just logo + breathing room
  topBand: {
    height: TOP_H,
    backgroundColor: P.blueDeep,
    overflow: "hidden",
  },
  logoRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: 10,
    gap: 12,
  },
  logoText: { gap: 2 },
  wordmark: {
    fontSize: 20,
    fontWeight: "800",
    color: P.bg,
    letterSpacing: -0.4,
  },
  tagline: { fontSize: 12, color: "rgba(255,255,255,0.55)" },

  // White bottom
  bottom: { flex: 1, backgroundColor: P.bg },

  carouselWrap: { flex: 1, justifyContent: "center" },

  slide: {
    paddingHorizontal: 32,
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
  },
  slideTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: P.slate,
    textAlign: "center",
    lineHeight: 36,
    letterSpacing: -0.5,
    marginBottom: 12,
  },
  slideSub: {
    fontSize: 15,
    color: P.slateLight,
    textAlign: "center",
    lineHeight: 23,
  },

  footer: { paddingHorizontal: 24, paddingBottom: 20, gap: 16 },
  dots: { flexDirection: "row", justifyContent: "center", gap: 6 },
  dot: { height: 8, borderRadius: 4, minWidth: 8 },

  btn: {
    backgroundColor: P.blue,
    borderRadius: 16,
    paddingVertical: 17,
    alignItems: "center",
    shadowColor: P.blueDark,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 14,
    elevation: 6,
  },
  btnText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#fff",
    letterSpacing: 0.1,
  },

  hint: {
    textAlign: "center",
    fontSize: 11,
    color: P.muted,
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
});
