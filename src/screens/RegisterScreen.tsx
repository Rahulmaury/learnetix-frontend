import React, { useState } from 'react';
import { View, Text, TextInput, Image, StyleSheet, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { showAlert } from '../services/alertService';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import apiClient from '../services/apiClient';

export default function RegisterScreen({ navigation }: any) {
  const MIN_PASSWORD_LENGTH = 8;
  const [username, setUsername] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const handleRegister = async () => {
    if (!username || !firstName || !lastName || !email || !mobile || !password || !confirmPassword) {
      showAlert('All fields required', 'Please fill all required fields.');
      return;
    }

    if (password !== confirmPassword) {
      showAlert('Passwords do not match', 'Please ensure both password fields match.');
      return;
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
      showAlert('Weak password', `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`);
      return;
    }

    try {
      const response = await apiClient.post('register/', {
        username,
        first_name: firstName,
        last_name: lastName,
        email,
        mobile,
        password,
      });
      if (response.status >= 200 && response.status < 300) {
        // Save user info to AsyncStorage for later use
        await AsyncStorage.setItem('user_first_name', firstName);
        await AsyncStorage.setItem('user_last_name', lastName);
        
        const warning = response.data?.warning;
        const message = response.data?.message || 'Registration successful. You can now sign in.';
        showAlert(warning ? 'Account created' : 'Success 🎉', warning ? `${message}\n\n${warning}` : message);
        navigation.navigate('Login');
      } else {
        showAlert('Error', 'Registration failed. Please try again.');
      }
    } catch (error: any) {
      showAlert(
        'Error',
        error.response?.data?.message || error.response?.data?.detail || 'Server error during registration.'
      );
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
          <Text style={styles.heroTitle}>Create your account</Text>
          <Text style={styles.heroSubtitle}>Join Learnetix to access premium AI courses, quizzes, and course progress tracking.</Text>
        </View>

        <View style={styles.infoBanner}>
          <Text style={styles.infoIcon}>✨</Text>
          <View style={styles.infoTextWrapper}>
            <Text style={styles.infoTitle}>Welcome offer</Text>
            <Text style={styles.infoSubtitle}>Add your mobile number to receive course updates, reminders, and exclusive discounts.</Text>
          </View>
        </View>

        <View style={styles.authCard}>
          <View style={styles.infoBadge}>
            <Text style={styles.badgeText}>Free trial available</Text>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Username</Text>
            <TextInput
              placeholder="Choose a username"
              placeholderTextColor="#9CA3AF"
              value={username}
              onChangeText={setUsername}
              style={styles.input}
              autoCapitalize="none"
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>First name</Text>
            <TextInput
              placeholder="Enter first name"
              placeholderTextColor="#9CA3AF"
              value={firstName}
              onChangeText={setFirstName}
              style={styles.input}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Last name</Text>
            <TextInput
              placeholder="Enter last name"
              placeholderTextColor="#9CA3AF"
              value={lastName}
              onChangeText={setLastName}
              style={styles.input}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Email ID</Text>
            <TextInput
              placeholder="name@example.com"
              placeholderTextColor="#9CA3AF"
              value={email}
              onChangeText={setEmail}
              style={styles.input}
              autoCapitalize="none"
              keyboardType="email-address"
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Mobile number</Text>
            <TextInput
              placeholder="+91 98765 43210"
              placeholderTextColor="#9CA3AF"
              value={mobile}
              onChangeText={setMobile}
              style={styles.input}
              keyboardType="phone-pad"
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Password</Text>
            <TextInput
              placeholder="Create a secure password"
              placeholderTextColor="#9CA3AF"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              style={styles.input}
            />
            <Text style={styles.passwordHint}>Password must be at least {MIN_PASSWORD_LENGTH} characters long.</Text>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Confirm password</Text>
            <TextInput
              placeholder="Re-enter password"
              placeholderTextColor="#9CA3AF"
              secureTextEntry
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              style={styles.input}
            />
          </View>

          <TouchableOpacity style={styles.registerBtn} onPress={handleRegister}>
            <Text style={styles.registerBtnText}>Create account</Text>
          </TouchableOpacity>
        </View>

          <View style={styles.footerContainer}>
            <Text style={styles.footerText}>Already signed up?</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Login')}>
              <Text style={styles.footerLink}>Login here</Text>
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
  scrollContent: { flexGrow: 1, padding: 20, paddingBottom: 80 },
  heroBlock: { alignItems: 'center', marginBottom: 24 },
  logo: { width: 68, height: 68, borderRadius: 18, marginBottom: 18, backgroundColor: '#E5E7EB' },
  heroTitle: { fontSize: 28, fontWeight: '800', color: '#111827', textAlign: 'center', marginBottom: 10 },
  heroSubtitle: { fontSize: 15, color: '#6B7280', textAlign: 'center', lineHeight: 22, maxWidth: 320 },
  authCard: { backgroundColor: '#FFFFFF', borderRadius: 28, padding: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.08, shadowRadius: 24, elevation: 8 },
  infoBanner: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: '#ECFDF5', borderRadius: 20, padding: 16, marginBottom: 20 },
  infoIcon: { fontSize: 22, marginRight: 12 },
  infoTextWrapper: { flex: 1 },
  infoTitle: { color: '#059669', fontWeight: '800', fontSize: 14, marginBottom: 4 },
  infoSubtitle: { color: '#475569', fontSize: 13, lineHeight: 18 },
  infoBadge: { alignSelf: 'flex-start', backgroundColor: '#EEF2FF', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, marginBottom: 20 },
  badgeText: { color: '#4338CA', fontWeight: '700', fontSize: 13 },
  fieldGroup: { marginBottom: 16 },
  fieldLabel: { fontSize: 13, color: '#4B5563', marginBottom: 8, fontWeight: '700' },
  input: { backgroundColor: '#F3F4F6', color: '#111827', borderRadius: 16, paddingVertical: 16, paddingHorizontal: 18, fontSize: 15 },
  passwordHint: { color: '#64748b', fontSize: 12, marginTop: 6, lineHeight: 16 },
  registerBtn: { backgroundColor: '#7C5DFA', paddingVertical: 16, borderRadius: 16, alignItems: 'center', marginTop: 8 },
  registerBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  footerRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 22 },
  footerContainer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingVertical: 12 },
  footerText: { color: '#6B7280', fontSize: 14 },
  footerLink: { color: '#7C5DFA', fontSize: 14, marginLeft: 6, fontWeight: '700' },
});