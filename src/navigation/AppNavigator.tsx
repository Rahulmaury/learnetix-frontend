import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet, Platform, TouchableOpacity, SafeAreaView } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import LoginScreen from '../screens/LoginScreen';
import HomeScreen from '../screens/HomeScreen';
import RegisterScreen from '../screens/RegisterScreen';
import ForgotPasswordScreen from '../screens/ForgotPasswordScreen';
import ResetPasswordScreen from '../screens/ResetPasswordScreen';
import SubscriptionScreen from '../screens/SubscriptionScreen';
import SplashScreen from '../screens/SplashScreen';
import VideoPlayerScreen from '../screens/VideoPlayerScreen';
import VideoScreen from '../screens/VideoScreen';
import MCQScreen from '../screens/MCQScreen';
import AccountScreen from '../screens/AccountScreen';
import EditProfileScreen from '../screens/EditProfileScreen';
import AIChatScreen from '../screens/AIChatScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const TabIcon = ({ 
  name, 
  focused, 
  size 
}: { 
  name: string; 
  focused: boolean; 
  size: number;
}) => {
  const iconMap: { [key: string]: string } = {
    Home: focused ? '🏠' : '🏡',
    Video: focused ? '📹' : '📸',
    MCQ: focused ? '📚' : '📖',
    AI: focused ? '🤖' : '💬',
    Account: focused ? '👤' : '👥',
  };

  return (
    <View style={styles.tabIcon}>
      <Text style={{ fontSize: size }}>{iconMap[name] || name}</Text>
    </View>
  );
};

const HomeTabs = () => {
  const HomeStack = createNativeStackNavigator();
  const insets = useSafeAreaInsets();

  const AITab = ({ navigation }: any) => {
    const [isSubscribed, setIsSubscribed] = useState<boolean | null>(null);

    useEffect(() => {
      const load = async () => {
        try {
          const val = await AsyncStorage.getItem('is_subscribed');
          setIsSubscribed(val === 'true');
        } catch (e) {
          setIsSubscribed(false);
        }
      };
      void load();
    }, []);

    if (isSubscribed === null) {
      return (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Text>Checking subscription…</Text>
        </View>
      );
    }

    if (isSubscribed) {
      return <AIChatScreen />;
    }

    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }}>
          <Text style={{ fontSize: 18, fontWeight: '700', marginBottom: 12 }}>Locked</Text>
          <Text style={{ color: '#64748b', textAlign: 'center', marginBottom: 20 }}>
            AI chat is available after applying a coupon or subscribing.
          </Text>
          <TouchableOpacity
            style={{ backgroundColor: '#7c3aed', paddingVertical: 12, paddingHorizontal: 20, borderRadius: 8 }}
            onPress={() => navigation?.navigate('MainTabs', { screen: 'Home', params: { screen: 'Subscription' } })}
          >
            <Text style={{ color: '#fff', fontWeight: '700' }}>Go to Subscription</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  };

  const HomeStackScreen = () => (
    <HomeStack.Navigator screenOptions={{ headerShown: false }}>
      <HomeStack.Screen name="Home" component={HomeScreen} />
      <HomeStack.Screen name="Subscription" component={SubscriptionScreen} />
    </HomeStack.Navigator>
  );

  const dynamicTabBarStyle = {
    ...styles.tabBar,
    height: 65+insets.bottom,
    paddingBottom: Math.max(insets.bottom,10),
    paddingTop:5,
  };

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: dynamicTabBarStyle,
        tabBarActiveTintColor: '#7c3aed',
        tabBarInactiveTintColor: '#94a3b8',
        tabBarLabelStyle: styles.tabBarLabel,
        tabBarIcon: ({ focused, color, size }) => (
          <TabIcon name={route.name} focused={focused} size={24} />
        ),
      })}
    >
      <Tab.Screen
        name="Home"
        component={HomeStackScreen}
        options={{
          title: 'Home',
        }}
      />
      <Tab.Screen
        name="Video"
        component={VideoScreen}
        options={{
          title: 'Videos',
        }}
      />
      <Tab.Screen
        name="MCQ"
        component={MCQScreen}
        options={{
          title: 'MCQ',
        }}
      />
      <Tab.Screen
        name="AI"
        component={AITab}
        options={{
          title: 'AI',
        }}
      />
      <Tab.Screen
        name="Account"
        component={AccountScreen}
        options={{
          title: 'Account',
        }}
      />
    </Tab.Navigator>
  );
};

export default function AppNavigator() {
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    checkLoginStatus();
  }, []);

  const checkLoginStatus = async () => {
    try {
      const token = await AsyncStorage.getItem('access_token');
      setIsLoggedIn(!!token);
    } catch (error) {
      console.error('Error checking login status:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Splash" component={SplashScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{ headerShown: false }}
        initialRouteName={isLoggedIn ? 'MainTabs' : 'Splash'}
      >
        {/* Register main tab navigator */}
        <Stack.Screen name="MainTabs" component={HomeTabs} />
        <Stack.Screen name="VideoPlayer" component={VideoPlayerScreen} />
        <Stack.Screen name="EditProfile" component={EditProfileScreen} />

        <Stack.Screen name="Splash" component={SplashScreen} />
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Register" component={RegisterScreen} />
        <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
        <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: '#fff',
    borderTopColor: '#e2e8f0',
    borderTopWidth: 1,
    paddingTop: 8,
    paddingBottom: 12,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  tabBarLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  tabIcon: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 36,
    height: 36,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#F8FAFC',
  },
  subscribeBtn: {
    backgroundColor: '#7C5DFA',
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 12,
  },
  subscribeBtnText: {
    color: '#ffffff',
    fontWeight: '800',
  },
});