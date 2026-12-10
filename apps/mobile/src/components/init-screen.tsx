import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';

type Variant = 'loading' | 'error';

type Props = {
  variant: Variant;
  error?: string | null;
  onRetry?: () => void;
};

export function InitScreen({ variant, error, onRetry }: Props) {
  return (
    <SafeAreaView style={s.screen}>
      <View style={s.center}>
        {variant === 'loading' ? (
          <>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={s.text} accessibilityLabel="Loading your timeline">
              Loading your checklist…
            </Text>
          </>
        ) : (
          <>
            <Text style={s.title}>{error ?? 'Unable to load your timeline'}</Text>
            {onRetry ? (
              <TouchableOpacity style={s.retryBtn} onPress={onRetry} accessibilityRole="button" accessibilityLabel="Retry">
                <Text style={s.retryText}>Retry</Text>
              </TouchableOpacity>
            ) : null}
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  center: { padding: spacing.md },
  title: { ...typography.body, color: colors.text, textAlign: 'center', marginBottom: spacing.md },
  text: { ...typography.body, color: colors.textSecondary, marginTop: spacing.sm },
  retryBtn: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
  },
  retryText: { ...typography.label, color: '#fff', fontSize: 16 },
});
