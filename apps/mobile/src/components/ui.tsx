import { View, Text, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';

export const { width: SCREEN_W } = Dimensions.get('window');
export const H_PAD = spacing.md; // 16 — consistent horizontal padding everywhere

// ─── Screen header ────────────────────────────────────────────────────────────
export function ScreenHeader({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}) {
  return (
    <View style={sh.header}>
      <View style={sh.headerLeft}>
        <Text style={sh.title}>{title}</Text>
        {subtitle ? <Text style={sh.subtitle}>{subtitle}</Text> : null}
      </View>
      {right ? <View style={sh.headerRight}>{right}</View> : null}
    </View>
  );
}

const sh = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: H_PAD,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    backgroundColor: colors.navBg,
  },
  headerLeft: { flex: 1 },
  headerRight: { marginLeft: spacing.sm },
  title: { ...typography.h2, color: '#FFFFFF' },
  subtitle: { ...typography.bodySmall, color: 'rgba(255,255,255,0.6)', marginTop: 2 },
});

// ─── Segment tabs ─────────────────────────────────────────────────────────────
export function SegmentTabs<T extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: { id: T; label: string }[];
  active: T;
  onChange: (id: T) => void;
}) {
  return (
    <View style={st.track}>
      {tabs.map((tab) => (
        <TouchableOpacity
          key={tab.id}
          style={[st.tab, active === tab.id && st.tabActive]}
          onPress={() => onChange(tab.id)}
          activeOpacity={0.8}
        >
          <Text style={[st.label, active === tab.id && st.labelActive]}>{tab.label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const st = StyleSheet.create({
  track: {
    flexDirection: 'row',
    marginHorizontal: H_PAD,
    backgroundColor: colors.border,
    borderRadius: 10,
    padding: 3,
    marginBottom: spacing.md,
  },
  tab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
  },
  tabActive: { backgroundColor: colors.surface },
  label: { ...typography.label, color: colors.textSecondary, fontSize: 13 },
  labelActive: { color: colors.primary },
});

// ─── Card ─────────────────────────────────────────────────────────────────────
export function Card({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: object;
}) {
  return <View style={[card.base, style]}>{children}</View>;
}

const card = StyleSheet.create({
  base: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
});

// ─── Status badge ─────────────────────────────────────────────────────────────
type BadgeVariant = 'review' | 'in_progress' | 'completed' | 'pending';

const BADGE: Record<BadgeVariant, { bg: string; text: string; label: string }> = {
  review:     { bg: colors.warningLight,  text: colors.warning,       label: 'Review now'  },
  in_progress:{ bg: colors.primaryLight,  text: colors.primary,       label: 'In progress' },
  completed:  { bg: colors.successLight,  text: colors.success,       label: 'Completed'   },
  pending:    { bg: '#F1F5F9',            text: colors.textSecondary, label: 'Pending'     },
};

export function StatusBadge({ variant }: { variant: BadgeVariant }) {
  const cfg = BADGE[variant];
  return (
    <View style={[sb.badge, { backgroundColor: cfg.bg }]}>
      <Text style={[sb.text, { color: cfg.text }]}>{cfg.label}</Text>
    </View>
  );
}

export type { BadgeVariant };
export { BADGE };

const sb = StyleSheet.create({
  badge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  text: { fontSize: 11, fontWeight: '600' },
});

// ─── Task row card ────────────────────────────────────────────────────────────
export function TaskRow({
  title,
  meta,
  priority,
  status,
  onPress,
}: {
  title: string;
  meta: string;
  priority: 'high' | 'medium' | 'low';
  status: BadgeVariant;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={tr.card} onPress={onPress} activeOpacity={0.75}>
      <View style={tr.left}>
        <View style={[tr.dot, { backgroundColor: priority === 'high' ? colors.danger : colors.warning }]} />
        <View style={tr.text}>
          <Text style={tr.title} numberOfLines={2}>{title}</Text>
          <Text style={tr.meta}>{meta}</Text>
        </View>
      </View>
      <StatusBadge variant={status} />
    </TouchableOpacity>
  );
}

const tr = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: spacing.md,
    marginBottom: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: colors.border,
  },
  left: { flexDirection: 'row', alignItems: 'flex-start', flex: 1, marginRight: spacing.sm },
  dot: { width: 8, height: 8, borderRadius: 4, marginTop: 5, marginRight: 10, flexShrink: 0 },
  text: { flex: 1 },
  title: { ...typography.label, color: colors.text, marginBottom: 3, lineHeight: 18 },
  meta: { ...typography.caption, color: colors.textSecondary },
});

// ─── Section label ────────────────────────────────────────────────────────────
export function SectionLabel({ label, action, onAction }: { label: string; action?: string; onAction?: () => void }) {
  return (
    <View style={sl.row}>
      <Text style={sl.label}>{label}</Text>
      {action ? (
        <TouchableOpacity onPress={onAction}>
          <Text style={sl.action}>{action}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const sl = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  label: { ...typography.label, color: colors.textSecondary, textTransform: 'uppercase', fontSize: 11, letterSpacing: 0.5 },
  action: { ...typography.caption, color: colors.primary },
});

// ─── Verified banner ──────────────────────────────────────────────────────────
export function VerifiedBanner({ text }: { text: string }) {
  return (
    <View style={vb.wrap}>
      <Text style={vb.text}>✓ {text}</Text>
    </View>
  );
}

const vb = StyleSheet.create({
  wrap: {
    marginHorizontal: H_PAD,
    marginBottom: spacing.sm,
    backgroundColor: colors.successLight,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
  },
  text: { ...typography.caption, color: colors.success, fontWeight: '600' },
});

// ─── Divider ──────────────────────────────────────────────────────────────────
export function Divider({ indent = 0 }: { indent?: number }) {
  return <View style={{ height: 1, backgroundColor: colors.border, marginLeft: indent }} />;
}
