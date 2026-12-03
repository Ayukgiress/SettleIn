import { Tabs } from 'expo-router';
import { AnimatedTabBar } from '../../src/components/AnimatedTabBar';

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props: any) => <AnimatedTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarStyle: { display: 'none' },
      }}
    >
      <Tabs.Screen name="index"     options={{ title: 'Timeline'  }} />
      <Tabs.Screen name="calendar"  options={{ title: 'Calendar'  }} />
      <Tabs.Screen name="chat"      options={{ title: 'Ask'       }} />
      <Tabs.Screen name="community" options={{ title: 'Community' }} />
      <Tabs.Screen name="settings"  options={{ title: 'Me'        }} />
    </Tabs>
  );
}
