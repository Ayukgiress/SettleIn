import TimelineWidget from './WidgetTimeline.ios';
import type { WidgetTimelineProps } from './widget-data';

export function updateTimelineWidgets(props: WidgetTimelineProps): void {
  TimelineWidget.updateSnapshot(props);
  TimelineWidget.reload();
}
