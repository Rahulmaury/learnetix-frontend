import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, Alert, Image, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { showAlert } from '../services/alertService';
import { resetPassword } from '../services/authService';

export default function ResetPasswordScreen({ navigation, route }: any) {
  const MIN_PASSWORD_LENGTH = 8;
  const [uid, setUid] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const params = route?.params || {};
    if (params?.uid) {
      setUid(String(params.uid));
    }
    if (params?.token) {
      setToken(String(params.token));
    }
  }, [route?.params]);

  const handleResetPassword = async () => {
    if (!uid || !token || !newPassword || !confirmPassword) {
      showAlert('Missing details', 'Please fill uid, token, and both password fields.');
      return;
    }

    if (newPassword !== confirmPassword) {
      showAlert('Password mismatch', 'New password and confirm password must match.');
      return;
    }

    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      showAlert('Weak password', `New password must be at least ${MIN_PASSWORD_LENGTH} characters long.`);
      return;
    }

    setLoading(true);
    try {
      const response = await resetPassword(uid.trim(), token.trim(), newPassword);
      showAlert('Password updated', response?.message || 'Your password has been updated successfully.');
      navigation.navigate('Login');
    } catch (error: any) {
      const serverError =
        error.response?.data?.detail ||
        error.response?.data?.error ||
        error.response?.data?.message ||
        'Unable to update password right now.';
      showAlert('Reset failed', serverError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.heroBlock}>
          <Image source={require('../assets/logo.png')} style={styles.logo} />
          <Text style={styles.brand}>Learnetix</Text>
          <Text style={styles.title}>Set a new password</Text>
          <Text style={styles.subtitle}>Paste the uid and token from your reset link, then choose a new password.</Text>
        </View>

        <View style={styles.infoBanner}>
          <Text style={styles.infoIcon}>🔐</Text>
          <View style={styles.infoTextWrapper}>
            <Text style={styles.infoTitle}>Complete reset</Text>
            <Text style={styles.infoSubtitle}>This screen matches the app theme so the password reset flow feels consistent.</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>UID</Text>
          <TextInput
            placeholder="uid from reset link"
            placeholderTextColor="#9CA3AF"
            value={uid}
            onChangeText={setUid}
            style={styles.input}
            autoCapitalize="none"
          />

          <Text style={styles.label}>Token</Text>
          <TextInput
            placeholder="token from reset link"
            placeholderTextColor="#9CA3AF"
            value={token}
            onChangeText={setToken}
            style={styles.input}
            autoCapitalize="none"
            autoCorrect={false}
          />

          <Text style={styles.label}>New Password</Text>
          <TextInput
            placeholder="Enter new password"
            placeholderTextColor="#9CA3AF"
            secureTextEntry
            value={newPassword}
            onChangeText={setNewPassword}
            style={styles.input}
          />
          <Text style={styles.passwordHint}>Password must be at least {MIN_PASSWORD_LENGTH} characters long.</Text>

          <Text style={styles.label}>Confirm Password</Text>
          <TextInput
            placeholder="Confirm new password"
            placeholderTextColor="#9CA3AF"
            secureTextEntry
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            style={styles.input}
          />

          <TouchableOpacity style={styles.primaryBtn} onPress={handleResetPassword} disabled={loading}>
            <Text style={styles.primaryBtnText}>{loading ? 'Updating...' : 'Update password'}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.linkBtn} onPress={() => navigation.navigate('ForgotPassword')}>
            <Text style={styles.linkText}>Request a new reset link</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  scrollContent: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 20, paddingVertical: 24, paddingBottom: 36 },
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
  input: { backgroundColor: '#F3F4F6', color: '#111827', borderRadius: 16, paddingVertical: 16, paddingHorizontal: 18, fontSize: 15, marginBottom: 18 },
  passwordHint: { color: '#64748b', fontSize: 12, marginTop: -10, marginBottom: 12, lineHeight: 16 },
  primaryBtn: { backgroundColor: '#7C5DFA', paddingVertical: 16, borderRadius: 16, alignItems: 'center' },
  primaryBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  linkBtn: { alignItems: 'center', marginTop: 16 },
  linkText: { color: '#7C5DFA', fontSize: 14, fontWeight: '700' },
});