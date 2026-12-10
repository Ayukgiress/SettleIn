import { Tabs } from 'expo-router';
import { AnimatedTabBar } from '../../src/components/AnimatedTabBar';

const isMockLLM = process.env.EXPO_PUBLIC_LLM_PROVIDER === 'mock';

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
      <Tabs.Screen name="chat"      options={{ title: 'Ask', href: isMockLLM ? null : undefined }} />
      <Tabs.Screen name="settings"  options={{ title: 'Me'        }} />
      <Tabs.Screen name="calendar"  options={{ title: 'Calendar',  href: null }} />
      <Tabs.Screen name="community" options={{ title: 'Community', href: null }} />
      <Tabs.Screen name="documents" options={{ title: 'Documents', href: null }} />
      <Tabs.Screen name="offices"   options={{ title: 'Offices',   href: null }} />
    </Tabs>
  );
}
