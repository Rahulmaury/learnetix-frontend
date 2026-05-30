import React, { useEffect } from 'react';
import { View, Image, Animated } from 'react-native';
import { clearAuthSession, restoreSessionFromRefreshToken } from '../services/authService';

export default function SplashScreen({ navigation }: any) {
  const scale = new Animated.Value(0.5);

  useEffect(() => {
    // 🔥 Animation
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
    }).start();

    // ⏳ Check if user is already logged in
    const timeout = setTimeout(async () => {
      try {
        const hasValidSession = await restoreSessionFromRefreshToken();

        if (hasValidSession) {
          navigation.replace('MainTabs');
        } else {
          await clearAuthSession();
          navigation.replace('Login');
        }
      } catch {
        navigation.replace('Login');
      }
    }, 2000);

    return () => clearTimeout(timeout);
  }, []);

  return (
    <View style={{
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: '#000'
    }}>
      <Animated.Image
        source={require('../assets/logo.png')}
        style={{
          width: 150,
          height: 150,
          transform: [{ scale }]
        }}
      />
    </View>
  );
}