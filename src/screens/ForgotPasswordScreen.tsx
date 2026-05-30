import React, { useState } from 'react';
import { View, Text, TextInput, Image, StyleSheet, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { showAlert } from '../services/alertService';
import { SafeAreaView } from 'react-native-safe-area-context';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { requestPasswordReset } from '../services/authService';

export default function ForgotPasswordScreen({ navigation }: any) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequestReset = async () => {
    if (!email) {
      showAlert('Email required', 'Please enter your registered email address.');
      return;
    }

    setLoading(true);
    try {
      const response = await requestPasswordReset(email.trim());
      showAlert('Reset request submitted', response?.message || 'If your account exists, a reset message has been triggered for that address.');
    } catch (error: any) {
      const serverError =
        error.response?.data?.detail ||
        error.response?.data?.error ||
        error.response?.data?.message ||
        'Unable to request password reset right now.';
      showAlert('Request failed', serverError);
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
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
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
          <Text style={styles.title}>Recover your account</Text>
          <Text style={styles.subtitle}>Send a reset request to your registered email address if you need to reset your password.</Text>
        </View>

        <View style={styles.infoBanner}>
          <Text style={styles.infoIcon}>🔒</Text>
          <View style={styles.infoTextWrapper}>
            <Text style={styles.infoTitle}>Secure reset</Text>
            <Text style={styles.infoSubtitle}>Use the email linked to your account. We’ll keep the flow simple and consistent with the app.</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Registered email</Text>
          <Text style={styles.optionText}>We’ll trigger the password reset request for your registered email address.</Text>

          <TextInput
            placeholder="name@example.com"
            placeholderTextColor="#9CA3AF"
            value={email}
            onChangeText={setEmail}
            style={styles.input}
            autoCapitalize="none"
            keyboardType="email-address"
          />

          <TouchableOpacity style={styles.primaryBtn} onPress={handleRequestReset} disabled={loading}>
            <Text style={styles.primaryBtnText}>{loading ? 'Sending...' : 'Send reset message'}</Text>
          </TouchableOpacity>

          <View style={styles.divider} />
        </View>
          <View style={styles.footerContainer}>
            <TouchableOpacity style={styles.linkBtn} onPress={() => navigation.navigate('Login')}>
              <Text style={styles.linkText}>Back to login</Text>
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
  heroBlock: { alignItems: 'center', marginBottom: 20 },
  logo: { width: 68, height: 68, borderRadius: 18, marginBottom: 18, backgroundColor: '#E5E7EB' },
  brand: { fontSize: 18, fontWeight: '900', letterSpacing: 1.5, color: '#7C5DFA', marginBottom: 8 },
  title: { fontSize: 28, fontWeight: '800', color: '#111827', textAlign: 'center', marginBottom: 10 },
  subtitle: { fontSize: 15, color: '#6B7280', textAlign: 'center', lineHeight: 22, maxWidth: 320 },
  infoBanner: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: '#EFF6FF', borderRadius: 20, padding: 16, marginBottom: 18 },
  infoIcon: { fontSize: 22, marginRight: 12 },
  infoTextWrapper: { flex: 1 },
  infoTitle: { color: '#1D4ED8', fontWeight: '800', fontSize: 14, marginBottom: 4 },
  infoSubtitle: { color: '#475569', fontSize: 13, lineHeight: 18 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 28, padding: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.08, shadowRadius: 24, elevation: 8 },
  label: { fontSize: 13, color: '#4B5563', marginBottom: 8, fontWeight: '700' },
  optionText: { fontSize: 13, color: '#6B7280', lineHeight: 19, marginBottom: 14 },
  input: { backgroundColor: '#F3F4F6', color: '#111827', borderRadius: 16, paddingVertical: 16, paddingHorizontal: 18, fontSize: 15, marginBottom: 18 },
  primaryBtn: { backgroundColor: '#7C5DFA', paddingVertical: 16, borderRadius: 16, alignItems: 'center' },
  primaryBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  secondaryBtn: { backgroundColor: '#EEF2FF', paddingVertical: 16, borderRadius: 16, alignItems: 'center' },
  secondaryBtnText: { color: '#4338CA', fontSize: 15, fontWeight: '800' },
  divider: { height: 1, backgroundColor: '#E5E7EB', marginVertical: 18 },
  linkBtn: { alignItems: 'center', marginTop: 16 },
  linkText: { color: '#7C5DFA', fontSize: 14, fontWeight: '700' },
  footerContainer: { alignItems: 'center', paddingVertical: 12 },
});