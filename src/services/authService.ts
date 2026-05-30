import apiClient from './apiClient';

export const requestPasswordReset = async (email: string) => {
  const response = await apiClient.post('forgot-password/', { email, username: email });
  return response.data;
};