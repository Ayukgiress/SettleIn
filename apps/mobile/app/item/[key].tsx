import { View, Text } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

export default function ItemDetailScreen() {
  const { key } = useLocalSearchParams<{ key: string }>();

  return (
    <View>
      <Text>Item: {key}</Text>
    </View>
  );
}