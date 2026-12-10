import {
    useAppointmentStore,
    type Appointment,
} from "@/store/appointments.store";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";
import { typography } from "@/theme/typography";
import DateTimePicker, {
    DateTimePickerAndroid,
} from "@react-native-community/datetimepicker";
import * as Calendar from "expo-calendar";
import * as Notifications from "expo-notifications";
import { useState } from "react";
import {
    Alert,
    Modal,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";

const REMINDER_OPTIONS = [
  { label: "No reminder", value: 0 },
  { label: "30 minutes before", value: 30 },
  { label: "1 hour before", value: 60 },
  { label: "2 hours before", value: 120 },
  { label: "1 day before", value: 1440 },
  { label: "2 days before", value: 2880 },
];

interface Props {
  visible: boolean;
  taskKey: string;
  taskTitle: string;
  requiredDocs: string[];
  documentStatuses: Record<string, string>;
  onClose: () => void;
}

function toDateString(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function toTimeString(d: Date) {
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function AppointmentModal({
  visible,
  taskKey,
  taskTitle,
  requiredDocs,
  documentStatuses,
  onClose,
}: Props) {
  const existing = useAppointmentStore((s) => s.appointments[taskKey]);
  const setAppointment = useAppointmentStore((s) => s.setAppointment);
  const removeAppointment = useAppointmentStore((s) => s.removeAppointment);

  const initDate = existing ? new Date(existing.datetime) : new Date();
  const [date, setDate] = useState(initDate);
  const [time, setTime] = useState(initDate);
  const [location, setLocation] = useState(existing?.location ?? "");
  const [notes, setNotes] = useState(existing?.notes ?? "");
  const [reminderMinutes, setReminderMinutes] = useState(
    existing?.reminderMinutes ?? 60,
  );
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [saving, setSaving] = useState(false);

  const openDatePicker = () => {
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        value: date,
        mode: "date",
        display: "default",
        onChange: (e, d) => {
          if (e.type === "set" && d) setDate(d);
        },
      });
    } else {
      setShowDatePicker(true);
    }
  };

  const openTimePicker = () => {
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        value: time,
        mode: "time",
        display: "default",
        onChange: (e, d) => {
          if (e.type === "set" && d) setTime(d);
        },
      });
    } else {
      setShowTimePicker(true);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const combined = new Date(date);
      combined.setHours(time.getHours(), time.getMinutes(), 0, 0);

      let calendarEventId: string | undefined;
      let notificationId: string | undefined;

      if (existing?.calendarEventId) {
        try {
          await Calendar.deleteEventAsync(existing.calendarEventId);
        } catch {}
      }
      if (existing?.notificationId) {
        await Notifications.cancelScheduledNotificationAsync(
          existing.notificationId,
        );
      }

      if (reminderMinutes > 0) {
        const { status } = await Calendar.requestCalendarPermissionsAsync();
        if (status === "granted") {
          const calendars = await Calendar.getCalendarsAsync(
            Calendar.EntityTypes.EVENT,
          );
          const cal =
            calendars.find((c) => c.allowsModifications) ?? calendars[0];
          if (cal) {
            const end = new Date(combined.getTime() + 60 * 60 * 1000);
            calendarEventId = await Calendar.createEventAsync(cal.id, {
              title: taskTitle,
              startDate: combined,
              endDate: end,
              location,
              notes: notes || `SettleIn appointment: ${taskTitle}`,
              alarms: [{ relativeOffset: -reminderMinutes }],
            });
          }
        }

        const notificationPermission =
          await Notifications.requestPermissionsAsync();
        if (notificationPermission.granted) {
          const reminderDate = new Date(
            combined.getTime() - reminderMinutes * 60 * 1000,
          );
          if (reminderDate.getTime() > Date.now()) {
            notificationId = await Notifications.scheduleNotificationAsync({
              content: {
                title: "Settlement appointment reminder",
                body: `${taskTitle}${location ? ` — ${location}` : ""}`,
                sound: false,
                data: { taskKey },
              },
              trigger: {
                type: Notifications.SchedulableTriggerInputTypes.DATE,
                date: reminderDate,
              },
            });
          }
        }
      }

      const appt: Appointment = {
        taskKey,
        datetime: combined.toISOString(),
        location: location || undefined,
        notes: notes || undefined,
        reminderMinutes,
        calendarEventId,
        notificationId,
      };
      setAppointment(appt);
      onClose();
    } catch (err) {
      Alert.alert("Error", "Could not save appointment. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert("Remove appointment", "Remove this appointment?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => {
          void (async () => {
            if (existing?.calendarEventId) {
              try {
                await Calendar.deleteEventAsync(existing.calendarEventId);
              } catch {}
            }
            if (existing?.notificationId) {
              await Notifications.cancelScheduledNotificationAsync(
                existing.notificationId,
              );
            }
            removeAppointment(taskKey);
            onClose();
          })();
        },
      },
    ]);
  };

  const missingDocs = requiredDocs.filter(
    (d) => (documentStatuses[`${taskKey}:${d}`] ?? "need") !== "have",
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={s.overlay}>
        <View style={s.sheet}>
          <View style={s.handle} />
          <Text style={s.title}>Book Appointment</Text>
          <Text style={s.taskName} numberOfLines={2}>
            {taskTitle}
          </Text>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Required docs check */}
            {requiredDocs.length > 0 && (
              <View
                style={[s.docsCard, missingDocs.length > 0 && s.docsCardWarn]}
              >
                <Text style={s.docsTitle}>
                  {missingDocs.length === 0
                    ? "✅ All documents ready"
                    : `⚠️ ${missingDocs.length} document${missingDocs.length > 1 ? "s" : ""} missing`}
                </Text>
                {missingDocs.map((d) => (
                  <Text key={d} style={s.docMissing}>
                    • {d.replace(/_/g, " ")}
                  </Text>
                ))}
              </View>
            )}

            {/* Date */}
            <Text style={s.label}>Date</Text>
            <TouchableOpacity style={s.picker} onPress={openDatePicker}>
              <Text style={s.pickerText}>{toDateString(date)}</Text>
              <Text style={s.pickerChevron}>⌄</Text>
            </TouchableOpacity>
            {showDatePicker && Platform.OS === "ios" && (
              <DateTimePicker
                value={date}
                mode="date"
                display="spinner"
                onChange={(_, d) => {
                  if (d) setDate(d);
                }}
              />
            )}

            {/* Time */}
            <Text style={s.label}>Time</Text>
            <TouchableOpacity style={s.picker} onPress={openTimePicker}>
              <Text style={s.pickerText}>{toTimeString(time)}</Text>
              <Text style={s.pickerChevron}>⌄</Text>
            </TouchableOpacity>
            {showTimePicker && Platform.OS === "ios" && (
              <DateTimePicker
                value={time}
                mode="time"
                display="spinner"
                onChange={(_, d) => {
                  if (d) setTime(d);
                }}
              />
            )}

            {/* Location */}
            <Text style={s.label}>Location (optional)</Text>
            <TextInput
              style={s.input}
              value={location}
              onChangeText={setLocation}
              placeholder="e.g. 605 Robson St, Vancouver"
              placeholderTextColor={colors.textMuted}
            />

            {/* Notes */}
            <Text style={s.label}>Notes (optional)</Text>
            <TextInput
              style={[s.input, s.inputMulti]}
              value={notes}
              onChangeText={setNotes}
              placeholder="Bring originals, ask about..."
              placeholderTextColor={colors.textMuted}
              multiline
            />

            {/* Reminder */}
            <Text style={s.label}>Reminder</Text>
            <View style={s.reminderRow}>
              {REMINDER_OPTIONS.map((opt) => (
                <TouchableOpacity
                  key={opt.value}
                  style={[
                    s.reminderChip,
                    reminderMinutes === opt.value && s.reminderChipActive,
                  ]}
                  onPress={() => setReminderMinutes(opt.value)}
                >
                  <Text
                    style={[
                      s.reminderChipText,
                      reminderMinutes === opt.value && s.reminderChipTextActive,
                    ]}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={s.actions}>
              {existing && (
                <TouchableOpacity style={s.deleteBtn} onPress={handleDelete}>
                  <Text style={s.deleteBtnText}>Remove</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity style={s.cancelBtn} onPress={onClose}>
                <Text style={s.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={s.saveBtn}
                onPress={handleSave}
                disabled={saving}
              >
                <Text style={s.saveBtnText}>{saving ? "Saving…" : "Save"}</Text>
              </TouchableOpacity>
            </View>
            <View style={{ height: 32 }} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: spacing.lg,
    maxHeight: "90%",
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: "center",
    marginBottom: spacing.md,
  },
  title: { ...typography.h3, color: colors.text, marginBottom: 4 },
  taskName: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },

  docsCard: {
    backgroundColor: colors.successLight,
    borderRadius: 10,
    padding: spacing.sm,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.success + "40",
  },
  docsCardWarn: {
    backgroundColor: colors.warningLight,
    borderColor: colors.warning + "40",
  },
  docsTitle: { ...typography.label, color: colors.text, marginBottom: 4 },
  docMissing: { ...typography.caption, color: colors.warning, marginTop: 2 },

  label: {
    ...typography.label,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
    marginTop: spacing.sm,
  },
  picker: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: spacing.sm,
    backgroundColor: colors.bg,
  },
  pickerText: { ...typography.body, color: colors.text },
  pickerChevron: { color: colors.textMuted, fontSize: 16 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: spacing.sm,
    color: colors.text,
    fontSize: 14,
    backgroundColor: colors.bg,
  },
  inputMulti: { height: 72, textAlignVertical: "top" },

  reminderRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  reminderChip: {
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
  },
  reminderChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  reminderChipText: { fontSize: 12, color: colors.text },
  reminderChipTextActive: { color: "#fff", fontWeight: "600" },

  actions: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.lg },
  deleteBtn: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.danger,
    paddingVertical: 13,
    paddingHorizontal: spacing.md,
    alignItems: "center",
  },
  deleteBtnText: { ...typography.label, color: colors.danger },
  cancelBtn: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 13,
    alignItems: "center",
  },
  cancelBtnText: { ...typography.label, color: colors.textSecondary },
  saveBtn: {
    flex: 2,
    borderRadius: 12,
    backgroundColor: colors.primary,
    paddingVertical: 13,
    alignItems: "center",
  },
  saveBtnText: { ...typography.label, color: "#fff" },
});
