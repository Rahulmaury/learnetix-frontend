import apiClient from './apiClient';

export type ChatRole = 'system' | 'user' | 'assistant';

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

export const sendAiChatMessage = async (messages: ChatMessage[]) => {
  const response = await apiClient.post('ai/chat/', { messages });
  return response.data as { message: string; model?: string };
};