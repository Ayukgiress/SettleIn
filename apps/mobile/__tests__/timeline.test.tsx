import { render } from '@testing-library/react-native';
import { View, Text } from 'react-native';
import { useTimeline } from '@/hooks/useTimeline';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
  getAllKeys: jest.fn(),
}));
jest.mock('@/store/timeline.store', () => ({
  useTimelineStore: jest.fn((selector) => selector ? selector({ items: [] }) : { items: [] }),
}));
jest.mock('@/hooks/useSync', () => ({ useSync: () => ({ pending: 0, sync: jest.fn() }) }));
jest.mock('@/lib/notifications', () => ({ scheduleReminders: jest.fn(), cancelAllNotifications: jest.fn() }));
jest.mock('@/lib/dates', () => ({
  startOfDay: (d: Date) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; },
  daysBetween: (a: Date, b: Date) => Math.ceil((new Date(b).setHours(0,0,0,0) - new Date(a).setHours(0,0,0,0)) / 86400000),
}));

function Harness({ items }: { items: any[] }) {
  const store = require('@/store/timeline.store').useTimelineStore;
  store.mockImplementation((selector: (s: { items: any[] }) => any) => selector ? selector({ items }) : { items });
  const g = useTimeline();
  return (
    <View>
      <Text testID="total">{String(g.total)}</Text>
      <Text testID="done">{String(g.done)}</Text>
      <Text testID="overdue">{String(g.groups.overdue.length)}</Text>
      <Text testID="dueSoon">{String(g.groups.dueSoon.length)}</Text>
      <Text testID="upcoming">{String(g.groups.upcoming.length)}</Text>
      <Text testID="doneCount">{String(g.groups.done.length)}</Text>
    </View>
  );
}

describe('useTimeline grouping', () => {
  it('groups items into overdue / dueSoon / upcoming / done', () => {
    const today = new Date();
    const past = new Date(today); past.setDate(today.getDate() - 2);
    const soon = new Date(today); soon.setDate(today.getDate() + 3);
    const later = new Date(today); later.setDate(today.getDate() + 20);

    const items = [
      { key: 'a', dueDate: past.toISOString(), status: 'pending' },
      { key: 'b', dueDate: soon.toISOString(), status: 'pending' },
      { key: 'c', dueDate: later.toISOString(), status: 'pending' },
      { key: 'd', dueDate: past.toISOString(), status: 'completed' },
    ];

    const { getByTestId } = render(<Harness items={items} />);
    expect(getByTestId('total').props.children).toBe('4');
    expect(getByTestId('done').props.children).toBe('1');
    expect(getByTestId('overdue').props.children).toBe('1');
    expect(getByTestId('dueSoon').props.children).toBe('1');
    expect(getByTestId('upcoming').props.children).toBe('1');
    expect(getByTestId('doneCount').props.children).toBe('1');
  });

  it('reports zero when no items', () => {
    const { getByTestId } = render(<Harness items={[]} />);
    expect(getByTestId('total').props.children).toBe('0');
    expect(getByTestId('done').props.children).toBe('0');
  });
});
