import { login } from "@/api/auth";
import { ApiError } from "@/api/client";
import { getProfile } from "@/api/profile";
import { t } from "@/i18n";
import { useAuthStore } from "@/store/auth.store";
import { useProfileStore } from "@/store/profile.store";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";
import { typography } from "@/theme/typography";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);

  async function handleLogin() {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError(t("auth.errorFillAll"));
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError(t("auth.errorValidEmail"));
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await login(trimmedEmail, password);
      await setAuth(res.accessToken, res.refreshToken, res.user);
      try {
        const remote = await getProfile();
        const status =
          remote.status === "worker"
            ? "just_arrived"
            : remote.status === "resident"
              ? "settled"
              : remote.status === "abroad"
                ? "abroad"
                : "settled";
        const permitType =
          remote.permitType === "pr_card"
            ? "pr"
            : remote.permitType === "open_work_permit"
              ? "open_work_permit"
              : remote.permitType === "work_permit"
                ? "work_permit"
                : remote.permitType === "study_permit"
                  ? "study_permit"
                  : remote.permitType === "visitor"
                    ? "visitor"
                    : "other";
        useProfileStore.getState().setProfile({
          id: remote.id,
          email: remote.email,
          name: remote.name?.trim() || res.user.name?.trim() || "",
          country: "CA",
          region: remote.destinationRegion?.replace(/^BC-/, "") || "BC",
          arrivalDate: remote.arrivalDate || null,
          status,
          permitType,
          language:
            (remote.language || res.user.language) === "fr" ? "fr" : "en",
          jobStartDate: remote.jobStartDate ?? undefined,
          originCountry: remote.originCountry,
          educationLevel: remote.educationLevel,
        });
      } catch {
        // Preserve auth; onboarding will recover missing profile data.
      }
      // Guard in _layout.tsx will redirect to onboarding or tabs.
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setError(t("auth.errorInvalidCredentials"));
      } else {
        setError(t("auth.errorSignIn"));
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={s.screen}>
      <KeyboardAvoidingView
        style={s.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={s.container}
          keyboardShouldPersistTaps="handled"
        >
          <View style={s.logoCircle}>
            <Text style={s.logoIcon}>⚙</Text>
          </View>
          <Text style={s.title}>{t("auth.title")}</Text>
          <Text style={s.subtitle}>{t("auth.subtitle")}</Text>

          <Text style={s.label}>{t("auth.emailLabel")}</Text>
          <TextInput
            style={s.input}
            placeholder={t("auth.emailPlaceholder")}
            placeholderTextColor={colors.textMuted}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            accessibilityLabel={t("auth.emailLabel")}
          />

          <Text style={s.label}>{t("auth.passwordLabel")}</Text>
          <TextInput
            style={s.input}
            placeholder={t("auth.passwordPlaceholder")}
            placeholderTextColor={colors.textMuted}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="password"
            accessibilityLabel={t("auth.passwordLabel")}
          />

          {error ? (
            <Text style={s.error} accessibilityRole="alert">
              {error}
            </Text>
          ) : null}

          <TouchableOpacity
            style={[s.primaryBtn, loading && s.btnDisabled]}
            onPress={handleLogin}
            disabled={loading}
            accessibilityLabel={t("auth.signIn")}
            accessibilityRole="button"
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={s.primaryBtnText}>{t("auth.signIn")}</Text>
            )}
          </TouchableOpacity>

          <View style={s.footer}>
            <Text style={s.footerText}>{t("auth.noAccount")} </Text>
            <TouchableOpacity
              onPress={() => router.push("/(auth)/register")}
              accessibilityRole="link"
              accessibilityLabel={t("auth.createOne")}
            >
              <Text style={s.link}>{t("auth.createOne")}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: colors.bg },
  container: { padding: spacing.lg, paddingTop: spacing.xxl },
  logoCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.lg,
  },
  logoIcon: { fontSize: 24, color: "#fff" },
  title: { ...typography.h2, color: colors.text, marginBottom: spacing.xs },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.xl,
  },
  label: {
    ...typography.label,
    color: colors.text,
    marginBottom: spacing.xs,
    marginTop: spacing.md,
  },
  input: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    ...typography.body,
    color: colors.text,
    minHeight: 48,
  },
  error: {
    ...typography.bodySmall,
    color: colors.danger,
    marginTop: spacing.sm,
  },
  primaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    padding: spacing.md,
    alignItems: "center",
    marginTop: spacing.xl,
    minHeight: 52,
    justifyContent: "center",
  },
  btnDisabled: { opacity: 0.6 },
  primaryBtnText: { ...typography.label, color: "#fff", fontSize: 16 },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: spacing.lg,
  },
  footerText: { ...typography.body, color: colors.textSecondary },
  link: { ...typography.body, color: colors.primary, fontWeight: "600" },
});
