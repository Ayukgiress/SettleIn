import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { t } from '@/i18n';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

export default function WelcomeScreen({ onGetStarted }: { onGetStarted: () => void }) {
  return (
    <SafeAreaView style={s.screen}>
      <ScrollView showsVerticalScrollIndicator={false} style={s.scroll} contentContainerStyle={s.content}>
        <View style={s.header}>
          <View style={s.iconCard}>
            <Text style={s.icon}>🍁</Text>
          </View>
          <Text style={s.title}>{t('onboarding.welcome.title')}</Text>
          <Text style={s.subtitle}>{t('onboarding.welcome.subtitle')}</Text>
        </View>

        <View style={s.points}>
          {WELCOME_POINTS.map((p) => (
            <View key={p.key} style={s.point}>
              <View style={s.pointIcon}>
                <Text style={s.pointIconText}>{p.icon}</Text>
              </View>
              <View style={s.pointBody}>
                <Text style={s.pointHeading}>{t(p.heading)}</Text>
                {p.body && <Text style={s.pointBodyText}>{t(p.body)}</Text>}
              </View>
            </View>
          ))}
        </View>

        <View style={s.disclaimer}>
          <Text style={s.disclaimerText}>{t('consent.legalNote')}</Text>
        </View>

        <TouchableOpacity
          style={s.getStartedBtn}
          onPress={onGetStarted}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={t('onboarding.welcome.getStarted')}
        >
          <Text style={s.getStartedText}>{t('onboarding.welcome.getStarted')}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const WELCOME_POINTS = [
  { key: 'a', icon: '✅', heading: 'onboarding.welcome.points.checklist', body: 'onboarding.welcome.points.checklistBody' },
  { key: 'b', icon: '📋', heading: 'onboarding.welcome.points.timeline', body: 'onboarding.welcome.points.timelineBody' },
  { key: 'c', icon: '🇨🇦', heading: 'onboarding.welcome.points.verified', body: 'onboarding.welcome.points.verifiedBody' },
  { key: 'd', icon: '🔒', heading: 'onboarding.welcome.points.private', body: 'onboarding.welcome.points.privateBody' },
];

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  scroll: { flexGrow: 1 },
  content: { paddingHorizontal: spacing.md, paddingTop: spacing.lg, paddingBottom: spacing.lg },
  header: { alignItems: 'center', marginBottom: spacing.xl },
  iconCard: {
    width: 88,
    height: 88,
    borderRadius: 44,
    marginBottom: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  icon: { fontSize: 36 },
  title: { ...typography.h1, color: colors.text, textAlign: 'center', marginBottom: spacing.sm },
  subtitle: { ...typography.body, color: colors.textSecondary, textAlign: 'center', lineHeight: 24, marginBottom: spacing.xl },
  points: { gap: spacing.md },
  point: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  pointIcon: { fontSize: 20, marginRight: spacing.sm, marginTop: 2 },
  pointIconText: { fontSize: 20, lineHeight: 1 },
  pointBody: { flex: 1 },
  pointHeading: { ...typography.label, color: colors.primary, marginBottom: 2 },
  pointBodyText: { ...typography.body, color: colors.textSecondary, lineHeight: 20 },
  disclaimer: { marginTop: spacing.lg, paddingHorizontal: spacing.sm },
  disclaimerText: { ...typography.caption, color: colors.textMuted, textAlign: 'center', lineHeight: 18 },
  getStartedBtn: {
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.lg,
    minHeight: 56,
  },
  getStartedText: { ...typography.label, color: '#fff', fontSize: 17, fontWeight: '700' },
});
