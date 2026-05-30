import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, Image, StyleSheet, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { showAlert } from '../services/alertService';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import apiClient from '../services/apiClient';
import { getSubscriptionStatus } from '../services/couponService';

export default function LoginScreen({ navigation }: any) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const clearStaleAuth = async () => {
      await Promise.all([
        AsyncStorage.removeItem('access_token'),
        AsyncStorage.removeItem('refresh_token'),
        AsyncStorage.removeItem('is_logged_in'),
      ]);
    };
    clearStaleAuth();
  }, []);

  const handleLogin = async () => {
    if (!email || !password) {
      showAlert('Error', 'Please fill all fields');
      return;
    }

    setLoading(true);
    try {
      const response = await apiClient.post('login/', { username: email, password });
      const data = response.data || {};
      const token = data.access || data.token;
      const refreshToken = data.refresh;
      const isSubscribed = data.is_subscribed ?? data.user?.is_subscribed ?? data.user?.subscription_active ?? null;

      if (!token) {
        showAlert('Login Failed', 'Unable to receive a valid session token from the server.');
        return;
      }

      await AsyncStorage.setItem('access_token', token);
      if (refreshToken) {
        await AsyncStorage.setItem('refresh_token', refreshToken);
      }
      await AsyncStorage.setItem('is_logged_in', 'true');
      await AsyncStorage.setItem('user_email', data.user?.email || email);
      await AsyncStorage.setItem('user_name', data.user?.username || email.split('@')[0]);
      if (data.user?.id !== undefined && data.user?.id !== null) {
        await AsyncStorage.setItem('user_id', String(data.user.id));
      }
      if (data.user?.first_name) {
        await AsyncStorage.setItem('user_first_name', data.user.first_name);
      }
      if (data.user?.last_name) {
        await AsyncStorage.setItem('user_last_name', data.user.last_name);
      }
      try {
        const statusData = await getSubscriptionStatus();
        await AsyncStorage.setItem('is_subscribed', statusData.is_subscribed ? 'true' : 'false');
        if (statusData.coupon_code) {
          await AsyncStorage.setItem('coupon_code', statusData.coupon_code);
        } else {
          await AsyncStorage.removeItem('coupon_code');
        }
        if (statusData.coupon_valid_till) {
          await AsyncStorage.setItem('coupon_valid_till', statusData.coupon_valid_till);
        } else {
          await AsyncStorage.removeItem('coupon_valid_till');
        }
        if (statusData.subscription_end_date) {
          await AsyncStorage.setItem('subscription_end_date', statusData.subscription_end_date);
        } else {
          await AsyncStorage.removeItem('subscription_end_date');
        }
        await AsyncStorage.setItem('subscription_days_left', String(statusData.subscription_days_left ?? 0));
      } catch {
        if (isSubscribed !== null) {
          await AsyncStorage.setItem('is_subscribed', isSubscribed ? 'true' : 'false');
        } else {
          const currentSub = await AsyncStorage.getItem('is_subscribed');
          if (currentSub === null) {
            await AsyncStorage.setItem('is_subscribed', 'false');
          }
        }
      }
      showAlert('Success', 'Login Successful ✅');
      navigation.reset({
        index: 0,
        routes: [{ name: 'MainTabs' }],
      });
    } catch (error: any) {
      const serverError =
        error.response?.data?.detail ||
        error.response?.data?.error ||
        error.response?.data?.message ||
        'Invalid Credentials ❌';
      showAlert('Login Failed', serverError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView style={styles.keyboardWrap} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <KeyboardAwareScrollView
          style={styles.keyboardWrap}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps='handled'
          keyboardDismissMode='on-drag'
          showsVerticalScrollIndicator={false}
          enableOnAndroid
          extraScrollHeight={64}
          keyboardOpeningTime={0}
          enableAutomaticScroll
          enableResetScrollToCoords={false}
        >
        <View style={styles.heroBlock}>
          <Image source={require('../assets/logo.png')} style={styles.logo} />
          <Text style={styles.brand}>Learnetix</Text>
          <Text style={styles.tagline}>Login to continue your course library and video lessons.</Text>
        </View>

        <View style={styles.infoBanner}>
          <Text style={styles.infoIcon}>💡</Text>
          <View style={styles.infoTextWrapper}>
            <Text style={styles.infoTitle}>Pro tip</Text>
            <Text style={styles.infoSubtitle}>Use the email you registered with to keep your progress synced.</Text>
          </View>
        </View>

        <View style={styles.authCard}>
          <Text style={styles.cardTitle}>Welcome back</Text>
          <Text style={styles.cardSubtitle}>Enter your email ID and password to resume learning.</Text>

          <View style={styles.formGroup}>
            <Text style={styles.inputLabel}>Email ID</Text>
            <TextInput
              placeholder='name@example.com'
              placeholderTextColor='#9CA3AF'
              value={email}
              onChangeText={setEmail}
              style={styles.input}
              autoCapitalize='none'
              keyboardType='email-address'
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.inputLabel}>Password</Text>
            <TextInput
              placeholder='Enter your password'
              placeholderTextColor='#9CA3AF'
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              style={styles.input}
            />
          </View>

          <TouchableOpacity style={styles.forgotBtn} onPress={() => navigation.navigate('ForgotPassword')}>
            <Text style={styles.forgotBtnText}>Forgot password?</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.loginBtn} onPress={handleLogin} disabled={loading}>
            <Text style={styles.loginBtnText}>{loading ? 'Signing in...' : 'Sign in'}</Text>
          </TouchableOpacity>

        </View>

          <View style={styles.footerContainer}>
            <Text style={styles.footerText}>New to Learnetix?</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Register')}>
              <Text style={styles.footerLink}>Create an account</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAwareScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  keyboardWrap: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingHorizontal: 20, paddingVertical: 24, paddingBottom: 80 },
  heroBlock: { alignItems: 'center', marginBottom: 30 },
  logo: { width: 70, height: 70, borderRadius: 18, marginBottom: 18, backgroundColor: '#E5E7EB' },
  brand: { fontSize: 32, fontWeight: '900', color: '#111827', marginBottom: 8 },
  tagline: { color: '#6B7280', fontSize: 15, textAlign: 'center', lineHeight: 22, maxWidth: 300 },
  authCard: { backgroundColor: '#ffffff', borderRadius: 28, padding: 24, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 24, shadowOffset: { width: 0, height: 10 }, elevation: 8 },
  cardTitle: { fontSize: 26, fontWeight: '800', color: '#111827', marginBottom: 6 },
  cardSubtitle: { fontSize: 15, color: '#6B7280', marginBottom: 8, lineHeight: 22 },
  helpText: { fontSize: 13, color: '#475569', marginBottom: 20 },
  infoBanner: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: '#EFF6FF', borderRadius: 20, padding: 16, marginBottom: 20 },
  infoIcon: { fontSize: 22, marginRight: 12 },
  infoTextWrapper: { flex: 1 },
  infoTitle: { color: '#1D4ED8', fontWeight: '800', fontSize: 14, marginBottom: 4 },
  infoSubtitle: { color: '#475569', fontSize: 13, lineHeight: 18 },
  formGroup: { marginBottom: 18 },
  inputLabel: { fontSize: 13, color: '#4B5563', marginBottom: 8, fontWeight: '700' },
  input: { backgroundColor: '#F3F4F6', color: '#111827', borderRadius: 16, paddingVertical: 16, paddingHorizontal: 18, fontSize: 15 },
  forgotBtn: { alignSelf: 'flex-end', marginTop: -4, marginBottom: 14 },
  forgotBtnText: { color: '#7C5DFA', fontSize: 13, fontWeight: '700' },
  loginBtn: { backgroundColor: '#7C5DFA', paddingVertical: 16, borderRadius: 16, alignItems: 'center', marginTop: 4 },
  loginBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  registerPrompt: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 20 },
  footerContainer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingVertical: 12, borderTopWidth: 0, backgroundColor: 'transparent' },
  footerText: { color: '#6B7280', fontSize: 14 },
  footerLink: { color: '#7C5DFA', fontSize: 14, marginLeft: 6, fontWeight: '700' },
});
