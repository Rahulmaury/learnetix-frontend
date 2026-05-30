// Path: d:\Student Manager\learnetix_frontend\src\api\paymentService.ts
import apiClient from './apiClient';

export const applyCoupon = async (couponCode: string, price: number) => {
  try {
    // Backend expects 'coupon_code' and 'price' as per views.py
    const response = await apiClient.post('apply-coupon/', {
      coupon_code: couponCode,
      price: price,
    });
    return response.data;
  } catch (error: any) {
    console.error('Payment API Error:', error.response?.data || error.message);
    return { error: error.response?.data?.error || 'Failed to apply coupon' };
  }
};