import { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSettingsStore } from '@/store/settings.store';
import { t } from '@/i18n';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

const PRIVACY_URL = 'https://settlein.app/privacy';

const POINTS = [
  { heading: 'consent.point1Heading', body: 'consent.point1Body' },
  { heading: 'consent.point2Heading', body: 'consent.point2Body' },
  { heading: 'consent.point3Heading', body: 'consent.point3Body' },
  { heading: 'consent.point4Heading', body: 'consent.point4Body' },
];

export default function ConsentScreen() {
  const setConsent = useSettingsStore((s) => s.setConsent);
  const [declined, setDeclined] = useState(false);

  if (declined) {
    return (
      <SafeAreaView style={s.screen}>
        <View style={s.center}>
          <Text style={s.declineTitle}>{t('consent.declinedTitle')}</Text>
          <Text style={s.declineBody}>{t('consent.declinedBody')}</Text>
          <TouchableOpacity style={s.secondaryBtn} onPress={() => setDeclined(false)} accessibilityRole="button" accessibilityLabel={t('consent.reviewAgain')}>
            <Text style={s.secondaryBtnText}>{t('consent.reviewAgain')}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={s.screen}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <View style={s.logoRow}>
          <View style={s.logoCircle}>
            <Text style={s.logoIcon}>⚙</Text>
          </View>
        </View>

        <Text style={s.title}>{t('consent.title')}</Text>
        <Text style={s.subtitle}>{t('consent.subtitle')}</Text>

        {POINTS.map((p) => (
          <View key={p.heading} style={s.point}>
            <Text style={s.pointHeading}>{t(p.heading)}</Text>
            <Text style={s.pointBody}>{t(p.body)}</Text>
          </View>
        ))}

        <TouchableOpacity onPress={() => Linking.openURL(PRIVACY_URL)} style={s.linkRow} accessibilityRole="link" accessibilityLabel={t('consent.privacyLink')}>
          <Text style={s.link}>{t('consent.privacyLink')}</Text>
        </TouchableOpacity>

        <Text style={s.legalNote}>{t('consent.legalNote')}</Text>
      </ScrollView>

      <View style={s.actions}>
        <TouchableOpacity
          style={s.primaryBtn}
          onPress={() => setConsent(true)}
          accessibilityLabel={t('consent.accept')}
          accessibilityRole="button"
        >
          <Text style={s.primaryBtnText}>{t('consent.accept')}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={s.declineLink}
          onPress={() => setDeclined(true)}
          accessibilityLabel={t('consent.decline')}
          accessibilityRole="button"
        >
          <Text style={s.declineLinkText}>{t('consent.decline')}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg, paddingBottom: spacing.sm },
  center: { flex: 1, padding: spacing.lg, alignItems: 'center', justifyContent: 'center' },

  logoRow: { alignItems: 'center', marginBottom: spacing.lg },
  logoCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoIcon: { fontSize: 28, color: '#fff' },

  title: { ...typography.h2, color: colors.text, marginBottom: spacing.sm },
  subtitle: { ...typography.body, color: colors.textSecondary, lineHeight: 22, marginBottom: spacing.lg },

  point: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  pointHeading: { ...typography.label, color: colors.text, marginBottom: 4 },
  pointBody: { ...typography.body, color: colors.textSecondary, lineHeight: 20 },

  linkRow: { marginVertical: spacing.md },
  link: { ...typography.body, color: colors.primary, fontWeight: '600' },

  legalNote: {
    ...typography.bodySmall,
    color: colors.textMuted,
    lineHeight: 18,
    marginBottom: spacing.lg,
    fontStyle: 'italic',
  },

  actions: {
    padding: spacing.lg,
    paddingTop: spacing.sm,
    gap: spacing.sm,
  },
  primaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: 14,
    padding: spacing.md,
    alignItems: 'center',
    minHeight: 52,
    justifyContent: 'center',
  },
  primaryBtnText: { ...typography.label, color: '#fff', fontSize: 16 },

  secondaryBtn: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: spacing.md,
    minHeight: 52,
    justifyContent: 'center',
  },
  secondaryBtnText: { ...typography.label, color: colors.text, fontSize: 16 },

  declineLink: { alignItems: 'center', paddingVertical: spacing.sm, minHeight: 44, justifyContent: 'center' },
  declineLinkText: { ...typography.body, color: colors.textMuted },

  declineTitle: { ...typography.h3, color: colors.text, marginBottom: spacing.md, textAlign: 'center' },
  declineBody: { ...typography.body, color: colors.textSecondary, lineHeight: 22, textAlign: 'center', marginBottom: spacing.lg },
});
