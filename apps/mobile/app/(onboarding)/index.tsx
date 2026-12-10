import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue, useAnimatedStyle, withSpring, withTiming,
  interpolate, Extrapolation,
} from 'react-native-reanimated';
import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { useOnboarding } from '@/features/onboarding/useOnboarding';
import WelcomeScreen from '@/features/onboarding/WelcomeScreen';
import SettlementPlan from '@/features/onboarding/SettlementPlan';
import { CountryStep, RegionStep, BcRegionStep, StatusStep, ArrivalStep, PermitStep, ChildStep, JobStartStep } from '@/features/onboarding/steps';
import { t } from '@/i18n';

const NAVY  = '#1E3A8A';
const BLUE  = '#2563EB';
const WHITE = '#FFFFFF';

const STEP_ICONS: Record<string, string> = {
  country:    '🌍',
  region:     '📍',
  bc_region:  '🗺️',
  status:     '🛬',
  arrival:    '📅',
  permit:     '📄',
  child:      '👶',
  job_start:  '💼',
  plan:       '📋',
};

// ─── Animated progress bar ────────────────────────────────────────────────────
function ProgressBar({ current, total }: { current: number; total: number }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withSpring(current / total, { damping: 18, stiffness: 120 });
  }, [current, total]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${interpolate(progress.value, [0, 1], [0, 100], Extrapolation.CLAMP)}%`,
  }));

  return (
    <View style={pb.track}>
      <Animated.View style={[pb.fill, fillStyle]} />
    </View>
  );
}

const pb = StyleSheet.create({
  track: { height: 4, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 2, overflow: 'hidden' },
  fill:  { height: '100%', backgroundColor: WHITE, borderRadius: 2 },
});

// ─── Screen ───────────────────────────────────────────────────────────────────
export default function OnboardingScreen() {
  const {
    step, stepIndex, questionIndex, totalSteps,
    loading, error, back, next, canNext,
    country, setCountry, currentRegions,
    region, setRegion,
    bcSubRegion, setBcSubRegion, BC_SUB_REGIONS,
    status, setStatus,
    arrivalDate, setArrivalDate,
    permitType, setPermitType,
    hasChild, setHasChild,
    jobStartDate, setJobStartDate,
  } = useOnboarding();

  const router = useRouter();
  const fadeIn = useSharedValue(0);

  useEffect(() => {
    fadeIn.value = 0;
    fadeIn.value = withTiming(1, { duration: 280 });
  }, [step]);

  const contentStyle = useAnimatedStyle(() => ({
    opacity: fadeIn.value,
    transform: [{ translateY: interpolate(fadeIn.value, [0, 1], [12, 0], Extrapolation.CLAMP) }],
  }));

  if (step === 'welcome') {
    return <WelcomeScreen onGetStarted={() => router.push('/consent')} />;
  }

  const stepProps: Record<string, any> = {
    country:   { selected: country,      onSelect: setCountry },
    region:    { selected: region,       onSelect: setRegion, options: currentRegions },
    bc_region: { selected: bcSubRegion,  onSelect: setBcSubRegion },
    status:    { selected: status,       onSelect: setStatus },
    arrival: {
      value: arrivalDate, onValue: setArrivalDate,
      label:  status === 'abroad' ? t('onboarding.steps.arrival.planned') : t('onboarding.steps.arrival.date'),
      helper: t('onboarding.steps.arrival.helper'),
    },
    permit:    { selected: permitType,   onSelect: setPermitType },
    child:     { value: hasChild,        onChange: setHasChild },
    job_start: { value: jobStartDate,    onValue: setJobStartDate },
  };

  const isLast = questionIndex === totalSteps;

  return (
    <View style={s.screen}>
      {/* ── Navy header band ── */}
      <SafeAreaView edges={['top']} style={s.header}>
        <View style={s.headerInner}>
          <View style={s.stepBadge}>
            <Text style={s.stepIcon}>{STEP_ICONS[step]}</Text>
          </View>
          <View style={s.headerText}>
            <Text style={s.stepCounter}>{t('onboarding.stepOf', { current: questionIndex, total: totalSteps })}</Text>
            <Text style={s.stepTitle}>{t(`onboarding.steps.${step}.title`)}</Text>
          </View>
        </View>
        <View style={s.progressWrap}>
          <ProgressBar current={questionIndex} total={totalSteps} />
        </View>
      </SafeAreaView>

      {/* ── Content ── */}
      <Animated.View style={[s.content, contentStyle]}>
        {error ? (
          <View style={s.errorBanner}>
            <Text style={s.errorText}>{error}</Text>
          </View>
        ) : null}

        {step === 'country'   && <CountryStep   {...stepProps.country}   />}
        {step === 'region'    && <RegionStep    {...stepProps.region}    />}
        {step === 'bc_region' && <BcRegionStep  {...stepProps.bc_region} />}
        {step === 'status'    && <StatusStep    {...stepProps.status}    />}
        {step === 'arrival'   && <ArrivalStep   {...stepProps.arrival}   />}
        {step === 'permit'    && <PermitStep    {...stepProps.permit}    />}
        {step === 'child'     && <ChildStep     {...stepProps.child}     />}
        {step === 'job_start' && <JobStartStep  {...stepProps.job_start} />}
        {step === 'plan'      && <SettlementPlan onContinue={next} />}
      </Animated.View>

      {/* ── Footer actions ── */}
      <SafeAreaView edges={['bottom']} style={s.footer}>
        <View style={s.actions}>
          {stepIndex > 1 ? (
            <TouchableOpacity
              style={s.backBtn}
              onPress={back}
              disabled={loading}
              accessibilityRole="button"
              accessibilityLabel={t('common.back')}
            >
              <Text style={s.backBtnText}>← {t('common.back')}</Text>
            </TouchableOpacity>
          ) : null}

          <TouchableOpacity
            style={[s.nextBtn, (!canNext || loading) && s.nextBtnDisabled]}
            onPress={next}
            disabled={!canNext || loading}
            accessibilityRole="button"
            accessibilityLabel={isLast ? t('onboarding.finish') : t('onboarding.next')}
          >
            {loading ? (
              <ActivityIndicator color={WHITE} />
            ) : (
              <Text style={s.nextBtnText}>
                {isLast ? t('onboarding.finish') : `${t('onboarding.next')} →`}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F8FAFC' },

  // Navy header
  header: { backgroundColor: NAVY },
  headerInner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
    gap: 14,
  },
  stepBadge: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center', justifyContent: 'center',
  },
  stepIcon:    { fontSize: 20 },
  headerText:  { flex: 1, gap: 2 },
  stepCounter: { fontSize: 11, color: 'rgba(255,255,255,0.6)', fontWeight: '600', letterSpacing: 1, textTransform: 'uppercase' },
  stepTitle:   { fontSize: 18, fontWeight: '700', color: WHITE, letterSpacing: -0.3 },
  progressWrap: { paddingHorizontal: 20, paddingBottom: 16 },

  // Content
  content: { flex: 1 },

  errorBanner: {
    margin: 16, padding: 14,
    backgroundColor: '#FEF2F2', borderRadius: 12,
    borderWidth: 1, borderColor: '#FECACA',
  },
  errorText: { fontSize: 14, color: '#DC2626', lineHeight: 20 },

  // Footer
  footer:  { backgroundColor: WHITE, borderTopWidth: 1, borderTopColor: '#E2E8F0' },
  actions: { flexDirection: 'row', gap: 10, padding: 16 },

  backBtn: {
    flex: 1,
    borderRadius: 14, borderWidth: 1.5, borderColor: '#CBD5E1',
    paddingVertical: 15, alignItems: 'center', justifyContent: 'center',
    minHeight: 52,
  },
  backBtnText: { fontSize: 15, fontWeight: '600', color: '#475569' },

  nextBtn: {
    flex: 2,
    backgroundColor: BLUE, borderRadius: 14,
    paddingVertical: 15, alignItems: 'center', justifyContent: 'center',
    minHeight: 52,
    shadowColor: '#1D4ED8',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  nextBtnDisabled: { opacity: 0.5, shadowOpacity: 0 },
  nextBtnText: { fontSize: 15, fontWeight: '700', color: WHITE, letterSpacing: 0.1 },
});
