import { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, ScrollView } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { t } from '@/i18n';
import type { ArrivalStatus, PermitType } from '@/store/profile.store';

const NAVY  = '#1E3A8A';
const BLUE  = '#2563EB';
const BLUE_LIGHT = '#DBEAFE';

type Option = { id: string; key: string };

function OptionCard({ option, selected, onPress }: {
  option: Option; selected: boolean; onPress: () => void;
}) {
  const label = t(option.key);
  return (
    <TouchableOpacity
      style={[cs.card, selected && cs.cardSelected]}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={label}
    >
      <View style={cs.cardInner}>
        <View style={[cs.radio, selected && cs.radioSelected]}>
          {selected && <View style={cs.radioDot} />}
        </View>
        <Text style={[cs.label, selected && cs.labelSelected]}>{label}</Text>
      </View>
    </TouchableOpacity>
  );
}

const cs = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    padding: 16,
    marginBottom: 10,
    minHeight: 56,
    justifyContent: 'center',
  },
  cardSelected: {
    borderColor: BLUE,
    backgroundColor: BLUE_LIGHT,
  },
  cardInner:    { flexDirection: 'row', alignItems: 'center', gap: 12 },
  radio:        { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#CBD5E1', alignItems: 'center', justifyContent: 'center' },
  radioSelected:{ borderColor: BLUE },
  radioDot:     { width: 10, height: 10, borderRadius: 5, backgroundColor: BLUE },
  label:        { fontSize: 15, color: '#0F172A', flex: 1, fontWeight: '500' },
  labelSelected:{ color: NAVY, fontWeight: '600' },
});

const REGION_OPTIONS: Option[] = [
  { id: 'lower-mainland',  key: 'onboarding.steps.region.options.lower-mainland' },
  { id: 'vancouver-island',key: 'onboarding.steps.region.options.vancouver-island' },
  { id: 'interior',        key: 'onboarding.steps.region.options.interior' },
  { id: 'northern',        key: 'onboarding.steps.region.options.northern' },
];

const COUNTRY_OPTIONS: { id: string; label: string; flag: string }[] = [
  { id: 'CA', label: 'Canada', flag: '🇨🇦' },
];

const STATUS_OPTIONS: Option[] = [
  { id: 'abroad',       key: 'onboarding.steps.status.options.abroad' },
  { id: 'just_arrived', key: 'onboarding.steps.status.options.just_arrived' },
  { id: 'settled',      key: 'onboarding.steps.status.options.settled' },
];

const PERMIT_OPTIONS: Option[] = [
  { id: 'work_permit',      key: 'onboarding.steps.permit.options.work_permit' },
  { id: 'study_permit',     key: 'onboarding.steps.permit.options.study_permit' },
  { id: 'open_work_permit', key: 'onboarding.steps.permit.options.open_work_permit' },
  { id: 'pr',               key: 'onboarding.steps.permit.options.pr' },
  { id: 'visitor',          key: 'onboarding.steps.permit.options.visitor' },
  { id: 'other',            key: 'onboarding.steps.permit.options.other' },
];

