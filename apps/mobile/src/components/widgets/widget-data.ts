import type { TimelineEntry } from '../../store/timeline.store';

export interface WidgetTimelineItem {
  title: string;
  dueDate: string;
}

export interface WidgetTimelineProps {
  overdueCount: number;
  nextTitle: string;
  nextDueDate: string;
  upcoming: WidgetTimelineItem[];
  done: number;
  total: number;
  progress: number;
}

const EMPTY_PROPS: WidgetTimelineProps = {
  overdueCount: 0,
  nextTitle: 'No upcoming items',
  nextDueDate: '',
  upcoming: [],
  done: 0,
  total: 0,
  progress: 0,
};

function dayStart(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function dueTime(dueDate: string): number {
  const parsed = new Date(dueDate);
  return Number.isNaN(parsed.getTime()) ? Number.MAX_SAFE_INTEGER : dayStart(parsed);
}

function formatDueDate(dueDate: string, locale: string): string {
  const parsed = new Date(dueDate);
  if (Number.isNaN(parsed.getTime())) return '';

  return new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' }).format(parsed);
}

export function buildWidgetTimelineProps(
  items: TimelineEntry[],
  now = new Date(),
  locale = 'en-CA',
): WidgetTimelineProps {
  const activeItems = items
    .filter((item) => item.status !== 'completed')
    .slice()
    .sort((left, right) => dueTime(left.dueDate) - dueTime(right.dueDate));
  const today = dayStart(now);
  const upcomingItems = activeItems.filter((item) => dueTime(item.dueDate) >= today);
  const done = items.filter((item) => item.status === 'completed').length;
  const next = activeItems[0];

  return {
    overdueCount: activeItems.filter((item) => dueTime(item.dueDate) < today).length,
    nextTitle: next?.title ?? 'No upcoming items',
    nextDueDate: next?.dueDate ? formatDueDate(next.dueDate, locale) : '',
    upcoming: upcomingItems.slice(0, 3).map((item) => ({
      title: item.title,
      dueDate: item.dueDate ? formatDueDate(item.dueDate, locale) : '',
    })),
    done,
    total: items.length,
    progress: items.length === 0 ? 0 : done / items.length,
  };
}

export { EMPTY_PROPS };
