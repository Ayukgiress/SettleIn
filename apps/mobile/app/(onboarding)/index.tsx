import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useOnboarding } from '@/features/onboarding/useOnboarding';
import WelcomeScreen from '@/features/onboarding/WelcomeScreen';
import { RegionStep } from '@/features/onboarding/steps';
import { StatusStep } from '@/features/onboarding/steps';
import { ArrivalStep } from '@/features/onboarding/steps';
import { PermitStep } from '@/features/onboarding/steps';
import { LanguageStep } from '@/features/onboarding/steps';
import { t } from '@/i18n';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

const STEP_COMPONENTS: Record<string, React.ComponentType<any>> = {
  region: RegionStep,
  status: StatusStep,
  arrival: ArrivalStep,
  permit: PermitStep,
  language: LanguageStep,
};

export default function OnboardingScreen() {
  const {
    step,
    stepIndex,
    questionIndex,
    totalSteps,
    loading,
    error,
    back,
    next,
    canNext,
    region,
    setRegion,
    status,
    setStatus,
    arrivalDate,
    setArrivalDate,
    permitType,
    setPermitType,
    language,
    setLanguage,
  } = useOnboarding();

  const router = useRouter();

  if (step === 'welcome') {
    return <WelcomeScreen onGetStarted={() => router.push('/consent')} />;
  }

  const StepComponent = STEP_COMPONENTS[step];

  const stepProps: Record<string, any> = {
    region: { selected: region, onSelect: setRegion },
    status: { selected: status, onSelect: setStatus },
    arrival: {
      value: arrivalDate,
      onValue: setArrivalDate,
      label: status === 'abroad' ? t('onboarding.steps.arrival.planned') : t('onboarding.steps.arrival.date'),
      helper: t('onboarding.steps.arrival.helper'),
    },
    permit: { selected: permitType, onSelect: setPermitType },
    language: { selected: language, onSelect: setLanguage },
  };

  return (
    <SafeAreaView style={s.screen}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <View style={s.progressWrap}>
          <Text style={s.stepText}>{t('onboarding.stepOf', { current: questionIndex, total: totalSteps })}</Text>
          <Text style={s.stepTitle}>{t(`onboarding.steps.${step}.title`)}</Text>
        </View>

        {error ? (
          <View style={s.errorWrap}>
            <Text style={s.errorText} accessibilityRole="alert">
              {error}
            </Text>
          </View>
        ) : null}

        <StepComponent {...stepProps[step]} />

        <View style={s.actions}>
          {stepIndex > 0 ? (
            <TouchableOpacity
              style={[s.secondaryBtn, loading && { opacity: 0.6 }]}
              onPress={back}
              disabled={loading}
              accessibilityLabel={t('common.back')}
              accessibilityRole="button"
            >
              <Text style={s.secondaryBtnText}>{t('common.back')}</Text>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity
            style={[s.primaryBtn, (!canNext || loading) ? s.btnDisabled : undefined]}
            onPress={next}
            disabled={!canNext || loading}
            accessibilityLabel={questionIndex === totalSteps ? t('onboarding.finish') : t('common.next')}
            accessibilityRole="button"
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={s.primaryBtnText}>
                {questionIndex === totalSteps ? t('onboarding.finish') : t('common.next')}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg, paddingBottom: spacing.lg },
  progressWrap: { marginBottom: spacing.lg },
  stepText: { ...typography.caption, color: colors.textMuted, marginBottom: spacing.sm },
  stepTitle: { ...typography.h2, color: colors.text, marginBottom: spacing.lg },
  errorWrap: { marginBottom: spacing.lg },
  errorText: { ...typography.bodySmall, color: colors.danger },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
  secondaryBtn: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.md,
    alignItems: 'center',
    minHeight: 52,
    justifyContent: 'center',
  },
  secondaryBtnText: { ...typography.label, color: colors.text, fontSize: 16 },
  primaryBtn: {
    flex: 1,
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: spacing.md,
    alignItems: 'center',
    minHeight: 52,
    justifyContent: 'center',
  },
  btnDisabled: { opacity: 0.6 },
  primaryBtnText: { ...typography.label, color: '#fff', fontSize: 16 },
});
