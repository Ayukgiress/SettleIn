import { View, Text } from 'react-native';

interface StatusBadgeProps {
  status: 'pending' | 'in_progress' | 'completed';
}

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <View>
      <Text>{status}</Text>
    </View>
  );
}