export function CountryStep({ selected, onSelect }: { selected: string; onSelect: (id: string) => void }) {
  return (
    <ScrollView contentContainerStyle={ss.list} showsVerticalScrollIndicator={false}>
      {COUNTRY_OPTIONS.map((o) => (
        <TouchableOpacity
          key={o.id}
          style={[cs.card, selected === o.id && cs.cardSelected]}
          onPress={() => onSelect(o.id)}
          activeOpacity={0.7}
          accessibilityRole="radio"
          accessibilityState={{ checked: selected === o.id }}
          accessibilityLabel={o.label}
        >
          <View style={cs.cardInner}>
            <View style={[cs.radio, selected === o.id && cs.radioSelected]}>
              {selected === o.id && <View style={cs.radioDot} />}
            </View>
            <Text style={ss.countryFlag}>{o.flag}</Text>
            <Text style={[cs.label, selected === o.id && cs.labelSelected]}>{o.label}</Text>
          </View>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

export function RegionStep({
  selected, onSelect, options,
}: {
  selected: string;
  onSelect: (id: string) => void;
  options?: { id: string; label: string }[];
}) {
  const items: Option[] = options
    ? options.map((o) => ({ id: o.id, key: `onboarding.steps.region.options.${o.id}` }))
    : REGION_OPTIONS;
  return (
    <ScrollView contentContainerStyle={ss.list} showsVerticalScrollIndicator={false}>
      {items.map((o) => {
        const label = options
          ? (options.find((opt) => opt.id === o.id)?.label ?? o.id)
          : t(o.key);
        return (
          <TouchableOpacity
            key={o.id}
            style={[cs.card, selected === o.id && cs.cardSelected]}
            onPress={() => onSelect(o.id)}
            activeOpacity={0.7}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected === o.id }}
            accessibilityLabel={label}
          >
            <View style={cs.cardInner}>
              <View style={[cs.radio, selected === o.id && cs.radioSelected]}>
                {selected === o.id && <View style={cs.radioDot} />}
              </View>
              <Text style={[cs.label, selected === o.id && cs.labelSelected]}>{label}</Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

export function StatusStep({ selected, onSelect }: { selected: ArrivalStatus; onSelect: (id: ArrivalStatus) => void }) {
  return (
    <ScrollView contentContainerStyle={ss.list} showsVerticalScrollIndicator={false}>
      {STATUS_OPTIONS.map((o) => (
        <OptionCard key={o.id} option={o} selected={selected === o.id} onPress={() => onSelect(o.id as ArrivalStatus)} />
      ))}
    </ScrollView>
  );
}

export function ArrivalStep({ value, onValue, label, helper }: {
  value: string; onValue: (v: string) => void; label: string; helper: string;
}) {
  const [showPicker, setShowPicker] = useState(false);
  const date = value && !isNaN(new Date(value).getTime()) ? new Date(value) : new Date();

  const handleChange = (_: unknown, selected?: Date) => {
    if (Platform.OS === 'android') setShowPicker(false);
    if (selected) {
      const iso = selected.toISOString().slice(0, 10);
      onValue(iso);
    }
  };

  return (
    <ScrollView contentContainerStyle={ss.list} showsVerticalScrollIndicator={false}>
      <Text style={ss.fieldLabel}>{label}</Text>
      <TouchableOpacity style={ss.dateBtn} onPress={() => setShowPicker(true)} activeOpacity={0.75}>
        <Text style={[ss.dateBtnText, !value && ss.dateBtnPlaceholder]}>
          {value || 'Select date'}
        </Text>
        <Text style={ss.dateIcon}>📅</Text>
      </TouchableOpacity>
      {(showPicker || Platform.OS === 'ios') && (
        <DateTimePicker
          value={date}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handleChange}
          maximumDate={new Date(Date.now() + 365 * 86400000)}
        />
      )}
      <Text style={ss.helper}>{helper}</Text>
    </ScrollView>
  );
}

export function PermitStep({ selected, onSelect }: { selected: PermitType; onSelect: (id: PermitType) => void }) {
  return (
    <ScrollView contentContainerStyle={ss.list} showsVerticalScrollIndicator={false}>
      {PERMIT_OPTIONS.map((o) => (
        <OptionCard key={o.id} option={o} selected={selected === o.id} onPress={() => onSelect(o.id as PermitType)} />
      ))}
    </ScrollView>
  );
}

export function BcRegionStep({ selected, onSelect }: { selected: string; onSelect: (id: string) => void }) {
  const options: Option[] = [
    { id: 'lower-mainland',   key: 'onboarding.steps.region.options.lower-mainland' },
    { id: 'vancouver-island', key: 'onboarding.steps.region.options.vancouver-island' },
    { id: 'interior',         key: 'onboarding.steps.region.options.interior' },
    { id: 'northern',         key: 'onboarding.steps.region.options.northern' },
  ];
  return (
    <ScrollView contentContainerStyle={ss.list} showsVerticalScrollIndicator={false}>
      {options.map((o) => (
        <OptionCard key={o.id} option={o} selected={selected === o.id} onPress={() => onSelect(o.id)} />
      ))}
    </ScrollView>
  );
}

export function ChildStep({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <ScrollView contentContainerStyle={ss.list} showsVerticalScrollIndicator={false}>
      {[
        { id: 'yes', label: 'Yes — I have a child aged 5–16' },
        { id: 'no',  label: 'No' },
      ].map((o) => {
        const sel = o.id === 'yes' ? value : !value;
        return (
          <TouchableOpacity
            key={o.id}
            style={[cs.card, sel && cs.cardSelected]}
            onPress={() => onChange(o.id === 'yes')}
            activeOpacity={0.7}
            accessibilityRole="radio"
            accessibilityState={{ checked: sel }}
            accessibilityLabel={o.label}
          >
            <View style={cs.cardInner}>
              <View style={[cs.radio, sel && cs.radioSelected]}>
                {sel && <View style={cs.radioDot} />}
              </View>
              <Text style={[cs.label, sel && cs.labelSelected]}>{o.label}</Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

export function JobStartStep({ value, onValue }: { value: string; onValue: (v: string) => void }) {
  const [showPicker, setShowPicker] = useState(false);
  const date = value && !isNaN(new Date(value).getTime()) ? new Date(value) : new Date();

  const handleChange = (_: unknown, selected?: Date) => {
    if (Platform.OS === 'android') setShowPicker(false);
    if (selected) onValue(selected.toISOString().slice(0, 10));
  };

  return (
    <ScrollView contentContainerStyle={ss.list} showsVerticalScrollIndicator={false}>
      <Text style={ss.fieldLabel}>Job start date (optional)</Text>
      <Text style={ss.helper}>If you have a job offer, enter your start date. This helps us schedule work-related tasks at the right time. Skip if not applicable.</Text>
      <TouchableOpacity style={ss.dateBtn} onPress={() => setShowPicker(true)} activeOpacity={0.75}>
        <Text style={[ss.dateBtnText, !value && ss.dateBtnPlaceholder]}>
          {value || 'Skip — no job offer yet'}
        </Text>
        <Text style={ss.dateIcon}>📅</Text>
      </TouchableOpacity>
      {(showPicker || Platform.OS === 'ios') && (
        <DateTimePicker
          value={date}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handleChange}
          minimumDate={new Date()}
          maximumDate={new Date(Date.now() + 365 * 86400000)}
        />
      )}
    </ScrollView>
  );
}

const ss = StyleSheet.create({
  list:        { padding: 16, paddingTop: 12 },
  countryFlag: { fontSize: 22, marginRight: 4 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: '#475569', marginBottom: 8, marginTop: 4, textTransform: 'uppercase', letterSpacing: 0.6 },
  helper: { fontSize: 13, color: '#64748B', marginTop: 8, lineHeight: 19 },

  // Date picker button
  dateBtn: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    paddingHorizontal: 16,
    paddingVertical: 16,
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateBtnText:        { fontSize: 16, color: '#0F172A', fontWeight: '500' },
  dateBtnPlaceholder: { color: '#94A3B8' },
  dateIcon:           { fontSize: 18 },
});
