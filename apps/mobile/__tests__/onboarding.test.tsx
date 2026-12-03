import { render, fireEvent } from '@testing-library/react-native';
import { View, Text, TouchableOpacity } from 'react-native';
import { useOnboarding } from '@/features/onboarding/useOnboarding';
import { RegionStep } from '@/features/onboarding/steps';

// ---- Mocks ----
jest.mock('@/store/auth.store', () => ({
  useAuthStore: () => ({ user: { id: 'u1', email: 'a@b.c', name: 'Amira' }, setAuth: jest.fn() }),
}));
jest.mock('@/api/profile', () => ({ updateProfile: jest.fn().mockResolvedValue({}) }));
jest.mock('@/api/packs', () => ({
  getActivePack: jest.fn().mockResolvedValue({ id: 'p1', country: 'CA', region: 'lower-mainland', items: [] }),
}));
jest.mock('@/store/profile.store', () => ({ useProfileStore: () => ({ setProfile: jest.fn() }) }));
jest.mock('@/store/settings.store', () => ({ useSettingsStore: () => ({ setLanguage: jest.fn() }) }));
jest.mock('@/store/pack.store', () => ({ usePackStore: () => ({ setPack: jest.fn() }) }));
jest.mock('@/store/timeline.store', () => ({ useTimelineStore: () => ({ setItems: jest.fn(), setLastSyncedAt: jest.fn() }) }));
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
        <TouchableOpacity onPress={o.next} testID="getStarted" />
      )}
      {o.step === 'region' && (
        <>
          <TouchableOpacity onPress={() => o.setRegion('lower-mainland')} testID="setRegion" />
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
      {o.step === 'language' && (
        <>
          <TouchableOpacity onPress={() => o.setLanguage('en')} testID="setLanguage" />
          <TouchableOpacity onPress={o.next} disabled={!o.canNext} testID="next" />
        </>
      )}
    </View>
  );
}

describe('onboarding hook via harness', () => {
  it('requires region before next and advances through 5 steps', () => {
    const { getByTestId, getByText } = render(<Harness />);
    expect(getByTestId('step').props.children).toBe('welcome');
    expect(getByTestId('canNext').props.children).toBe('true');

    fireEvent.press(getByTestId('getStarted'));
    expect(getByTestId('step').props.children).toBe('region');
    expect(getByTestId('canNext').props.children).toBe('false');

    fireEvent.press(getByTestId('setRegion'));
    expect(getByTestId('canNext').props.children).toBe('true');
    fireEvent.press(getByTestId('next'));
    expect(getByText('status')).toBeTruthy();

    fireEvent.press(getByTestId('setStatus'));
    fireEvent.press(getByTestId('next'));
    expect(getByText('arrival')).toBeTruthy();

    fireEvent.press(getByTestId('setArrivalBad'));
    expect(getByTestId('canNext').props.children).toBe('false');
    fireEvent.press(getByTestId('setArrivalGood'));
    expect(getByTestId('canNext').props.children).toBe('true');
    fireEvent.press(getByTestId('next'));
    expect(getByText('permit')).toBeTruthy();

    fireEvent.press(getByTestId('setPermit'));
    fireEvent.press(getByTestId('next'));
    expect(getByText('language')).toBeTruthy();

    fireEvent.press(getByTestId('setLanguage'));
    fireEvent.press(getByTestId('next'));
    expect(getByText('language')).toBeTruthy();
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
