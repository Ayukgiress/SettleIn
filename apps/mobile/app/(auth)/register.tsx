import { register } from "@/api/auth";
import { ApiError } from "@/api/client";
import { t } from "@/i18n";
import { useAuthStore } from "@/store/auth.store";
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

export default function RegisterScreen() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);

  async function handleRegister() {
    const trimmedEmail = email.trim();
    const trimmedName = name.trim();
    if (!trimmedEmail || !password) {
      setError(t("auth.errorFillAll"));
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError(t("auth.errorValidEmail"));
      return;
    }
    if (password.length < 8) {
      setError(t("auth.errorPasswordLength"));
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await register(
        trimmedEmail,
        password,
        "en",
        trimmedName || undefined,
      );
      const registeredName = res.user.name?.trim() || trimmedName;
      await setAuth(res.accessToken, res.refreshToken, {
        ...res.user,
        name: registeredName,
      });
      // Guard in _layout.tsx will redirect to /(onboarding).
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setError(t("auth.errorAccountExists"));
      } else {
        setError(t("auth.errorCreateAccount"));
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
          <Text style={s.title}>{t("auth.registerTitle")}</Text>
          <Text style={s.subtitle}>{t("auth.registerSubtitle")}</Text>

          <Text style={s.label}>Name (optional)</Text>
          <TextInput
            style={s.input}
            placeholder="Your name"
            placeholderTextColor={colors.textMuted}
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
            autoComplete="name"
            accessibilityLabel="Name"
          />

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
            autoComplete="new-password"
            accessibilityLabel={`${t("auth.passwordLabel")}, ${t("auth.errorPasswordLength").toLowerCase()}`}
          />

          {error ? (
            <Text style={s.error} accessibilityRole="alert">
              {error}
            </Text>
          ) : null}

          <TouchableOpacity
            style={[s.primaryBtn, loading && s.btnDisabled]}
            onPress={handleRegister}
            disabled={loading}
            accessibilityLabel={t("auth.createAccount")}
            accessibilityRole="button"
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={s.primaryBtnText}>{t("auth.createAccount")}</Text>
            )}
          </TouchableOpacity>

          <View style={s.footer}>
            <Text style={s.footerText}>{t("auth.haveAccount")} </Text>
            <TouchableOpacity
              onPress={() => router.push("/(auth)/login")}
              accessibilityRole="link"
              accessibilityLabel={t("auth.signIn")}
            >
              <Text style={s.link}>{t("auth.signIn")}</Text>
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
