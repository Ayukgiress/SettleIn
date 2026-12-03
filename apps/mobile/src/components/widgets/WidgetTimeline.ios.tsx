import { Gauge, HStack, Text, VStack } from '@expo/ui/swift-ui';
import { containerBackground, font, gaugeStyle, widgetURL } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import { EMPTY_PROPS, type WidgetTimelineProps } from './widget-data';

function WidgetTimeline(props: WidgetTimelineProps, environment: WidgetEnvironment) {
  'widget';

  const family = environment.widgetFamily;
  const background = containerBackground('#FFFFFF', 'widget');
  const deepLink = widgetURL('settlein:///');

  if (family === 'accessoryCircular') {
    return (
      <VStack modifiers={[background, deepLink]}>
        <Gauge value={props.progress} modifiers={[gaugeStyle('circularCapacity')]}>
          <Text>{`${props.done}/${props.total}`}</Text>
        </Gauge>
      </VStack>
    );
  }

  if (family === 'accessoryInline') {
    return (
      <Text modifiers={[deepLink]}>{`${props.done} of ${props.total} complete`}</Text>
    );
  }

  if (family === 'accessoryRectangular') {
    return (
      <VStack modifiers={[background, deepLink]}>
        <Text modifiers={[font({ weight: 'bold' })]}>{`${props.overdueCount} overdue`}</Text>
        <Text>{props.nextTitle}</Text>
      </VStack>
    );
  }

  if (family === 'systemMedium' || family === 'systemLarge' || family === 'systemExtraLarge') {
    return (
      <VStack modifiers={[background, deepLink]}>
        <Text modifiers={[font({ weight: 'bold', size: 15 })]}>Upcoming</Text>
        {props.upcoming.length === 0 ? (
          <Text>No upcoming items</Text>
        ) : props.upcoming.map((item, index) => (
          <HStack key={`${index}-${item.title}`}>
            <Text>{item.title}</Text>
            <Text>{item.dueDate}</Text>
          </HStack>
        ))}
        <Text>{`${props.done} of ${props.total} complete`}</Text>
      </VStack>
    );
  }

  return (
    <VStack modifiers={[background, deepLink]}>
      <Text modifiers={[font({ weight: 'bold', size: 14 })]}>{`${props.overdueCount} overdue`}</Text>
      <Text modifiers={[font({ size: 11 })]}>Next due</Text>
      <Text>{props.nextTitle}</Text>
      <Text>{props.nextDueDate}</Text>
    </VStack>
  );
}

export default createWidget('TimelineWidget', WidgetTimeline, EMPTY_PROPS);
