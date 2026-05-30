import apiClient from './apiClient';

export interface Coupon {
  id: number;
  code: string;
  discount_percentage?: number;
  discount_amount?: number;
  is_active: boolean;
  valid_from?: string;
  valid_to?: string;
  max_uses?: number;
  used_count?: number;
}

export interface Course {
  id: number;
  title: string;
  description?: string;
  price: number;
  discount_price?: number;
  category?: string;
  level?: string;
  duration?: number;
  video_count?: number;
  is_published?: boolean;
}

export interface MCQQuestion {
  id: number;
  course?: number;
  question: string;
  options: string[];
  correct_answer: string;
  explanation?: string;
}

// Coupon APIs
export const fetchCoupons = async (): Promise<Coupon[]> => {
  // Backend currently does not expose coupon listing endpoint for app users.
  return [];
};

export const applyCoupon = async (code: string, price = 999) => {
  try {
    const response = await apiClient.post('apply-coupon/', {
      coupon_code: code,
      price,
    });
    return response.data;
  } catch (error) {
    console.error('Error applying coupon:', error);
    throw error;
  }
};

// Course APIs
export const fetchAllCourses = async (): Promise<Course[]> => {
  try {
    const response = await apiClient.get('course/');
    return response.data?.results || response.data || [];
  } catch (error) {
    console.error('Error fetching courses:', error);
    throw error;
  }
};

export const getCourseDetails = async (courseId: number) => {
  try {
    const response = await apiClient.get(`course/${courseId}/`);
    return response.data;
  } catch (error) {
    console.error('Error fetching course details:', error);
    throw error;
  }
};

// MCQ APIs
export const fetchMCQs = async (courseId?: number): Promise<MCQQuestion[]> => {
  try {
    let url = 'mcq/';
    if (courseId) {
      url += `?course=${courseId}`;
    }
    const response = await apiClient.get(url);
    return response.data?.results || response.data || [];
  } catch (error) {
    console.error('Error fetching MCQs:', error);
    throw error;
  }
};

export const submitMCQAnswers = async (answers: Record<number, string>, courseId?: number) => {
  // Backend currently does not expose an mcq submit endpoint.
  // Keep local compatibility by returning computed payload shape.
  return {
    success: true,
    answers,
    course_id: courseId,
  };
};

// User Progress APIs
export const getProgressStats = async () => {
  try {
    const response = await apiClient.get('user/progress/');
    return response.data;
  } catch (error) {
    console.error('Error fetching progress:', error);
    throw error;
  }
};

export const updateVideoProgress = async (
  videoId: number,
  watchedSeconds: number,
  totalSeconds: number
) => {
  try {
    const response = await apiClient.post('video/progress/', {
      video_id: videoId,
      watched_seconds: watchedSeconds,
      total_seconds: totalSeconds,
    });
    return response.data;
  } catch (error) {
    console.error('Error updating video progress:', error);
    throw error;
  }
};

// Subscription/Payment APIs
export const initiatePayment = async (planId: number, couponCode?: string) => {
  try {
    const response = await apiClient.post('payment/initiate/', {
      plan_id: planId,
      coupon_code: couponCode,
    });
    return response.data;
  } catch (error) {
    console.error('Error initiating payment:', error);
    throw error;
  }
};

export const verifyPayment = async (paymentId: string, orderId: string, signature: string) => {
  try {
    const response = await apiClient.post('payment/verify/', {
      razorpay_payment_id: paymentId,
      razorpay_order_id: orderId,
      razorpay_signature: signature,
    });
    return response.data;
  } catch (error) {
    console.error('Error verifying payment:', error);
    throw error;
  }
};

// User APIs
export const updateUserProfile = async (userData: Record<string, any>) => {
  try {
    const response = await apiClient.patch('profile/', userData);
    return response.data;
  } catch (error) {
    console.error('Error updating profile:', error);
    throw error;
  }
};

export const getUserProfile = async () => {
  try {
    const response = await apiClient.get('profile/');
    return response.data;
  } catch (error) {
    console.error('Error fetching user profile:', error);
    throw error;
  }
};

export const changePassword = async (oldPassword: string, newPassword: string) => {
  try {
    const response = await apiClient.post('change-password/', {
      old_password: oldPassword,
      new_password: newPassword,
    });
    return response.data;
  } catch (error) {
    console.error('Error changing password:', error);
    throw error;
  }
};
