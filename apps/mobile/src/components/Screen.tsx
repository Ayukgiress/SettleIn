import { View } from 'react-native';
import { ReactNode } from 'react';

interface ScreenProps {
  children: ReactNode;
}

export function Screen({ children }: ScreenProps) {
  return <View style={{ flex: 1 }}>{children}</View>;
}