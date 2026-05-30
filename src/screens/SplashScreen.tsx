import React, { useEffect } from 'react';
import { View, Image, Animated } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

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
        const token = await AsyncStorage.getItem('access_token');
        
        if (token) {
          // User is already logged in
          navigation.replace('MainTabs');
        } else {
          // User is not logged in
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