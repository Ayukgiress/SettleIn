import type { ChatAnswerKind } from "@/api/chat";
import { askChat, getChatHistory } from "@/api/chat";
import { ApiError } from "@/api/client";
import { useNetwork } from "@/hooks/useNetwork";
import { t } from "@/i18n";
import { flushChatOutbox } from "@/lib/sync";
import { useChatStore } from "@/store/chat.store";
import { usePackStore } from "@/store/pack.store";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";
import { typography } from "@/theme/typography";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ScrollViewInstance } from "react-native";
import {
    KeyboardAvoidingView,
    Linking,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import {
    SafeAreaView,
    useSafeAreaInsets,
} from "react-native-safe-area-context";

type ErrorKind = "rateLimit" | "providerFailure" | "general" | null;

const ID_REGEX = /\b[A-Za-z]{1,2}\d{6,8}\b|\b\d{9}\b/;
const HIGH_RISK_REGEX =
  /deport|inadmissib|remov|refus(ed|al)?|appeal|asylum|refugee claim|criminal.*immigration|pr.*lost|sponsor.*break|permit.*cancel|legal status|immigration appeal|rights.*immigration/i;
const SETTLEMENT_PROFESSIONAL_URL =
  "https://www.canada.ca/en/immigration-refugees-citizenship/services/new-immigrants/prepare-life-canada/settle.html";

export default function ChatScreen() {
  const router = useRouter();
  const { online } = useNetwork();
  const insets = useSafeAreaInsets();
  const tabBarH = 68 + Math.max(insets.bottom, 6);
  const activePack = usePackStore((s) => s.pack);

  const {
    messages,
    outbox,
    historyLoaded,
    addMessage,
    updateMessage,
    setMessages,
    setHistoryLoaded,
    enqueue,
  } = useChatStore();

  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [errorKind, setErrorKind] = useState<ErrorKind>(null);
  const scrollView = useRef<ScrollViewInstance | null>(null);

  // Load history from backend once per session
  useEffect(() => {
    if (historyLoaded || !online) return;
    getChatHistory()
      .then((res) => {
        const remote = res.messages.map((m) => ({
          id: m.id,
          role: m.role,
          text: m.content,
          sources: m.sources,
          sourceUrls: m.sources,
          answerKind: m.answerKind,
          packVerifiedOn: m.packVerifiedOn,
          status: "sent" as const,
          createdAt: m.createdAt,
        }));
        // Merge: keep local messages not yet on server (pending/error), append remote
        const localPending = useChatStore
          .getState()
          .messages.filter((m) => m.status !== "sent");
        setMessages([...remote, ...localPending]);
        setHistoryLoaded(true);
      })
      .catch(() => {
        // History load failure is non-fatal — use cached messages
        setHistoryLoaded(true);
      });
  }, [online, historyLoaded, setHistoryLoaded, setMessages]);

  // Flush chat outbox when coming back online
  useEffect(() => {
    if (online && outbox.length > 0) {
      void flushChatOutbox();
    }
  }, [online, outbox.length]);

  useEffect(() => {
    scrollView.current?.scrollToEnd({ animated: true });
  }, [messages]);

  const suggestions = [
    t("chat.needBankAccount"),
    t("chat.howGetROE"),
    t("chat.cannotWork"),
  ];

  const clearError = useCallback(() => setErrorKind(null), []);
  const hasIdWarning = ID_REGEX.test(input);

  const send = useCallback(
    async (text: string) => {
      if (!text.trim()) return;
      if (ID_REGEX.test(text)) {
        setErrorKind("general");
        return;
      }
      if (HIGH_RISK_REGEX.test(text)) {
        const userMsgId = `${Date.now()}-u`;
        const now = new Date().toISOString();
        addMessage({
          id: userMsgId,
          role: "user",
          text,
          status: "sent",
          createdAt: now,
        });
        addMessage({
          id: `${Date.now()}-a`,
          role: "assistant",
          text: t("chat.highRiskRefusal"),
          sources: [SETTLEMENT_PROFESSIONAL_URL],
          sourceUrls: [SETTLEMENT_PROFESSIONAL_URL],
          answerKind: "unknown",
          packVerifiedOn: activePack?.publishedAt,
          status: "sent",
          createdAt: now,
        });
        setInput("");
        setErrorKind(null);
        return;
      }

      const userMsgId = `${Date.now()}-u`;
      const userMsg = {
        id: userMsgId,
        role: "user" as const,
        text,
        status: "sent" as const,
        createdAt: new Date().toISOString(),
      };
      addMessage(userMsg);
      setInput("");
      setErrorKind(null);

      if (!online) {
        // Queue for later delivery
        enqueue({ id: userMsgId, text, createdAt: userMsg.createdAt });
        updateMessage(userMsgId, { status: "pending" });
        return;
      }

      setSending(true);
      try {
        const res = await askChat({ message: text });
        const sourceUrls = Array.isArray(res.sources)
          ? res.sources.filter((source) => /^https?:\/\//i.test(source))
          : [];
        const answerKind: ChatAnswerKind =
          res.answerKind ??
          (res.fallback || sourceUrls.length === 0 ? "unknown" : "verified");
        const normalizedKind: ChatAnswerKind =
          sourceUrls.length === 0 ? "unknown" : answerKind;
        const normalizedSourceUrls =
          normalizedKind === "unknown"
            ? [SETTLEMENT_PROFESSIONAL_URL]
            : sourceUrls;
        const normalizedText =
          normalizedKind === "unknown"
            ? t("chat.refusal")
            : res.fallback
              ? t("chat.refusal")
              : res.answer;
        addMessage({
          id: `${Date.now()}-a`,
          role: "assistant",
          text: normalizedText,
          sources: normalizedSourceUrls,
          sourceUrls: normalizedSourceUrls,
          answerKind: normalizedKind,
          packVerifiedOn: res.packVerifiedOn ?? activePack?.publishedAt,
          status: "sent",
          createdAt: new Date().toISOString(),
        });
      } catch (err) {
        if (err instanceof ApiError && err.status === 429) {
          setErrorKind("rateLimit");
        } else {
          setErrorKind("providerFailure");
        }
        updateMessage(userMsgId, { status: "error" });
      } finally {
        setSending(false);
      }
    },
    [online, addMessage, updateMessage, enqueue, activePack],
  );

  const openSource = (source: string) => {
    if (/^https?:\/\//i.test(source)) Linking.openURL(source);
    else router.push(`/item/${source}`);
  };

  const openSettlementProfessional = () => {
    Linking.openURL(SETTLEMENT_PROFESSIONAL_URL);
  };

  const renderBubble = (msg: (typeof messages)[number]) => {
    const isUser = msg.role === "user";
    const answerKind: ChatAnswerKind =
      msg.answerKind ??
      ((msg.sourceUrls?.length ?? msg.sources?.length ?? 0) > 0
        ? "verified"
        : "unknown");
    const badgeLabel =
      answerKind === "verified"
        ? t("chat.verifiedFact")
        : answerKind === "suggestion"
          ? t("chat.suggestion")
          : t("chat.unknown");
    const badgeStyle =
      answerKind === "verified"
        ? s.verifiedBadge
        : answerKind === "suggestion"
          ? s.suggestionBadge
          : s.unknownBadge;
    const badgeTextStyle =
      answerKind === "verified"
        ? s.verifiedBadgeText
        : answerKind === "suggestion"
          ? s.suggestionBadgeText
          : s.unknownBadgeText;
    return (
      <View
        key={msg.id}
        style={[s.bubble, isUser ? s.userBubble : s.aiBubble]}
        accessibilityRole="text"
      >
        <Text style={[s.bubbleText, isUser ? s.userText : s.aiText]}>
          {msg.text}
        </Text>
        {!isUser && (
          <View style={s.trustBlock}>
            <View style={[s.answerBadge, badgeStyle]}>
              <Text style={[s.answerBadgeText, badgeTextStyle]}>
                {badgeLabel}
              </Text>
            </View>
            {msg.packVerifiedOn && (
              <Text style={s.packDate}>
                {t("chat.packVerifiedOn", {
                  date: msg.packVerifiedOn.slice(0, 10),
                })}
              </Text>
            )}
          </View>
        )}
        {msg.status === "pending" && isUser && (
          <Text style={s.pendingText}>Queued — will send when online</Text>
        )}
        {msg.status === "error" && isUser && (
          <Text style={s.errorText}>Failed to send</Text>
        )}
        {msg.sources && msg.sources.length > 0 && !isUser && (
          <View style={s.sourceChips}>
            {msg.sources.map((src, i) => (
              <TouchableOpacity
                key={i}
                style={s.sourceChip}
                onPress={() => openSource(src)}
                accessibilityRole="button"
                accessibilityLabel={t("chat.openItem")}
              >
                <Text style={s.sourceChipText}>
                  {/^https?:\/\//i.test(src)
                    ? t("chat.openLink")
                    : t("chat.openItem")}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
        {answerKind === "unknown" && !isUser && (
          <TouchableOpacity
            onPress={openSettlementProfessional}
            style={s.escalationBanner}
            accessibilityRole="button"
            accessibilityLabel={t("chat.askProfessional")}
          >
            <Text style={s.escalationText}>{t("chat.askProfessional")}</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  if (!online && messages.length === 0) {
    return (
      <View style={s.screen}>
        <SafeAreaView edges={["top"]} style={s.headerWrap}>
          <Text style={s.headerTitle}>{t("chat.title")}</Text>
          <Text style={s.headerSub}>{t("chat.verifiedSources")}</Text>
        </SafeAreaView>
        <View style={s.center}>
          <Text style={s.title}>{t("chat.title")}</Text>
          <Text style={s.subtitle}>{t("chat.offline")}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={s.screen}>
      <SafeAreaView edges={["top"]} style={s.headerWrap}>
        <Text style={s.headerTitle}>{t("chat.title")}</Text>
        <Text style={s.headerSub}>{t("chat.verifiedSources")}</Text>
      </SafeAreaView>

      <View style={s.disclaimer} accessibilityRole="none">
        <Text style={s.disclaimerText}>{t("chat.disclaimer")}</Text>
      </View>

      <KeyboardAvoidingView
        style={s.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
      >
        <ScrollView
          ref={scrollView}
          style={s.flex}
          contentContainerStyle={[
            s.messages,
            { paddingBottom: tabBarH + spacing.md },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {messages.map(renderBubble)}

          {messages.length === 0 && !sending && errorKind === null && (
            <View style={s.chips}>
              {suggestions.map((sg) => (
                <TouchableOpacity
                  key={sg}
                  style={s.chip}
                  onPress={() => send(sg)}
                  activeOpacity={0.75}
                  accessibilityRole="button"
                  accessibilityLabel={sg}
                >
                  <Text style={s.chipText}>{sg}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {errorKind === "rateLimit" && (
            <View style={s.errorBanner}>
              <Text style={s.errorText}>{t("chat.rateLimit")}</Text>
              <TouchableOpacity style={s.retryBtn} onPress={clearError}>
                <Text style={s.retryText}>{t("common.retry")}</Text>
              </TouchableOpacity>
            </View>
          )}
          {errorKind === "providerFailure" && (
            <View style={s.errorBanner}>
              <Text style={s.errorText}>{t("chat.providerFailure")}</Text>
              <TouchableOpacity style={s.retryBtn} onPress={clearError}>
                <Text style={s.retryText}>{t("common.retry")}</Text>
              </TouchableOpacity>
            </View>
          )}
          {hasIdWarning && !sending && errorKind === null && (
            <View style={s.warningBanner}>
              <Text style={s.warningText}>{t("chat.idWarning")}</Text>
            </View>
          )}
        </ScrollView>

        <View style={[s.inputBar, { paddingBottom: tabBarH }]}>
          <TextInput
            style={s.input}
            placeholder={t("chat.placeholder")}
            placeholderTextColor={colors.textMuted}
            value={input}
            onChangeText={setInput}
            onSubmitEditing={() => send(input)}
            returnKeyType="send"
            multiline
            editable={!sending && errorKind === null}
          />
          <TouchableOpacity
            style={[
              s.sendBtn,
              (!input.trim() || sending || errorKind !== null) &&
                s.sendBtnDisabled,
            ]}
            onPress={() => send(input)}
            activeOpacity={0.8}
            disabled={!input.trim() || sending || errorKind !== null}
            accessibilityRole="button"
            accessibilityLabel={t("chat.ask")}
          >
            <Text style={s.sendIcon}>{sending ? "…" : "↑"}</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  headerWrap: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    backgroundColor: "#1E3A8A",
  },
  headerTitle: { ...typography.h2, color: "#FFFFFF" },
  headerSub: {
    ...typography.caption,
    color: "rgba(255,255,255,0.55)",
    marginTop: 2,
  },
  disclaimer: {
    marginHorizontal: spacing.md,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
    padding: spacing.md,
    backgroundColor: colors.warningLight,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.warning,
  },
  disclaimerText: { ...typography.caption, color: colors.warning },
  messages: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  bubble: { maxWidth: "88%", borderRadius: 14, padding: spacing.md },
  aiBubble: {
    backgroundColor: colors.surface,
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: colors.border,
    borderBottomLeftRadius: 4,
  },
  userBubble: {
    backgroundColor: colors.primary,
    alignSelf: "flex-end",
    borderBottomRightRadius: 4,
  },
  bubbleText: { ...typography.body, color: colors.text, lineHeight: 22 },
  userText: { color: "#fff" },
  aiText: { ...typography.body, color: colors.text, lineHeight: 22 },
  pendingText: {
    ...typography.caption,
    color: "rgba(255,255,255,0.6)",
    marginTop: 4,
  },
  sourceChips: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.sm },
  sourceChip: {
    backgroundColor: colors.primaryLight,
    borderRadius: 8,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  sourceChipText: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: "600",
  },
  errorText: {
    ...typography.caption,
    color: colors.danger,
    marginTop: spacing.xs,
  },
  retryBtn: { marginTop: spacing.xs },
  retryText: { ...typography.caption, color: colors.primary },
  warningBanner: {
    marginHorizontal: spacing.md,
    marginTop: spacing.xs,
    padding: spacing.md,
    backgroundColor: colors.dangerLight,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.danger,
  },
  warningText: { ...typography.caption, color: colors.danger },
  errorBanner: {
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    padding: spacing.md,
    backgroundColor: colors.dangerLight,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.danger,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  input: {
    flex: 1,
    backgroundColor: colors.bg,
    borderRadius: 22,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    ...typography.body,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
    maxHeight: 100,
    textAlignVertical: "top",
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  sendBtnDisabled: { backgroundColor: colors.border },
  sendIcon: { color: "#fff", fontSize: 20, fontWeight: "700" },
  center: {
    flex: 1,
    padding: spacing.lg,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { ...typography.h2, color: colors.text },
  subtitle: { ...typography.body, color: colors.textSecondary },
  escalationBanner: {
    marginTop: spacing.sm,
    padding: spacing.md,
    backgroundColor: colors.primaryLight,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.primary,
    alignItems: "center",
  },
  escalationText: {
    ...typography.caption,
    color: colors.text,
    fontWeight: "600",
  },
  verifiedBadge: {
    ...typography.caption,
    color: colors.success,
    backgroundColor: colors.successLight,
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 12,
    overflow: "hidden",
    marginTop: 4,
  },
  suggestionBadge: {
    ...typography.caption,
    color: colors.warning,
    backgroundColor: colors.warningLight,
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 12,
    overflow: "hidden",
    marginTop: 4,
  },
  unknownBadge: {
    ...typography.caption,
    color: colors.danger,
    backgroundColor: colors.dangerLight,
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 12,
    overflow: "hidden",
    marginTop: 4,
  },
  trustBlock: {
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  answerBadge: {
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 12,
    overflow: "hidden",
  },
  answerBadgeText: {
    ...typography.caption,
    textTransform: "uppercase",
  },
  packDate: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: 2,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  chip: {
    backgroundColor: colors.primaryLight,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  chipText: { ...typography.caption, color: colors.primary, fontWeight: "600" },
  verifiedBadgeText: { color: colors.success },
  suggestionBadgeText: { color: colors.warning },
  unknownBadgeText: { color: colors.danger },
});
