import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../config/api';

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
  (error) => {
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
    return Promise.reject(error);
  }
);

export default apiClient;