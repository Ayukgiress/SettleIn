import { buildWidgetTimelineProps } from '../src/components/widgets/widget-data';
import type { TimelineEntry } from '../src/store/timeline.store';

const item = (overrides: Partial<TimelineEntry>): TimelineEntry => ({
  key: 'item',
  title: 'Timeline item',
  description: '',
  category: '',
  priority: 'medium',
  status: 'pending',
  dueDate: '2026-12-03T12:00:00.000Z',
  dayOffset: 0,
  ...overrides,
});

describe('buildWidgetTimelineProps', () => {
  it('summarizes overdue, next due, upcoming items, and completion progress', () => {
    const props = buildWidgetTimelineProps(
      [
        item({ key: 'overdue', title: 'Overdue task', dueDate: '2026-12-02' }),
        item({ key: 'later', title: 'Later task', dueDate: '2026-12-05' }),
        item({ key: 'soon', title: 'Soon task', dueDate: '2026-12-04' }),
        item({ key: 'done', title: 'Finished', status: 'completed' }),
      ],
      new Date('2026-12-03T12:00:00.000Z'),
      'en-CA',
    );

    expect(props.overdueCount).toBe(1);
    expect(props.nextTitle).toBe('Overdue task');
    expect(props.upcoming.map((entry) => entry.title)).toEqual(['Soon task', 'Later task']);
    expect(props.done).toBe(1);
    expect(props.total).toBe(4);
    expect(props.progress).toBe(0.25);
  });

  it('handles an empty timeline without a non-finite progress value', () => {
    const props = buildWidgetTimelineProps([], new Date('2026-12-03T12:00:00.000Z'));

    expect(props.nextTitle).toBe('No upcoming items');
    expect(props.progress).toBe(0);
  });
});
