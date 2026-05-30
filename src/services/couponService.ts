import apiClient from './apiClient';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Coupon {
  id: number;
  code: string;
  discount: number;
  discount_type: 'percentage' | 'fixed';
  max_uses?: number;
  used_count?: number;
  is_active: boolean;
  valid_from?: string;
  valid_until?: string;
  description?: string;
}

export interface CouponValidationResponse {
  is_valid: boolean;
  message: string;
  discount?: number;
  discount_type?: string;
  final_price?: number;
  coupon?: Coupon;
}

export interface CouponApplyResponse {
  success: boolean;
  message: string;
  is_subscribed?: boolean;
  subscription_active?: boolean;
  coupon_code?: string;
  coupon_valid_till?: string | null;
  subscription_end_date?: string | null;
  subscription_days_left?: number;
}

export interface SubscriptionStatusResponse {
  is_subscribed: boolean;
  subscription_active: boolean;
  coupon_code?: string | null;
  coupon_valid_till?: string | null;
  subscription_end_date?: string | null;
  subscription_days_left?: number;
}

export const getSubscriptionStatus = async (): Promise<SubscriptionStatusResponse> => {
  const response = await apiClient.get('subscription-status/');
  return response.data;
};

/**
 * Validate coupon code
 */
export const validateCoupon = async (
  couponCode: string
): Promise<CouponValidationResponse> => {
  if (!couponCode?.trim()) {
    return {
      is_valid: false,
      message: 'Please enter a coupon code',
    };
  }

  // Backend currently does not expose a dedicated validate endpoint.
  // Real validation happens on apply-coupon API.
  return {
    is_valid: true,
    message: 'Coupon looks valid. Final validation will happen on apply.',
  };
};

/**
 * Apply coupon and activate subscription
 */
export const applyCouponAndActivate = async (
  couponCode: string,
  planPrice: number
): Promise<CouponApplyResponse> => {
  try {
    const response = await apiClient.post('apply-coupon/', {
      coupon_code: couponCode.toUpperCase(),
      price: planPrice,
    });

    if (response.data?.error) {
      return {
        success: false,
        message: response.data.error,
      };
    }

    // If successful, update local storage
    if (response.data?.success) {
      await AsyncStorage.setItem('is_subscribed', 'true');
      await AsyncStorage.setItem('coupon_code', couponCode.toUpperCase());
      if (response.data?.coupon_valid_till) {
        await AsyncStorage.setItem('coupon_valid_till', response.data.coupon_valid_till);
      }
      if (response.data?.subscription_end_date) {
        await AsyncStorage.setItem('subscription_end_date', response.data.subscription_end_date);
      }
      if (response.data?.subscription_days_left !== undefined) {
        await AsyncStorage.setItem('subscription_days_left', String(response.data.subscription_days_left));
      }
    }

    return {
      success: !!response.data?.success,
      message: response.data?.message || (response.data?.success ? 'Subscription activated successfully!' : 'Failed to apply coupon'),
      is_subscribed: response.data?.success ?? false,
      subscription_active: response.data?.success ?? false,
      coupon_code: couponCode.toUpperCase(),
      coupon_valid_till: response.data?.coupon_valid_till ?? null,
      subscription_end_date: response.data?.subscription_end_date ?? null,
      subscription_days_left: response.data?.subscription_days_left ?? 0,
    };
  } catch (error: any) {
    return {
      success: false,
      message:
        error.response?.data?.detail ||
        error.response?.data?.error ||
        error.response?.data?.message ||
        'Failed to apply coupon',
    };
  }
};

/**
 * Get list of available coupons
 */
export const getAvailableCoupons = async (): Promise<Coupon[]> => {
  // Backend does not expose coupon list endpoint for app users.
  return [];
};

/**
 * Get user's active coupon
 */
export const getUserActiveCoupon = async (): Promise<Coupon | null> => {
  // Backend does not expose active-coupon endpoint currently.
  return null;
};
