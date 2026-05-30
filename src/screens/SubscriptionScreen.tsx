import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  ActivityIndicator,
  SafeAreaView,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  applyCouponAndActivate,
  validateCoupon,
  getAvailableCoupons,
  Coupon,
  CouponValidationResponse,
} from '../services/couponService';

const SubscriptionPlans = [
  {
    id: 'starter',
    name: 'Starter Access',
    price: 999,
    originalPrice: 1499,
    description: 'For learners who want the full library at the best entry price.',
    badge: 'Most Popular',
    features: ['Full course library', 'Unlimited video streaming', 'Coupon support'],
  },
  {
    id: 'pro',
    name: 'Pro Mentor',
    price: 1999,
    originalPrice: 2799,
    description: 'Best for serious learners who want the strongest long-term value.',
    badge: 'Best Value',
    features: ['Everything in Starter', 'Priority feature access', 'Early content drops'],
  },
  {
    id: 'elite',
    name: 'Elite Annual',
    price: 3499,
    originalPrice: 4999,
    description: 'Maximum savings for teams, creators, and long-term learners.',
    badge: 'Save More',
    features: ['Everything in Pro', 'Highest savings', 'Annual premium access'],
  },
];

export default function SubscriptionScreen({ navigation }: any) {
  const [couponCode, setCouponCode] = useState('');
  const [selectedPlanId, setSelectedPlanId] = useState(SubscriptionPlans[0].id);
  const [loading, setLoading] = useState(false);
  const [validationLoading, setValidationLoading] = useState(false);
  const [couponValidation, setCouponValidation] = useState<CouponValidationResponse | null>(null);
  const [availableCoupons, setAvailableCoupons] = useState<Coupon[]>([]);
  const [showCouponList, setShowCouponList] = useState(false);

  const selectedPlan = SubscriptionPlans.find((plan) => plan.id === selectedPlanId) ?? SubscriptionPlans[0];

  useEffect(() => {
    loadAvailableCoupons();
  }, []);

  const loadAvailableCoupons = async () => {
    try {
      const coupons = await getAvailableCoupons();
      setAvailableCoupons(coupons);
    } catch (error) {
      console.error('Error loading coupons:', error);
    }
  };

  const handleValidateCoupon = async () => {
    if (!couponCode.trim()) {
      Alert.alert('Error', 'Please enter a coupon code');
      return;
    }

    setValidationLoading(true);
    try {
      const validation = await validateCoupon(couponCode);
      setCouponValidation(validation);

      if (!validation.is_valid) {
        Alert.alert('Invalid Coupon', validation.message);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to validate coupon');
    } finally {
      setValidationLoading(false);
    }
  };

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) {
      Alert.alert('Error', 'Please enter a coupon code');
      return;
    }

    if (!couponValidation?.is_valid) {
      Alert.alert('Error', 'Please validate the coupon first');
      return;
    }

    setLoading(true);
    try {
      const result = await applyCouponAndActivate(couponCode, selectedPlan.price);

      if (result.success) {
        Alert.alert('Success! 🎉', result.message, [
          {
            text: 'Go to Home',
            onPress: () => {
              navigation.reset({
                index: 0,
                routes: [{ name: 'MainTabs' }],
              });
            },
          },
        ]);
      } else {
        Alert.alert('Failed', result.message);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to apply coupon');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectCoupon = (coupon: Coupon) => {
    setCouponCode(coupon.code);
    setShowCouponList(false);
    setCouponValidation(null);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.content}>
        <Text style={styles.header}>🎓 Activate Subscription</Text>

        <View style={styles.heroCard}>
          <Text style={styles.heroBadge}>✨ Coupon-Based Access</Text>
          <Text style={styles.heroTitle}>Unlock Premium Features</Text>
          <Text style={styles.heroDescription}>
            Apply your coupon code to instantly activate your subscription and access all premium courses, videos, and MCQs.
          </Text>

          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statIcon}>📹</Text>
              <Text style={styles.statValue}>1000+</Text>
              <Text style={styles.statLabel}>Videos</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statIcon}>📚</Text>
              <Text style={styles.statValue}>500+</Text>
              <Text style={styles.statLabel}>MCQs</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statIcon}>⚡</Text>
              <Text style={styles.statValue}>∞</Text>
              <Text style={styles.statLabel}>Access</Text>
            </View>
          </View>
        </View>

        <View style={styles.couponSection}>
          <Text style={styles.sectionTitle}>Enter Coupon Code</Text>

          <View style={styles.inputContainer}>
            <TextInput
              style={styles.input}
              placeholder="Enter your coupon code"
              placeholderTextColor="#94a3b8"
              value={couponCode}
              onChangeText={(text) => {
                setCouponCode(text.toUpperCase());
                setCouponValidation(null);
              }}
              editable={!loading}
              maxLength={20}
            />

            {couponValidation?.is_valid && (
              <View style={styles.validationIndicator}>
                <Text style={styles.validationText}>✓</Text>
              </View>
            )}
          </View>

          <View style={styles.buttonGroup}>
            <TouchableOpacity
              style={[styles.button, styles.validateButton]}
              onPress={handleValidateCoupon}
              disabled={validationLoading || loading}
            >
              {validationLoading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.buttonText}>Validate Coupon</Text>
              )}
            </TouchableOpacity>

            {couponValidation?.is_valid && (
              <TouchableOpacity
                style={[styles.button, styles.applyButton]}
                onPress={handleApplyCoupon}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.buttonText}>Apply & Activate</Text>
                )}
              </TouchableOpacity>
            )}
          </View>

          {couponValidation && (
            <View
              style={[
                styles.validationMessage,
                couponValidation.is_valid ? styles.successMessage : styles.errorMessage,
              ]}
            >
              <Text style={styles.validationMessageText}>{couponValidation.message}</Text>
            </View>
          )}
        </View>

        {availableCoupons.length > 0 && (
          <View style={styles.availableCouponsSection}>
            <TouchableOpacity style={styles.showCouponsButton} onPress={() => setShowCouponList(!showCouponList)}>
              <Text style={styles.showCouponsText}>💝 Available Coupons ({availableCoupons.length})</Text>
              <Text style={styles.showCouponsArrow}>{showCouponList ? '▼' : '▶'}</Text>
            </TouchableOpacity>

            {showCouponList && (
              <View style={styles.couponsList}>
                {availableCoupons.map((coupon) => (
                  <TouchableOpacity key={coupon.id} style={styles.couponItem} onPress={() => handleSelectCoupon(coupon)}>
                    <View style={styles.couponItemLeft}>
                      <Text style={styles.couponCode}>{coupon.code}</Text>
                      <Text style={styles.couponDesc}>{coupon.description || `${coupon.discount}${coupon.discount_type === 'percentage' ? '%' : '₹'} off`}</Text>
                    </View>
                    <Text style={styles.couponValue}>
                      {coupon.discount}
                      {coupon.discount_type === 'percentage' ? '%' : '₹'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        )}

        <View style={styles.plansSection}>
          <Text style={styles.sectionTitle}>What You'll Get</Text>

          {SubscriptionPlans.map((plan) => (
            <View key={plan.id} style={styles.planCard}>
              <View style={styles.planHeader}>
                <View>
                  <Text style={styles.planName}>{plan.name}</Text>
                  <Text style={styles.planPrice}>₹{plan.price}/month</Text>
                </View>
                <Text style={styles.planBadge}>{plan.badge}</Text>
              </View>
              <Text style={styles.planDescription}>{plan.description}</Text>

              <View style={styles.featuresList}>
                {plan.features.map((feature, idx) => (
                  <View key={idx} style={styles.featureItem}>
                    <Text style={styles.featureCheck}>✓</Text>
                    <Text style={styles.featureText}>{feature}</Text>
                  </View>
                ))}
              </View>
            </View>
          ))}
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>💡 How It Works</Text>
          <View style={styles.infoStep}>
            <Text style={styles.stepNumber}>1</Text>
            <Text style={styles.stepText}>Enter your coupon code above</Text>
          </View>
          <View style={styles.infoStep}>
            <Text style={styles.stepNumber}>2</Text>
            <Text style={styles.stepText}>Click "Validate Coupon" to verify</Text>
          </View>
          <View style={styles.infoStep}>
            <Text style={styles.stepNumber}>3</Text>
            <Text style={styles.stepText}>Click "Apply & Activate" to unlock</Text>
          </View>
          <View style={styles.infoStep}>
            <Text style={styles.stepNumber}>4</Text>
            <Text style={styles.stepText}>Enjoy unlimited premium access!</Text>
          </View>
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
  heroCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  heroBadge: {
    fontSize: 12,
    fontWeight: '600',
    color: '#7c3aed',
    marginBottom: 8,
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 6,
  },
  heroDescription: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 12,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.02)',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  statIcon: { fontSize: 20 },
  statValue: { fontSize: 16, fontWeight: '700' },
  statLabel: { fontSize: 12, color: '#64748b' },
  couponSection: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: '#1e293b', marginBottom: 12 },
  inputContainer: { position: 'relative' },
  input: {
    backgroundColor: '#f1f5f9',
    padding: 12,
    borderRadius: 8,
    color: '#0f172a',
  },
  validationIndicator: {
    position: 'absolute',
    right: 12,
    top: 12,
    backgroundColor: '#22c55e',
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  validationText: { color: '#fff', fontWeight: '700' },
  buttonGroup: { flexDirection: 'row', gap: 12, marginTop: 12 },
  button: { flex: 1, padding: 12, borderRadius: 8, alignItems: 'center' },
  validateButton: { backgroundColor: '#7c3aed' },
  applyButton: { backgroundColor: '#10b981' },
  buttonText: { color: '#fff', fontWeight: '700' },
  validationMessage: { marginTop: 12, padding: 12, borderRadius: 8 },
  successMessage: { backgroundColor: '#ecfccb' },
  errorMessage: { backgroundColor: '#fee2e2' },
  validationMessageText: { color: '#374151' },
  availableCouponsSection: { marginBottom: 18 },
  showCouponsButton: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12, backgroundColor: '#fff', borderRadius: 8 },
  couponsList: { marginTop: 12 },
  couponItem: { flexDirection: 'row', justifyContent: 'space-between', padding: 12, backgroundColor: '#fff', borderRadius: 8, marginBottom: 8 },
  couponItemLeft: { flex: 1 },
  couponCode: { fontSize: 13, fontWeight: '600', color: '#1e293b' },
  couponDesc: { fontSize: 12, color: '#64748b', marginTop: 2 },
  couponValue: { fontSize: 14, fontWeight: 'bold', color: '#7c3aed' },
  plansSection: { marginBottom: 24 },
  planCard: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 8, elevation: 3 },
  planHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
  planName: { fontSize: 16, fontWeight: '700', color: '#1e293b' },
  planPrice: { fontSize: 14, color: '#7c3aed', fontWeight: '700', marginTop: 2 },
  planBadge: { fontSize: 11, color: '#7c3aed', fontWeight: '600', backgroundColor: '#ede9fe', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4 },
  planDescription: { fontSize: 12, color: '#64748b', lineHeight: 16, marginBottom: 10 },
  featuresList: { gap: 6 },
  featureItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  featureCheck: { fontSize: 14, color: '#22c55e', fontWeight: 'bold' },
  featureText: { fontSize: 12, color: '#475569' },
  infoCard: { backgroundColor: '#fef3c7', borderRadius: 12, padding: 16, marginBottom: 24 },
  infoTitle: { fontSize: 14, fontWeight: '600', color: '#92400e', marginBottom: 12 },
  infoStep: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 8 },
  stepNumber: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#f59e0b', color: '#fff', fontWeight: 'bold', textAlign: 'center', lineHeight: 24, marginRight: 10 },
  stepText: { flex: 1, fontSize: 12, color: '#92400e', lineHeight: 18 },
});
