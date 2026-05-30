import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../config/api';
import { resetToLogin } from '../navigation/RootNavigation';
import { showAlert } from './alertService';

type RetriableRequestConfig = {
  _retry?: boolean;
  headers?: any;
  url?: string;
  method?: string;
  data?: unknown;
};

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 60000, // Render cold start handle karne ke liye
});

// Har request se pehle JWT token attach karne ke liye interceptor
apiClient.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response / error logging to aid debugging MCQ/coupon failures
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    try {
      console.error('API Error:', {
        message: error.message,
        url: error.config?.url,
        method: error.config?.method,
        status: error.response?.status,
        responseData: error.response?.data,
      });
    } catch (e) {
      console.error('Error logging API failure:', e);
    }

    const originalRequest = error.config as RetriableRequestConfig | undefined;
    const status = error.response?.status;

    if (status === 401 && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true;

      const refreshToken = await AsyncStorage.getItem('refresh_token');
      if (refreshToken) {
        try {
          const refreshResponse = await axios.post(`${API_BASE_URL}token/refresh/`, {
            refresh: refreshToken,
          });

          const newAccessToken = refreshResponse.data?.access;
          const newRefreshToken = refreshResponse.data?.refresh;
          if (newAccessToken) {
            await AsyncStorage.setItem('access_token', newAccessToken);
            if (newRefreshToken) {
              await AsyncStorage.setItem('refresh_token', newRefreshToken);
            }
            originalRequest.headers = {
              ...(originalRequest.headers || {}),
              Authorization: `Bearer ${newAccessToken}`,
            };
            return apiClient.request(originalRequest as any);
          }
        } catch (refreshError) {
          await AsyncStorage.removeItem('access_token');
          await AsyncStorage.removeItem('refresh_token');
          // If refresh fails, force client logout and navigate to Login
          try {
            showAlert('Session expired', 'Please sign in again.');
          } catch {}
          try {
            resetToLogin();
          } catch {}
        }
      }
    }

    return Promise.reject(error);
  }
);

export default apiClient;