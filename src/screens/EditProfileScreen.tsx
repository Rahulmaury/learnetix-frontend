import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
} from 'react-native';
import { showAlert } from '../services/alertService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { changePassword, getUserProfile, updateUserProfile } from '../services/generalService';

export default function EditProfileScreen({ navigation }: any) {
  const MIN_PASSWORD_LENGTH = 8;
  const [username, setUsername] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [changePasswordEnabled, setChangePasswordEnabled] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const profile = await getUserProfile();
        setUsername(profile?.username || '');
        setFirstName(profile?.first_name || '');
        setLastName(profile?.last_name || '');
        setEmail(profile?.email || '');
        setMobile(profile?.mobile || '');
      } catch {
        const storedUsername = await AsyncStorage.getItem('user_name');
        const storedFirst = await AsyncStorage.getItem('user_first_name');
        const storedLast = await AsyncStorage.getItem('user_last_name');
        const storedEmail = await AsyncStorage.getItem('user_email');
        const storedMobile = await AsyncStorage.getItem('user_mobile');
        setUsername(storedUsername || '');
        setFirstName(storedFirst || '');
        setLastName(storedLast || '');
        setEmail(storedEmail || '');
        setMobile(storedMobile || '');
      }
    })();
  }, []);

  const handleSave = async () => {
    const hasPasswordChange = changePasswordEnabled;

    if (hasPasswordChange) {
      if (!currentPassword || !newPassword || !confirmPassword) {
        showAlert('Missing password fields', 'Please fill current password, new password, and confirm password.');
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
    }

    setSaving(true);
    try {
      const displayName = username.trim() || `${firstName} ${lastName}`.trim();

      await AsyncStorage.setItem('user_name', displayName);
      await AsyncStorage.setItem('user_first_name', firstName);
      await AsyncStorage.setItem('user_last_name', lastName);
      await AsyncStorage.setItem('user_email', email);
      await AsyncStorage.setItem('user_mobile', mobile);

      const profilePayload: Record<string, string> = {};
      if (username.trim()) profilePayload.username = username.trim();
      if (firstName.trim()) profilePayload.first_name = firstName.trim();
      if (lastName.trim()) profilePayload.last_name = lastName.trim();
      if (email.trim()) profilePayload.email = email.trim();
      if (mobile.trim()) profilePayload.mobile = mobile.trim();

      try {
        if (Object.keys(profilePayload).length > 0) {
          await updateUserProfile(profilePayload);
        }

        if (hasPasswordChange) {
          await changePassword(currentPassword, newPassword);
        }
      } catch (e) {
        console.warn('Profile update failed', e);
        throw e;
      }

      showAlert('Saved', 'Profile updated successfully');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setChangePasswordEnabled(false);
      navigation.goBack();
    } catch (error) {
      console.error('Error saving profile:', error);
      const message =
        (error as any)?.response?.data?.detail ||
        (error as any)?.response?.data?.error ||
        (error as any)?.response?.data?.message ||
        'Failed to save profile';
      showAlert('Error', message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.header}>Edit Profile</Text>
        <Text style={styles.subheader}>Update your account details and change your password if needed.</Text>

        <Text style={styles.sectionTitle}>Profile Details</Text>

        <Text style={styles.label}>Username</Text>
        <TextInput value={username} onChangeText={setUsername} style={styles.input} autoCapitalize="none" />

        <Text style={styles.label}>First name</Text>
        <TextInput value={firstName} onChangeText={setFirstName} style={styles.input} />

        <Text style={styles.label}>Last name</Text>
        <TextInput value={lastName} onChangeText={setLastName} style={styles.input} />

        <Text style={styles.label}>Email (read-only)</Text>
        <TextInput
          value={email}
          editable={false}
          selectTextOnFocus={false}
          style={[styles.input, styles.readOnlyInput]}
          keyboardType="email-address"
          autoCapitalize="none"
        />

        <Text style={styles.label}>Mobile</Text>
        <TextInput
          value={mobile}
          onChangeText={setMobile}
          style={styles.input}
          keyboardType="phone-pad"
        />

        <View style={styles.passwordToggleRow}>
          <Text style={styles.sectionTitle}>Change Password</Text>
          <TouchableOpacity
            style={[styles.toggleButton, changePasswordEnabled && styles.toggleButtonActive]}
            onPress={() => {
              const nextValue = !changePasswordEnabled;
              setChangePasswordEnabled(nextValue);
              if (!nextValue) {
                setCurrentPassword('');
                setNewPassword('');
                setConfirmPassword('');
              }
            }}
          >
            <Text style={[styles.toggleButtonText, changePasswordEnabled && styles.toggleButtonTextActive]}>
              {changePasswordEnabled ? 'Yes' : 'No'}
            </Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.passwordHint}>Tap Yes only if you want to change your password.</Text>

        {changePasswordEnabled && (
          <>
            <Text style={styles.label}>Current password</Text>
            <TextInput
              value={currentPassword}
              onChangeText={setCurrentPassword}
              style={styles.input}
              secureTextEntry
            />

            <Text style={styles.label}>New password</Text>
            <TextInput
              value={newPassword}
              onChangeText={setNewPassword}
              style={styles.input}
              secureTextEntry
            />
            <Text style={styles.passwordHint}>Password must be at least {MIN_PASSWORD_LENGTH} characters long.</Text>

            <Text style={styles.label}>Confirm new password</Text>
            <TextInput
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              style={styles.input}
              secureTextEntry
            />
          </>
        )}

        <TouchableOpacity style={styles.saveButton} onPress={handleSave} disabled={saving}>
          <Text style={styles.saveButtonText}>{saving ? 'Saving...' : 'Save changes'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  content: { padding: 16, paddingBottom: 32 },
  header: { fontSize: 26, fontWeight: '800', marginBottom: 6, color: '#1e293b' },
  subheader: { fontSize: 14, color: '#64748b', marginBottom: 20, lineHeight: 20 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#334155', marginTop: 8, marginBottom: 8 },
  passwordHint: { fontSize: 12, color: '#64748b', marginBottom: 8, lineHeight: 18 },
  passwordToggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  toggleButton: {
    backgroundColor: '#e2e8f0',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
  },
  toggleButtonActive: {
    backgroundColor: '#7c3aed',
  },
  toggleButtonText: {
    color: '#334155',
    fontWeight: '700',
  },
  toggleButtonTextActive: {
    color: '#fff',
  },
  label: { fontSize: 13, color: '#64748b', marginTop: 12, fontWeight: '600' },
  input: {
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#e6e9ee',
    color: '#111827',
  },
  readOnlyInput: {
    backgroundColor: '#f1f5f9',
    color: '#64748b',
  },
  saveButton: {
    marginTop: 20,
    backgroundColor: '#7c3aed',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  saveButtonText: { color: '#fff', fontWeight: '700' },
});
