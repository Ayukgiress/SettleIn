import { View, Text, StyleSheet, Switch } from 'react-native';
import { useSettingsStore } from '@/store/settings.store';
import type { NotifPrefs } from '@/store/settings.store';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { useReminders } from '@/hooks/useReminders';

const PREFS: { key: keyof NotifPrefs; icon: string; label: string; sub: string }[] = [
  {
    key: 'overdue',
    icon: '⚠️',
    label: 'Overdue items',
    sub: 'Alert when a checklist item is past its due date',
  },
  {
    key: 'dueSoon',
    icon: '📅',
    label: 'Due soon',
    sub: 'Reminders 7, 3, and 1 day before a due date',
  },
  {
    key: 'announcements',
    icon: '📣',
    label: 'Announcements',
    sub: 'Important updates from SettleIn',
  },
];

export function NotificationPreferences() {
  const notifPrefs = useSettingsStore((s) => s.notifPrefs);
  const setNotifPref = useSettingsStore((s) => s.setNotifPref);
  const { schedule, cancelAll, savePreferences } = useReminders();

  const handleToggle = (key: keyof NotifPrefs, value: boolean) => {
    setNotifPref(key, value);
    void savePreferences();
    // Re-schedule local reminders immediately when dueSoon or overdue changes.
    if (key === 'dueSoon' || key === 'overdue') {
      if (!value && key === 'dueSoon') {
        void cancelAll();
      } else {
        void schedule();
      }
    }
  };

  return (
    <View style={s.card}>
      {PREFS.map((pref, i) => (
        <View key={pref.key}>
          {i > 0 && <View style={s.divider} />}
          <View style={s.row}>
            <Text style={s.icon}>{pref.icon}</Text>
            <View style={s.text}>
              <Text style={s.label}>{pref.label}</Text>
              <Text style={s.sub}>{pref.sub}</Text>
            </View>
            <Switch
              value={notifPrefs[pref.key]}
              onValueChange={(v) => handleToggle(pref.key, v)}
              trackColor={{ false: colors.border, true: colors.primary + '80' }}
              thumbColor={notifPrefs[pref.key] ? colors.primary : colors.textMuted}
              accessibilityLabel={pref.label}
            />
          </View>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    marginHorizontal: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    gap: spacing.sm,
  },
  icon: { fontSize: 18, width: 26, textAlign: 'center' },
  text: { flex: 1 },
  label: { ...typography.body, color: colors.text },
  sub: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  divider: { height: 1, backgroundColor: colors.border, marginLeft: spacing.md },
});
