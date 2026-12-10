import { useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { NativeModules, Platform } from "react-native";
import { updateProfile } from "../../api/profile";
import { trackEvent } from "../../lib/analytics";
import { useAuthStore } from "../../store/auth.store";
import { usePackStore } from "../../store/pack.store";
import type {
    ArrivalStatus,
    PermitType,
    UserProfile,
} from "../../store/profile.store";
import { useProfileStore } from "../../store/profile.store";
import { useSettingsStore } from "../../store/settings.store";
import { useTimelineStore } from "../../store/timeline.store";

function detectPhoneLanguage(): "en" | "fr" {
  const locale: string =
    (Platform.OS === "ios"
      ? NativeModules.SettingsManager?.settings?.AppleLocale ||
        NativeModules.SettingsManager?.settings?.AppleLanguages?.[0]
      : NativeModules.I18nManager?.localeIdentifier) ?? "en";
  return locale.startsWith("fr") ? "fr" : "en";
}

type OnboardingStep =
  | "welcome"
  | "country"
  | "region"
  | "bc_region"
  | "status"
  | "arrival"
  | "permit"
  | "child"
  | "job_start"
  | "plan";

const QUESTION_STEPS: OnboardingStep[] = [
  "country",
  "region",
  "bc_region",
  "status",
  "arrival",
  "permit",
  "child",
  "job_start",
  "plan",
];
const STEPS: OnboardingStep[] = ["welcome", ...QUESTION_STEPS];

const COUNTRIES = [{ id: "CA", label: "Canada" }] as const;

type CountryId = (typeof COUNTRIES)[number]["id"];

const REGIONS_BY_COUNTRY: Record<CountryId, { id: string; label: string }[]> = {
  // ON and AB hidden until their packs are trusted
  CA: [{ id: "BC", label: "British Columbia" }],
};

const REGIONS = REGIONS_BY_COUNTRY.CA;

const BC_SUB_REGIONS: { id: string; label: string }[] = [
  { id: "lower-mainland", label: "Vancouver & Lower Mainland" },
  { id: "vancouver-island", label: "Vancouver Island" },
  { id: "interior", label: "Interior BC" },
  { id: "northern", label: "Northern BC" },
];

const STATUSES: { id: ArrivalStatus; label: string }[] = [
  { id: "abroad", label: "I'm still abroad" },
  { id: "just_arrived", label: "Just arrived" },
  { id: "settled", label: "Settled" },
];

const PERMITS: { id: PermitType; label: string }[] = [
  { id: "work_permit", label: "Work permit" },
  { id: "study_permit", label: "Study permit" },
  { id: "open_work_permit", label: "Open work permit" },
  { id: "pr", label: "Permanent resident" },
  { id: "visitor", label: "Visitor" },
  { id: "other", label: "Other" },
];

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function useOnboarding() {
  const consentGiven = useSettingsStore((s) => s.consentGiven);
  const [stepIndex, setStepIndex] = useState(() => (consentGiven ? 1 : 0));
  const [country, setCountry] = useState<CountryId>("CA");
  const [region, setRegion] = useState("");
  const [bcSubRegion, setBcSubRegion] = useState("");
  const [status, setStatus] = useState<ArrivalStatus>("abroad");
  const [arrivalDate, setArrivalDate] = useState("");
  const [permitType, setPermitType] = useState<PermitType>("work_permit");
  const [hasChild, setHasChild] = useState(false);
  const [jobStartDate, setJobStartDate] = useState("");
  const [language] = useState<"en" | "fr">(detectPhoneLanguage);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const step = STEPS[stepIndex];

  const questionIndex =
    step === "welcome" ? 0 : QUESTION_STEPS.indexOf(step) + 1;

  const currentRegions = REGIONS_BY_COUNTRY[country] ?? REGIONS;

  const canNext = (() => {
    switch (step) {
      case "welcome":
        return true;
      case "country":
        return COUNTRIES.some((c) => c.id === country);
      case "region":
        return currentRegions.some((r) => r.id === region);
      case "bc_region":
        return (
          region !== "BC" || BC_SUB_REGIONS.some((r) => r.id === bcSubRegion)
        );
      case "status":
        return STATUSES.some((s) => s.id === status);
      case "arrival":
        return (
          DATE_REGEX.test(arrivalDate) &&
          !isNaN(new Date(arrivalDate).getTime())
        );
      case "permit":
        return PERMITS.some((p) => p.id === permitType);
      case "child":
        return true; // yes/no — always valid
      case "job_start":
        return true; // optional — skip is valid
      case "plan":
        return true; // preview — always valid
    }
  })();

  const back = () => {
    if (stepIndex > 0) setStepIndex(stepIndex - 1);
  };

  const next = () => {
    if (!canNext) return;
    // Auto-select region when country has only one option
    if (step === "country") {
      const regions = REGIONS_BY_COUNTRY[country];
      if (regions.length === 1) setRegion(regions[0].id);
    }
    if (stepIndex < STEPS.length - 1) setStepIndex(stepIndex + 1);
    else void finish();
  };

  const finish = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const user = useAuthStore.getState().user;
      if (!user) throw new Error("Not signed in");

      await updateProfile({
        name: user.name?.trim() || undefined,
        language,
        destinationRegion:
          region === "BC" && bcSubRegion ? `BC-${bcSubRegion}` : region,
        status,
        arrivalDate,
        permitType,
        jobStartDate: jobStartDate || undefined,
      });

      const profile: UserProfile = {
        id: user.id,
        email: user.email,
        name: user.name ?? "",
        country,
        region: region === "BC" && bcSubRegion ? `BC-${bcSubRegion}` : region,
        arrivalDate: arrivalDate || null,
        status,
        permitType,
        language,
        jobStartDate: jobStartDate || undefined,
      };

      useProfileStore.getState().setProfile(profile);
      useSettingsStore.getState().setLanguage(language);
      await usePackStore.getState().fetchPack(country, region);
      await useTimelineStore.getState().fetchTimeline();

      trackEvent("onboarding_completed");
      router.replace("/(tabs)");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to complete onboarding. Try again.",
      );
      setLoading(false);
    }
  }, [
    country,
    region,
    bcSubRegion,
    status,
    arrivalDate,
    permitType,
    jobStartDate,
    language,
    router,
  ]);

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
    country,
    setCountry,
    currentRegions,
    region,
    setRegion,
    bcSubRegion,
    setBcSubRegion,
    BC_SUB_REGIONS,
    status,
    setStatus,
    arrivalDate,
    setArrivalDate,
    permitType,
    setPermitType,
    hasChild,
    setHasChild,
    jobStartDate,
    setJobStartDate,
    COUNTRIES,
    REGIONS,
    STATUSES,
    PERMITS,
  };
}
