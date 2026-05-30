import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  SafeAreaView,
  Switch,
  Linking,
} from 'react-native';
import { showAlert } from '../services/alertService';
import { CommonActions, useFocusEffect } from '@react-navigation/native';
import ConfirmModal from '../components/ConfirmModal';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface UserProfile {
  id: number;
  username: string;
  email: string;
  first_name?: string;
  last_name?: string;
  is_subscribed?: boolean;
  created_at?: string;
}

export default function AccountScreen({ navigation }: any) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [faqVisible, setFaqVisible] = useState(false);
  const [faqOpen, setFaqOpen] = useState<Record<number, boolean>>({});

  const supportEmail = 'trustways.hygiene@gmail.com';
  const supportPhone = '+91 9220817817';
  const whatsappPhone = '919220817817';

  const openEmailSupport = async () => {
    try {
      await Linking.openURL(`mailto:${supportEmail}?subject=Learnetix%20Support`);
    } catch (error) {
      showAlert('Support', 'Unable to open email app right now.');
    }
  };

  const openWhatsAppSupport = async () => {
    try {
      await Linking.openURL(`https://wa.me/${whatsappPhone}?text=Learnetix%20support%20request`);
    } catch (error) {
      showAlert('Support', 'Unable to open WhatsApp right now.');
    }
  };

  const faqs = [
    {
      question: 'How do I apply a coupon?',
      answer:
        'Go to the Subscription tab, enter your coupon code and apply. If it succeeds, your subscription will be activated from there.',
    },
    {
      question: 'What does subscription include?',
      answer:
        'Subscription unlocks videos and MCQ quizzes for the selected plan duration. Some free content may still be available.',
    },
    {
      question: 'How do I contact support?',
      answer:
        'Use the Contact Support or WhatsApp Support buttons on this screen. Mention your account email and coupon code for faster help.',
    },
  ];

  useFocusEffect(
    React.useCallback(() => {
      void loadUserProfile();
    }, [])
  );

  const loadUserProfile = async () => {
    try {
      setLoading(true);
      const [localUserId, localUserName, localUserEmail, localIsSubscribed, localFirst, localLast] = await Promise.all([
        AsyncStorage.getItem('user_id'),
        AsyncStorage.getItem('user_name'),
        AsyncStorage.getItem('user_email'),
        AsyncStorage.getItem('is_subscribed'),
        AsyncStorage.getItem('user_first_name'),
        AsyncStorage.getItem('user_last_name'),
      ]);

      setUser({
        id: Number(localUserId || 0),
        username: localUserName || 'User',
        email: localUserEmail || '',
        first_name: localFirst || undefined,
        last_name: localLast || undefined,
      });
      setIsSubscribed(localIsSubscribed === 'true');
    } catch (error) {
      console.error('Error loading profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    // Open confirm modal now (handled below)
    setConfirmVisible(true);
  };

  const [confirmVisible, setConfirmVisible] = React.useState(false);

  const doLogout = async () => {
    setConfirmVisible(false);
    try {
      try {
        const first = await AsyncStorage.getItem('user_first_name');
        const last = await AsyncStorage.getItem('user_last_name');
        const email = await AsyncStorage.getItem('user_email');
        if (first || last || email) {
          await (await import('../services/apiClient')).default.patch('profile/', { first_name: first, last_name: last, email });
        }
      } catch (e) {
        console.warn('Profile sync on logout failed (ignored)', e);
      }

      await Promise.all([
        AsyncStorage.removeItem('access_token'),
        AsyncStorage.removeItem('refresh_token'),
        AsyncStorage.removeItem('is_logged_in'),
        AsyncStorage.removeItem('is_subscribed'),
        AsyncStorage.removeItem('coupon_code'),
        AsyncStorage.removeItem('coupon_valid_till'),
        AsyncStorage.removeItem('subscription_end_date'),
        AsyncStorage.removeItem('subscription_days_left'),
        AsyncStorage.removeItem('user_email'),
        AsyncStorage.removeItem('user_name'),
        AsyncStorage.removeItem('user_id'),
        AsyncStorage.removeItem('user_first_name'),
        AsyncStorage.removeItem('user_last_name'),
      ]);

      const rootNavigation = navigation?.getParent?.()?.getParent?.();
      if (rootNavigation) {
        rootNavigation.dispatch(
          CommonActions.reset({
            index: 0,
            routes: [{ name: 'Login' }],
          })
        );
      } else {
        navigation?.reset({
          index: 0,
          routes: [{ name: 'Login' }],
        });
      }
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const handleSubscribe = async () => {
    try {
      // Navigate to subscription screen or handle in-app purchase
      // Navigate into the Home tab's stack so bottom tabs remain visible
      navigation?.navigate('MainTabs', { screen: 'Home', params: { screen: 'Subscription' } });
    } catch (error) {
      showAlert('Error', 'Failed to process subscription');
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator size="large" color="#7c3aed" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.content}>
        <Text style={styles.header}>👤 My Account</Text>

        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarContainer}>
            <TouchableOpacity style={styles.editButton} onPress={() => navigation?.navigate('EditProfile')}>
              <Text style={styles.editButtonText}>Edit</Text>
            </TouchableOpacity>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {user?.first_name?.[0]?.toUpperCase() ||
                  user?.username?.[0]?.toUpperCase() ||
                  'U'}
              </Text>
            </View>
          </View>
          <Text style={styles.userName}>
            {user?.first_name || user?.username || 'User'}
          </Text>
          <Text style={styles.userEmail}>{user?.email}</Text>
        </View>

        {/* Subscription Status */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📋 Subscription</Text>
          <View style={styles.subscriptionCard}>
            <View style={styles.subscriptionInfo}>
              <Text style={styles.subscriptionLabel}>
                Status
              </Text>
              <Text
                style={[
                  styles.subscriptionStatus,
                  isSubscribed && styles.subscribedStatus,
                ]}
              >
                {isSubscribed ? '✅ Active' : '❌ Inactive'}
              </Text>
            </View>
            {!isSubscribed && (
              <TouchableOpacity
                style={styles.subscribeButton}
                onPress={handleSubscribe}
              >
                <Text style={styles.subscribeButtonText}>
                  Subscribe Now
                </Text>
              </TouchableOpacity>
            )}
            {isSubscribed && (
              <>
                <TouchableOpacity style={styles.changeCouponButton} onPress={handleSubscribe}>
                  <Text style={styles.changeCouponButtonText}>Change Coupon</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>

        {/* Preferences */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>⚙️ Preferences</Text>

          <View style={styles.settingItem}>
            <View>
              <Text style={styles.settingTitle}>Notifications</Text>
              <Text style={styles.settingDescription}>
                Receive course updates
              </Text>
            </View>
            <Switch
              value={notificationsEnabled}
              onValueChange={setNotificationsEnabled}
              trackColor={{ false: '#cbd5e1', true: '#a78bfa' }}
              thumbColor={
                notificationsEnabled ? '#7c3aed' : '#f1f5f9'
              }
            />
          </View>
        </View>

        {/* Account Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>ℹ️ Account Info</Text>

          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Account ID</Text>
              <Text style={styles.infoValue}>{user?.id}</Text>
            </View>
          </View>
        </View>

        {/* Help & Support */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>💬 Support</Text>

          <TouchableOpacity style={styles.supportButton} onPress={openEmailSupport}>
              <Text style={styles.supportButtonText}>📧 Email Support</Text>
              <Text style={styles.supportMeta}>Tap to open email support</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.supportButton} onPress={openWhatsAppSupport}>
            <Text style={styles.supportButtonText}>📱 WhatsApp Support</Text>
            <Text style={styles.supportMeta}>Tap to start a chat on WhatsApp</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.supportButton}
            onPress={() => {
              setFaqVisible((v) => !v);
              if (faqVisible) {
                setFaqOpen({});
              }
            }}
          >
            <Text style={styles.supportButtonText}>❓ FAQ</Text>
          </TouchableOpacity>

          {faqVisible &&
            faqs.map((item, idx) => (
              <TouchableOpacity
                key={idx}
                onPress={() => setFaqOpen((p) => ({ ...p, [idx]: !p[idx] }))}
                style={styles.faqItem}
              >
                <Text style={styles.faqQuestion}>{item.question}</Text>
                {faqOpen[idx] && <Text style={styles.faqAnswer}>{item.answer}</Text>}
              </TouchableOpacity>
            ))}
        </View>

        {/* Logout */}
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
        >
          <Text style={styles.logoutButtonText}>🚪 Logout</Text>
        </TouchableOpacity>

        <ConfirmModal
          visible={confirmVisible}
          title="Logout"
          message="Are you sure you want to logout?"
          onConfirm={doLogout}
          onCancel={() => setConfirmVisible(false)}
          confirmLabel="Logout"
          cancelLabel="Cancel"
        />

        <View style={styles.footer}>
          <Text style={styles.versionText}>Version 1.0.0</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  content: {
    padding: 16,
  },
  header: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 20,
  },
  profileCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  avatarContainer: {
    width: '100%',
    position: 'relative',
    alignItems: 'center',
    marginBottom: 12,
  },
  editButton: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: '#ede9fe',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    zIndex: 10,
    elevation: 4,
  },
  editButtonText: {
    color: '#6d28d9',
    fontWeight: '700',
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#7c3aed',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
  },
  couponText: {
    marginTop: 10,
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '600',
  },
  userName: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1e293b',
  },
  userEmail: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 4,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 12,
  },
  subscriptionCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  subscriptionInfo: {
    marginBottom: 12,
  },
  subscriptionLabel: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 4,
  },
  subscriptionStatus: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ef4444',
  },
  subscribedStatus: {
    color: '#22c55e',
  },
  subscribeButton: {
    backgroundColor: '#7c3aed',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    marginTop: 12,
  },
  subscribeButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  subscriptionMeta: {
    fontSize: 12,
    color: '#475569',
    marginTop: 6,
  },
  changeCouponButton: {
    marginTop: 10,
    backgroundColor: '#ede9fe',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  changeCouponButtonText: {
    color: '#6d28d9',
    fontSize: 13,
    fontWeight: '700',
  },
  settingItem: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  settingTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
  },
  settingDescription: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  infoCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  infoLabel: {
    fontSize: 14,
    color: '#64748b',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
  },
  divider: {
    height: 1,
    backgroundColor: '#e2e8f0',
  },
  supportButton: {
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#ede9fe',
  },
  supportButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#7c3aed',
  },
  supportMeta: {
    marginTop: 4,
    fontSize: 12,
    color: '#64748b',
  },
  faqItem: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  faqQuestion: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1e293b',
  },
  faqAnswer: {
    marginTop: 8,
    fontSize: 13,
    color: '#64748b',
    lineHeight: 18,
  },
  logoutButton: {
    backgroundColor: '#ef4444',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 12,
  },
  logoutButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  versionText: {
    fontSize: 12,
    color: '#94a3b8',
  },
});
