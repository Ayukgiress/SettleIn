import { Column, Row, Text } from '@expo/ui/jetpack-compose';
import { createWidget } from 'expo-widgets';
import { EMPTY_PROPS, type WidgetTimelineProps } from './widget-data';

function WidgetTimeline(props: WidgetTimelineProps) {
  'widget';

  return (
    <Column>
      <Text>{`${props.overdueCount} overdue`}</Text>
      <Text>Next due</Text>
      <Text>{props.nextTitle}</Text>
      {props.nextDueDate ? <Text>{props.nextDueDate}</Text> : null}
      <Row>
        <Text>{`${props.done} of ${props.total} complete`}</Text>
      </Row>
      {props.upcoming.slice(1).map((item, index) => (
        <Row key={`${index}-${item.title}`}>
          <Text>{item.title}</Text>
          <Text>{item.dueDate}</Text>
        </Row>
      ))}
    </Column>
  );
}

export default createWidget('TimelineWidget', WidgetTimeline, EMPTY_PROPS);
