import { View, Text } from 'react-native';

interface ButtonProps {
  title: string;
  onPress: () => void;
}

export function Button({ title, onPress }: ButtonProps) {
  return (
    <View>
      <Text onPress={onPress}>{title}</Text>
    </View>
  );
}