import { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import type { Href } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useSettingsStore } from '../src/store/settings.store';
import { useAuthStore } from '../src/store/auth.store';
import { useProfileStore } from '../src/store/profile.store';
import { DEMO_MODE, demoProfile } from '../src/lib/demo';
import { colors } from '../src/theme/colors';
import { startWidgetBridge } from '../src/lib/widget';
import { setupNotificationHandler } from '../src/lib/notifications';
import { useReminders } from '../src/hooks/useReminders';

/**
 * Single navigation guard — runs once per render after stores hydrate.
 * Priority: consent → auth → onboarding → tabs
 * In DEMO_MODE consent is auto-accepted and a demo session/profile is seeded
 * so the app goes straight to /(tabs) without a backend.
 */
function useProtectedRoute() {
  const router = useRouter();
  const segments = useSegments();

  const consentGiven = useSettingsStore((s) => s.consentGiven);
  const settingsHydrated = useSettingsStore((s) => s._hasHydrated);
  const token = useAuthStore((s) => s.token);
  const authHydrated = useAuthStore((s) => s._hasHydrated);
  const profile = useProfileStore((s) => s.profile);

  const isHydrated = settingsHydrated && authHydrated;

  useEffect(() => {
    if (!isHydrated) return;

    const inConsent = segments[0] === 'consent';
    const inAuth = segments[0] === '(auth)';
    const inOnboarding = segments[0] === '(onboarding)';
    const inTabs = segments[0] === '(tabs)';
    const inItem = segments[0] === 'item';

    if (DEMO_MODE) {
      if (!inTabs) router.replace('/(tabs)');
      return;
    }

    if (!consentGiven) {
      if (!inOnboarding && !inConsent) router.replace('/(onboarding)');
      return;
    }
    if (!token) {
      if (!inAuth) router.replace('/(auth)/login');
      return;
    }
    if (!profile) {
      if (!inOnboarding) router.replace('/(onboarding)');
      return;
    }
    if (!inTabs && !inItem) {
      router.replace('/(tabs)');
    }
  }, [isHydrated, consentGiven, token, profile, segments, router]);

  return isHydrated;
}

export default function RootLayout() {
  const router = useRouter();
  useReminders();
  const isHydrated = useProtectedRoute();
  const setConsent = useSettingsStore((s) => s.setConsent);
  const setAuth = useAuthStore((s) => s.setAuth);
  const setProfile = useProfileStore((s) => s.setProfile);

  useEffect(() => startWidgetBridge(), []);
  useEffect(() => setupNotificationHandler({ push: (href) => router.push(href as Href) }), [router]);

  useEffect(() => {
    if (!DEMO_MODE) return;
    void (async () => {
      await setConsent(true);
      await setAuth('demo-token', 'demo-refresh', demoProfile);
      setProfile(demoProfile);
    })();
  }, [setAuth, setConsent, setProfile]);

  if (!isHydrated) {
    return (
      <SafeAreaProvider>
        <View style={s.splash}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="consent" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(onboarding)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="item/[key]" />
      </Stack>
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({
  splash: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
});
