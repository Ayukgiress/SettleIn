import { render, fireEvent } from '@testing-library/react-native';
import { View, Text, TouchableOpacity } from 'react-native';
import { useOnboarding } from '@/features/onboarding/useOnboarding';
import { RegionStep } from '@/features/onboarding/steps';

// ---- Mocks ----
jest.mock('@/store/auth.store', () => ({
  useAuthStore: Object.assign(
    jest.fn((sel: any) => sel({ user: { id: 'u1', email: 'a@b.c', name: 'Amira' } })),
    { getState: () => ({ user: { id: 'u1', email: 'a@b.c', name: 'Amira' } }) },
  ),
}));
jest.mock('@/api/profile', () => ({ updateProfile: jest.fn().mockResolvedValue({}) }));
jest.mock('@/store/profile.store', () => ({
  useProfileStore: Object.assign(
    jest.fn((sel: any) => sel({ setProfile: jest.fn() })),
    { getState: () => ({ setProfile: jest.fn() }) },
  ),
}));
jest.mock('@/store/settings.store', () => ({
  useSettingsStore: Object.assign(
    jest.fn((sel: any) => sel({ consentGiven: false, setLanguage: jest.fn() })),
    { getState: () => ({ consentGiven: false, setLanguage: jest.fn() }) },
  ),
}));
jest.mock('@/store/pack.store', () => ({
  usePackStore: Object.assign(
    jest.fn((sel: any) => sel({ fetchPack: jest.fn().mockResolvedValue(undefined) })),
    { getState: () => ({ fetchPack: jest.fn().mockResolvedValue(undefined) }) },
  ),
}));
jest.mock('@/store/timeline.store', () => ({
  useTimelineStore: Object.assign(
    jest.fn((sel: any) => sel({ fetchTimeline: jest.fn().mockResolvedValue(undefined) })),
    { getState: () => ({ fetchTimeline: jest.fn().mockResolvedValue(undefined) }) },
  ),
}));
jest.mock('@/lib/analytics', () => ({ trackEvent: jest.fn() }));
jest.mock('@/i18n', () => ({ default: jest.fn((k: string) => k), t: jest.fn((k: string) => k) }));
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn(), replace: jest.fn() }) }));

function Harness() {
  const o = useOnboarding();
  return (
    <View>
      <Text testID="step">{o.step}</Text>
      <Text testID="canNext">{String(o.canNext)}</Text>
      {o.step === 'welcome' && (
        <TouchableOpacity onPress={o.next} testID="next" />
      )}
      {o.step === 'country' && (
        <>
          <TouchableOpacity onPress={() => o.setCountry('CA')} testID="setCountry" />
          <TouchableOpacity onPress={o.next} disabled={!o.canNext} testID="next" />
        </>
      )}
      {o.step === 'region' && (
        <>
          <TouchableOpacity onPress={() => o.setRegion('BC')} testID="setRegion" />
          <TouchableOpacity onPress={o.next} disabled={!o.canNext} testID="next" />
        </>
      )}
      {o.step === 'status' && (
        <>
          <TouchableOpacity onPress={() => o.setStatus('just_arrived')} testID="setStatus" />
          <TouchableOpacity onPress={o.next} disabled={!o.canNext} testID="next" />
        </>
      )}
      {o.step === 'arrival' && (
        <>
          <TouchableOpacity onPress={() => o.setArrivalDate('bad')} testID="setArrivalBad" />
          <TouchableOpacity onPress={() => o.setArrivalDate('2024-01-15')} testID="setArrivalGood" />
          <TouchableOpacity onPress={o.next} disabled={!o.canNext} testID="next" />
        </>
      )}
      {o.step === 'permit' && (
        <>
          <TouchableOpacity onPress={() => o.setPermitType('work_permit')} testID="setPermit" />
          <TouchableOpacity onPress={o.next} disabled={!o.canNext} testID="next" />
        </>
      )}
    </View>
  );
}

describe('useOnboarding', () => {
  it('starts at welcome and canNext is true', () => {
    const { getByTestId } = render(<Harness />);
    expect(getByTestId('step').props.children).toBe('welcome');
    expect(getByTestId('canNext').props.children).toBe('true');
  });

  it('advances welcome → country → region, blocks next without region', () => {
    const { getByTestId } = render(<Harness />);

    fireEvent.press(getByTestId('next')); // welcome → country
    expect(getByTestId('step').props.children).toBe('country');

    fireEvent.press(getByTestId('setCountry'));
    fireEvent.press(getByTestId('next')); // country → region (CA has multiple regions)
    expect(getByTestId('step').props.children).toBe('region');
    expect(getByTestId('canNext').props.children).toBe('false');

    fireEvent.press(getByTestId('setRegion'));
    expect(getByTestId('canNext').props.children).toBe('true');
  });

  it('validates arrival date — rejects bad format, accepts ISO date', () => {
    const { getByTestId } = render(<Harness />);

    // advance to arrival step
    fireEvent.press(getByTestId('next'));           // → country
    fireEvent.press(getByTestId('setCountry'));
    fireEvent.press(getByTestId('next'));           // → region
    fireEvent.press(getByTestId('setRegion'));
    fireEvent.press(getByTestId('next'));           // → status
    fireEvent.press(getByTestId('setStatus'));
    fireEvent.press(getByTestId('next'));           // → arrival

    expect(getByTestId('step').props.children).toBe('arrival');

    fireEvent.press(getByTestId('setArrivalBad'));
    expect(getByTestId('canNext').props.children).toBe('false');

    fireEvent.press(getByTestId('setArrivalGood'));
    expect(getByTestId('canNext').props.children).toBe('true');
  });

  it('completes all steps through permit', () => {
    const { getByTestId } = render(<Harness />);

    fireEvent.press(getByTestId('next'));           // → country
    fireEvent.press(getByTestId('setCountry'));
    fireEvent.press(getByTestId('next'));           // → region
    fireEvent.press(getByTestId('setRegion'));
    fireEvent.press(getByTestId('next'));           // → status
    fireEvent.press(getByTestId('setStatus'));
    fireEvent.press(getByTestId('next'));           // → arrival
    fireEvent.press(getByTestId('setArrivalGood'));
    fireEvent.press(getByTestId('next'));           // → permit

    expect(getByTestId('step').props.children).toBe('permit');

    fireEvent.press(getByTestId('setPermit'));
    expect(getByTestId('canNext').props.children).toBe('true');
  });
});

describe('RegionStep', () => {
  it('selects a region option', () => {
    const onSelect = jest.fn();
    const { getByText } = render(<RegionStep selected="" onSelect={onSelect} />);
    fireEvent.press(getByText('onboarding.steps.region.options.lower-mainland'));
    expect(onSelect).toHaveBeenCalledWith('lower-mainland');
  });
});
