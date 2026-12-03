import { View } from 'react-native';
import { useRouter } from 'expo-router';
import ItemDetail from '@/features/item-detail/ItemDetail';
import { StandaloneAnimatedTabBar } from '@/components/AnimatedTabBar';

export default function ItemDetailScreen() {
  const router = useRouter();

  return (
    <View style={{ flex: 1 }}>
      <ItemDetail />
      <StandaloneAnimatedTabBar
        activeTab="index"
        onNavigate={(tab) => {
          if (tab === 'index') router.replace('/(tabs)');
          else router.replace(`/(tabs)/${tab}`);
        }}
      />
    </View>
  );
}
