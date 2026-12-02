import { View, Text } from 'react-native';

interface ErrorStateProps {
  message: string;
}

export function ErrorState({ message }: ErrorStateProps) {
  return (
    <View>
      <Text>{message}</Text>
    </View>
  );
}