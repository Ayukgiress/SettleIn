import { useState, useCallback } from 'react';
import { useRouter } from 'expo-router';
import { useProfileStore } from '../../store/profile.store';
import { usePackStore } from '../../store/pack.store';
import { useTimelineStore } from '../../store/timeline.store';
import { useSettingsStore } from '../../store/settings.store';
import { useAuthStore } from '../../store/auth.store';
import { updateProfile } from '../../api/profile';
import { getActivePack } from '../../api/packs';
import { generateTimeline } from '@settlein/timeline-engine';
import type { Profile as SharedProfile, TimelineItem as SharedTimelineItem } from '@settlein/shared-types';
import { trackEvent } from '../../lib/analytics';
import { addDays, formatDateISO } from '../../lib/dates';
import type { ArrivalStatus, PermitType, UserProfile } from '../../store/profile.store';
import type { TimelineEntry } from '../../store/timeline.store';

type OnboardingStep = 'welcome' | 'region' | 'status' | 'arrival' | 'permit' | 'language';

const QUESTION_STEPS: OnboardingStep[] = ['region', 'status', 'arrival', 'permit', 'language'];
const STEPS: OnboardingStep[] = ['welcome', ...QUESTION_STEPS];

const REGIONS = [
  { id: 'lower-mainland' as const, label: 'Vancouver & Lower Mainland' },
  { id: 'vancouver-island' as const, label: 'Vancouver Island' },
  { id: 'interior' as const, label: 'Interior BC' },
  { id: 'northern' as const, label: 'Northern BC' },
];

const STATUSES: { id: ArrivalStatus; label: string }[] = [
  { id: 'abroad', label: "I'm still abroad" },
  { id: 'just_arrived', label: 'Just arrived' },
  { id: 'settled', label: 'Settled' },
];

const PERMITS: { id: PermitType; label: string }[] = [
  { id: 'work_permit', label: 'Work permit' },
  { id: 'study_permit', label: 'Study permit' },
  { id: 'open_work_permit', label: 'Open work permit' },
  { id: 'pr', label: 'Permanent resident' },
  { id: 'visitor', label: 'Visitor' },
  { id: 'other', label: 'Other' },
];

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function useOnboarding() {
  const [stepIndex, setStepIndex] = useState(0);
  const [region, setRegion] = useState('');
  const [status, setStatus] = useState<ArrivalStatus>('abroad');
  const [arrivalDate, setArrivalDate] = useState('');
  const [permitType, setPermitType] = useState<PermitType>('work_permit');
  const [language, setLanguage] = useState<'en' | 'fr'>('en');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const step = STEPS[stepIndex];

  const questionIndex = step === 'welcome' ? 0 : QUESTION_STEPS.indexOf(step) + 1;

  const canNext = (() => {
    switch (step) {
      case 'welcome':
        return true;
      case 'region':
        return REGIONS.some((r) => r.id === region);
      case 'status':
        return STATUSES.some((s) => s.id === status);
      case 'arrival':
        return DATE_REGEX.test(arrivalDate) && !isNaN(new Date(arrivalDate).getTime());
      case 'permit':
        return PERMITS.some((p) => p.id === permitType);
      case 'language':
        return language === 'en' || language === 'fr';
    }
  })();

  const back = () => {
    if (stepIndex > 0) setStepIndex(stepIndex - 1);
  };

  const next = () => {
    if (!canNext) return;
    if (stepIndex < STEPS.length - 1) setStepIndex(stepIndex + 1);
    else void finish();
  };

  const finish = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const user = useAuthStore.getState().user;
      if (!user) throw new Error('Not signed in');

      const profile: UserProfile = {
        id: user.id,
        email: user.email,
        name: user.name,
        country: 'CA',
        region,
        arrivalDate: arrivalDate || null,
        status,
        permitType,
        language,
      };

      await updateProfile({
        id: user.id,
        email: user.email,
        name: user.name,
        country: 'CA',
        region,
        arrivalDate,
        status,
        permitType,
        language,
      });

      useProfileStore.getState().setProfile(profile);
      useSettingsStore.getState().setLanguage(language);

      const pack = await getActivePack('CA', region);
      usePackStore.getState().setPack(pack);

      const sharedItems: SharedTimelineItem[] = pack.items.map((item) => ({
        key: item.key,
        title: item.title.en,
        description: item.steps?.[0]?.en ?? '',
        category: item.module,
        dayOffset: item.due_offset_days,
      }));

      const sharedProfile: SharedProfile = {
        country: 'CA',
        region,
        arrivalDate: profile.arrivalDate ?? new Date().toISOString().slice(0, 10),
      };

      const generated = generateTimeline(sharedItems, sharedProfile);
      const base = new Date(sharedProfile.arrivalDate);

      const entries: TimelineEntry[] = generated.map((item) => ({
        key: item.key,
        title: item.title,
        titleFr: undefined,
        description: item.description,
        category: item.category,
        priority: 'medium',
        status: 'pending',
        dueDate: formatDateISO(addDays(base, item.dayOffset)),
        dayOffset: item.dayOffset,
      }));

      useTimelineStore.getState().setItems(entries);
      useTimelineStore.getState().setLastSyncedAt(new Date().toISOString());

      trackEvent('onboarding_completed');
      router.replace('/(tabs)');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete onboarding. Try again.');
      setLoading(false);
    }
  }, [region, status, arrivalDate, permitType, language, stepIndex, router]);

  return {
    step,
    stepIndex,
    questionIndex,
    totalSteps: QUESTION_STEPS.length,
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
    REGIONS,
    STATUSES,
    PERMITS,
  };
}
