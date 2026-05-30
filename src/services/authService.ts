import apiClient from './apiClient';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../config/api';

export const requestPasswordReset = async (email: string) => {
  const response = await apiClient.post('forgot-password/', { email, username: email });
  return response.data;
};

export const clearAuthSession = async () => {
  await Promise.all([
    AsyncStorage.removeItem('access_token'),
    AsyncStorage.removeItem('refresh_token'),
    AsyncStorage.removeItem('is_logged_in'),
  ]);
};

export const restoreSessionFromRefreshToken = async (): Promise<boolean> => {
  const refreshToken = await AsyncStorage.getItem('refresh_token');
  if (!refreshToken) {
    return false;
  }

  try {
    const response = await axios.post(`${API_BASE_URL}token/refresh/`, {
      refresh: refreshToken,
    });

    const newAccessToken = response.data?.access;
    const newRefreshToken = response.data?.refresh;

    if (!newAccessToken) {
      await clearAuthSession();
      return false;
    }

    await AsyncStorage.setItem('access_token', newAccessToken);
    if (newRefreshToken) {
      await AsyncStorage.setItem('refresh_token', newRefreshToken);
    }
    await AsyncStorage.setItem('is_logged_in', 'true');
    return true;
  } catch {
    await clearAuthSession();
    return false;
  }
};