import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView } from 'react-native';
import { t } from '@/i18n';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import type { ArrivalStatus } from '@/store/profile.store';
import type { PermitType } from '@/store/profile.store';

type Option = { id: string; key: string };

function tOption(key: string): string {
  return t(key);
}

function OptionCard({
  option,
  selected,
  onPress,
}: {
  option: Option;
  selected: boolean;
  onPress: () => void;
}) {
  const label = tOption(option.key);
  return (
    <TouchableOpacity
      style={[cs.card, selected && cs.cardSelected]}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={label}
    >
      <Text style={[cs.label, selected && cs.labelSelected]}>{label}</Text>
    </TouchableOpacity>
  );
}

const cs = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
    minHeight: 52,
    justifyContent: 'center',
  },
  cardSelected: {
    borderColor: colors.primary,
    borderWidth: 2,
    backgroundColor: colors.primaryLight,
  },
  label: { ...typography.body, color: colors.text },
  labelSelected: { color: colors.primary, fontWeight: '600' },
});

const REGION_OPTIONS: Option[] = [
  { id: 'lower-mainland', key: 'onboarding.steps.region.options.lower-mainland' },
  { id: 'vancouver-island', key: 'onboarding.steps.region.options.vancouver-island' },
  { id: 'interior', key: 'onboarding.steps.region.options.interior' },
  { id: 'northern', key: 'onboarding.steps.region.options.northern' },
];

const STATUS_OPTIONS: Option[] = [
  { id: 'abroad', key: 'onboarding.steps.status.options.abroad' },
  { id: 'just_arrived', key: 'onboarding.steps.status.options.just_arrived' },
  { id: 'settled', key: 'onboarding.steps.status.options.settled' },
];

const PERMIT_OPTIONS: Option[] = [
  { id: 'work_permit', key: 'onboarding.steps.permit.options.work_permit' },
  { id: 'study_permit', key: 'onboarding.steps.permit.options.study_permit' },
  { id: 'open_work_permit', key: 'onboarding.steps.permit.options.open_work_permit' },
  { id: 'pr', key: 'onboarding.steps.permit.options.pr' },
  { id: 'visitor', key: 'onboarding.steps.permit.options.visitor' },
  { id: 'other', key: 'onboarding.steps.permit.options.other' },
];

const LANGUAGE_OPTIONS: Option[] = [
  { id: 'en', key: 'onboarding.steps.language.options.en' },
  { id: 'fr', key: 'onboarding.steps.language.options.fr' },
];

export function RegionStep({
  selected,
  onSelect,
}: {
  selected: string;
  onSelect: (id: string) => void;
}) {
  return (
    <ScrollView contentContainerStyle={ss.padded} showsVerticalScrollIndicator={false}>
      {REGION_OPTIONS.map((option) => (
        <OptionCard key={option.id} option={option} selected={selected === option.id} onPress={() => onSelect(option.id)} />
      ))}
    </ScrollView>
  );
}

export function StatusStep({
  selected,
  onSelect,
}: {
  selected: ArrivalStatus;
  onSelect: (id: ArrivalStatus) => void;
}) {
  return (
    <ScrollView contentContainerStyle={ss.padded} showsVerticalScrollIndicator={false}>
      {STATUS_OPTIONS.map((option) => (
        <OptionCard
          key={option.id}
          option={option}
          selected={selected === option.id}
          onPress={() => onSelect(option.id as ArrivalStatus)}
        />
      ))}
    </ScrollView>
  );
}

export function ArrivalStep({
  value,
  onValue,
  label,
  helper,
}: {
  value: string;
  onValue: (v: string) => void;
  label: string;
  helper: string;
}) {
  return (
    <ScrollView contentContainerStyle={ss.padded} showsVerticalScrollIndicator={false}>
      <Text style={ss.fieldLabel}>{label}</Text>
      <TextInput
        style={ss.input}
        placeholder="YYYY-MM-DD"
        placeholderTextColor={colors.textMuted}
        value={value}
        onChangeText={onValue}
      />
      <Text style={ss.helper}>{helper}</Text>
    </ScrollView>
  );
}

export function PermitStep({
  selected,
  onSelect,
}: {
  selected: PermitType;
  onSelect: (id: PermitType) => void;
}) {
  return (
    <ScrollView contentContainerStyle={ss.padded} showsVerticalScrollIndicator={false}>
      {PERMIT_OPTIONS.map((option) => (
        <OptionCard
          key={option.id}
          option={option}
          selected={selected === option.id}
          onPress={() => onSelect(option.id as PermitType)}
        />
      ))}
    </ScrollView>
  );
}

export function LanguageStep({
  selected,
  onSelect,
}: {
  selected: 'en' | 'fr';
  onSelect: (l: 'en' | 'fr') => void;
}) {
  return (
    <ScrollView contentContainerStyle={ss.padded} showsVerticalScrollIndicator={false}>
      {LANGUAGE_OPTIONS.map((option) => (
        <OptionCard
          key={option.id}
          option={option}
          selected={selected === option.id}
          onPress={() => onSelect(option.id as 'en' | 'fr')}
        />
      ))}
    </ScrollView>
  );
}

const ss = StyleSheet.create({
  padded: { padding: spacing.md, paddingTop: spacing.sm },
  fieldLabel: { ...typography.label, color: colors.text, marginBottom: spacing.xs, marginTop: spacing.md },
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
  helper: { ...typography.caption, color: colors.textSecondary, marginTop: spacing.xs },
});
