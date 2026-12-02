import { useState, useEffect } from 'react';
import NetInfo from '@react-native-community/netinfo';

export function useNetwork() {
  const [online, setOnline] = useState<boolean>(true);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setOnline(state.isConnected ?? true);
    });
    NetInfo.fetch().then((state) => setOnline(state.isConnected ?? true));
    return () => unsubscribe();
  }, []);

  return { online };
}
