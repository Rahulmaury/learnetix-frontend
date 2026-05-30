import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { restoreSessionFromRefreshToken } from '../services/authService';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { sendAiChatMessage, ChatMessage } from '../services/aiChatService';

interface ChatThread {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
}

const starterMessages: ChatMessage[] = [
  {
    role: 'assistant',
    content: 'Hi, I am your Learnetix in-app AI assistant. Ask me about courses, study plans, quizzes, or the app itself.',
  },
];

const THREADS_STORAGE_KEY = 'learnetix_ai_chat_threads_v2';
const ACTIVE_THREAD_STORAGE_KEY = 'learnetix_ai_active_chat_thread_v1';
const LEGACY_MESSAGES_STORAGE_KEY = 'learnetix_ai_chat_messages_v1';
const MAX_MESSAGES_PER_THREAD = 50;
const MAX_THREADS = 20;

const createThread = (messages: ChatMessage[] = starterMessages): ChatThread => {
  const now = Date.now();
  return {
    id: `thread-${now}-${Math.random().toString(36).slice(2, 8)}`,
    title: 'New chat',
    createdAt: now,
    updatedAt: now,
    messages,
  };
};

const normalizeMessages = (messages: ChatMessage[]) => messages.slice(-MAX_MESSAGES_PER_THREAD);

const deriveThreadTitle = (messages: ChatMessage[]) => {
  const firstUserMessage = messages.find((message) => message.role === 'user');
  const sourceText = firstUserMessage?.content || messages.find((message) => message.role === 'assistant')?.content || 'New chat';
  const compactText = sourceText.replace(/\s+/g, ' ').trim();
  return compactText.length > 30 ? `${compactText.slice(0, 30)}…` : compactText;
};

const isValidMessage = (value: any): value is ChatMessage => {
  return (
    value &&
    typeof value === 'object' &&
    (value.role === 'system' || value.role === 'user' || value.role === 'assistant') &&
    typeof value.content === 'string'
  );
};

const isValidThread = (value: any): value is ChatThread => {
  return (
    value &&
    typeof value === 'object' &&
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    typeof value.createdAt === 'number' &&
    typeof value.updatedAt === 'number' &&
    Array.isArray(value.messages)
  );
};

const formatThreadDate = (timestamp: number) => {
  try {
    return new Date(timestamp).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return '';
  }
};

export default function AIChatScreen({ navigation }: any) {
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [historyVisible, setHistoryVisible] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const scrollViewRef = useRef<ScrollView>(null);
  const insets = useSafeAreaInsets();

  const activeThread = threads.find((thread) => thread.id === activeThreadId) || threads[0] || null;
  const messages = activeThread?.messages || starterMessages;

  useEffect(() => {
    const loadStoredThreads = async () => {
      try {
        const [storedThreadsValue, storedActiveThreadId, legacyMessagesValue] = await Promise.all([
          AsyncStorage.getItem(THREADS_STORAGE_KEY),
          AsyncStorage.getItem(ACTIVE_THREAD_STORAGE_KEY),
          AsyncStorage.getItem(LEGACY_MESSAGES_STORAGE_KEY),
        ]);

        let loadedThreads: ChatThread[] = [];

        if (storedThreadsValue) {
          try {
            const parsedThreads = JSON.parse(storedThreadsValue);
            if (Array.isArray(parsedThreads)) {
              loadedThreads = parsedThreads
                .filter(isValidThread)
                .map((thread) => ({
                  ...thread,
                  messages: thread.messages.filter(isValidMessage).slice(-MAX_MESSAGES_PER_THREAD),
                }))
                .slice(0, MAX_THREADS);
            }
          } catch (error) {
            console.error('Failed to parse local AI chat threads:', error);
          }
        }

        if (loadedThreads.length === 0 && legacyMessagesValue) {
          try {
            const parsedMessages = JSON.parse(legacyMessagesValue);
            if (Array.isArray(parsedMessages)) {
              const legacyThread: ChatThread = {
                ...createThread(parsedMessages.filter(isValidMessage)),
                title: deriveThreadTitle(parsedMessages.filter(isValidMessage)),
              };
              loadedThreads = [legacyThread];
            }
          } catch (error) {
            console.error('Failed to migrate legacy AI chat messages:', error);
          }
        }

        if (loadedThreads.length === 0) {
          loadedThreads = [createThread()];
        }

        const activeThreadExists = storedActiveThreadId
          ? loadedThreads.some((thread) => thread.id === storedActiveThreadId)
          : false;

        const nextActiveThreadId = activeThreadExists ? storedActiveThreadId : loadedThreads[0].id;

        setThreads(loadedThreads);
        setActiveThreadId(nextActiveThreadId);

        if (legacyMessagesValue) {
          await AsyncStorage.removeItem(LEGACY_MESSAGES_STORAGE_KEY);
        }
      } catch (error) {
        console.error('Failed to load local AI chat history:', error);
        const fallbackThread = createThread();
        setThreads([fallbackThread]);
        setActiveThreadId(fallbackThread.id);
      } finally {
        setHydrated(true);
      }
    };

    void loadStoredThreads();
  }, []);

  useEffect(() => {
    const ensureSession = async () => {
      const access = await AsyncStorage.getItem('access_token');
      if (!access) {
        const restored = await restoreSessionFromRefreshToken();
        if (!restored) {
          navigation.replace('Login');
        }
      }
    };

    void ensureSession();
  }, []);

  useEffect(() => {
    if (!hydrated) {
      return;
    }

    const persistThreads = async () => {
      try {
        const trimmedThreads = threads
          .map((thread) => ({
            ...thread,
            messages: normalizeMessages(thread.messages),
          }))
          .slice(0, MAX_THREADS);

        await AsyncStorage.setItem(THREADS_STORAGE_KEY, JSON.stringify(trimmedThreads));
        if (activeThreadId) {
          await AsyncStorage.setItem(ACTIVE_THREAD_STORAGE_KEY, activeThreadId);
        } else {
          await AsyncStorage.removeItem(ACTIVE_THREAD_STORAGE_KEY);
        }
      } catch (error) {
        console.error('Failed to save local AI chat threads:', error);
      }
    };

    void persistThreads();
  }, [threads, activeThreadId, hydrated]);

  useEffect(() => {
    const onShow = (e: any) => {
      const h = e.endCoordinates?.height ?? 0;
      setKeyboardHeight(h);
      requestAnimationFrame(() => scrollToBottom());
    };
    const onHide = () => {
      setKeyboardHeight(0);
      requestAnimationFrame(() => scrollToBottom());
    };

    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, onShow);
    const hideSub = Keyboard.addListener(hideEvent, onHide);

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const scrollToBottom = () => {
    requestAnimationFrame(() => scrollViewRef.current?.scrollToEnd({ animated: true }));
  };

  const refreshThreadTitle = (thread: ChatThread, nextMessages: ChatMessage[]) => {
    if (thread.title !== 'New chat') {
      return thread.title;
    }
    return deriveThreadTitle(nextMessages);
  };

  const updateThread = (threadId: string, nextMessages: ChatMessage[]) => {
    setThreads((currentThreads) => {
      const threadExists = currentThreads.some((thread) => thread.id === threadId);
      const updatedThreads = currentThreads.map((thread) => {
        if (thread.id !== threadId) {
          return thread;
        }

        const normalized = normalizeMessages(nextMessages);
        return {
          ...thread,
          title: refreshThreadTitle(thread, normalized),
          updatedAt: Date.now(),
          messages: normalized,
        };
      });

      if (!threadExists) {
        const now = Date.now();
        updatedThreads.unshift({
          id: threadId,
          title: deriveThreadTitle(normalizeMessages(nextMessages)),
          createdAt: now,
          updatedAt: now,
          messages: normalizeMessages(nextMessages),
        });
      }

      return [...updatedThreads].sort((left, right) => right.updatedAt - left.updatedAt);
    });
  };

  const startNewChat = async () => {
    try {
      const newThread = createThread();
      setThreads((currentThreads) => [newThread, ...currentThreads.filter((thread) => thread.id !== newThread.id)].slice(0, MAX_THREADS));
      setActiveThreadId(newThread.id);
      setInput('');
      setLoading(false);
      setHistoryVisible(false);
      scrollToBottom();
    } catch (error) {
      console.error('Failed to start a new local AI chat:', error);
      showAlert('AI Chat', 'Could not start a new chat right now.');
    }
  };

  const selectThread = (threadId: string) => {
    setActiveThreadId(threadId);
    setInput('');
    setHistoryVisible(false);
    scrollToBottom();
  };

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || loading) {
      return;
    }

    const targetThread = activeThread || createThread();
    const threadId = targetThread.id;

    if (!activeThread) {
      setActiveThreadId(threadId);
    }

    const nextMessages: ChatMessage[] = [...targetThread.messages, { role: 'user', content: trimmed }];
    updateThread(threadId, nextMessages);
    setInput('');
    setLoading(true);
    Keyboard.dismiss();
    scrollToBottom();

    try {
      const reply = await sendAiChatMessage(nextMessages);
      updateThread(threadId, [...nextMessages, { role: 'assistant', content: reply.message }]);
    } catch (error: any) {
      const fallback = error?.response?.data?.error || 'Unable to reach the AI service right now.';
      showAlert('AI Chat', fallback);
    } finally {
      setLoading(false);
      scrollToBottom();
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardWrap}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 80 + insets.bottom}
      >
        <View style={styles.screenBody}>
          <View style={styles.header}>
            {/* subtitle removed to maximize chat area */}
          </View>

          <ScrollView
            ref={scrollViewRef}
            style={styles.chatArea}
            contentContainerStyle={[
              styles.chatContent,
              { paddingBottom: Math.max(24, keyboardHeight + 96) + insets.bottom },
            ]}
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={scrollToBottom}
            showsVerticalScrollIndicator={false}
          >
            {!hydrated ? (
              <View style={[styles.bubble, styles.assistantBubble]}>
                <Text style={styles.bubbleLabel}>AI</Text>
                <Text style={styles.bubbleText}>Loading your local chat history...</Text>
              </View>
            ) : null}

            {messages.map((message, index) => (
              <View
                key={`${message.role}-${index}`}
                style={[
                  styles.bubble,
                  message.role === 'user' ? styles.userBubble : styles.assistantBubble,
                ]}
              >
                <Text
                  style={[
                    styles.bubbleLabel,
                    message.role === 'user' ? styles.userLabel : styles.assistantLabel,
                  ]}
                >
                  {message.role === 'user' ? 'You' : 'AI'}
                </Text>
                <Text style={styles.bubbleText}>{message.content}</Text>
              </View>
            ))}

            {loading && (
              <View style={[styles.bubble, styles.assistantBubble, styles.loadingBubble]}>
                <ActivityIndicator color="#7c3aed" />
                <Text style={styles.loadingText}>Thinking...</Text>
              </View>
            )}
          </ScrollView>

          <View style={[styles.bottomActions, { paddingBottom: 4 + insets.bottom }]}>
            <TouchableOpacity onPress={() => setHistoryVisible(true)} style={styles.historyButton}>
              <Text style={styles.historyButtonText}>History</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={startNewChat} style={styles.clearButton}>
              <Text style={styles.clearButtonText}>New Chat</Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.composer, { paddingBottom: 16 + insets.bottom }]}>
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder="Reply from Learnetix"
              placeholderTextColor="#94a3b8"
              style={styles.input}
              multiline
            />
            <TouchableOpacity
              style={[styles.sendButton, (!input.trim() || loading) && styles.sendButtonDisabled]}
              onPress={handleSend}
              disabled={!input.trim() || loading}
            >
              <Text style={styles.sendButtonText}>{loading ? '...' : 'Send'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>

      <Modal visible={historyVisible} animationType="slide" transparent onRequestClose={() => setHistoryVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.historyDrawer}>
            <View style={styles.historyDrawerHeader}>
              <View>
                <Text style={styles.historyTitle}>Chats</Text>
                <Text style={styles.historySubtitle}>Your device-only chat history</Text>
              </View>
              <TouchableOpacity onPress={() => setHistoryVisible(false)} style={styles.closeButton}>
                <Text style={styles.closeButtonText}>Close</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity onPress={startNewChat} style={styles.drawerNewChatButton}>
              <Text style={styles.drawerNewChatButtonText}>+ New Chat</Text>
            </TouchableOpacity>

            <ScrollView contentContainerStyle={styles.historyList} showsVerticalScrollIndicator={false}>
              {threads.map((thread) => {
                const lastMessage = thread.messages[thread.messages.length - 1];
                const preview = lastMessage?.content || 'No messages yet';
                const isActive = thread.id === activeThreadId;

                return (
                  <TouchableOpacity
                    key={thread.id}
                    style={[styles.historyCard, isActive && styles.historyCardActive]}
                    onPress={() => selectThread(thread.id)}
                  >
                    <Text style={[styles.historyCardTitle, isActive && styles.historyCardTitleActive]} numberOfLines={1}>
                      {thread.title}
                    </Text>
                    <Text style={styles.historyCardPreview} numberOfLines={2}>
                      {preview}
                    </Text>
                    <Text style={styles.historyCardMeta}>{formatThreadDate(thread.updatedAt)}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
          <Pressable style={styles.modalOverlay} onPress={() => setHistoryVisible(false)} />
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f1f5f9',
  },
  keyboardWrap: {
    flex: 1,
  },
  screenBody: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 6,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  subtitle: {
    color: '#64748b',
    marginTop: 8,
    lineHeight: 17,
    fontSize: 12,
  },
  bottomActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#f1e8ff',
  },
  historyButton: {
    borderWidth: 1,
    borderColor: '#c4b5fd',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#faf5ff',
  },
  historyButtonText: {
    color: '#6d28d9',
    fontWeight: '700',
    fontSize: 12,
  },
  clearButton: {
    borderWidth: 1,
    borderColor: '#7c3aed',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#7c3aed',
  },
  clearButtonText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 12,
  },
  chatArea: {
    flex: 1,
  },
  chatContent: {
    padding: 16,
    gap: 12,
  },
  bubble: {
    maxWidth: '88%',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: '#faf5ff',
    borderColor: '#d8b4fe',
  },
  assistantBubble: {
    alignSelf: 'flex-start',
    backgroundColor: '#ffffff',
    borderColor: '#e9d5ff',
  },
  loadingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    color: '#334155',
    fontWeight: '600',
  },
  bubbleLabel: {
    fontSize: 11,
    fontWeight: '800',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  userLabel: {
    color: '#6d28d9',
  },
  assistantLabel: {
    color: '#0f172a',
  },
  bubbleText: {
    color: '#0f172a',
    fontSize: 15,
    lineHeight: 21,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    backgroundColor: '#ffffff',
  },
  input: {
    flex: 1,
    minHeight: 48,
    maxHeight: 120,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: '#0f172a',
    backgroundColor: '#f8fafc',
  },
  sendButton: {
    backgroundColor: '#6d28d9',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 16,
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  sendButtonText: {
    color: '#ffffff',
    fontWeight: '800',
  },
  modalBackdrop: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(15, 23, 42, 0.38)',
  },
  modalOverlay: {
    flex: 1,
  },
  historyDrawer: {
    width: '78%',
    maxWidth: 360,
    backgroundColor: '#fcfbff',
    paddingTop: 22,
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderTopRightRadius: 24,
    borderBottomRightRadius: 24,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 16,
    shadowOffset: { width: 6, height: 0 },
    elevation: 10,
  },
  historyDrawerHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 12,
  },
  historyTitle: {
    color: '#111827',
    fontSize: 22,
    fontWeight: '800',
  },
  historySubtitle: {
    color: '#6b7280',
    marginTop: 4,
  },
  closeButton: {
    borderWidth: 1,
    borderColor: '#e9d5ff',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#ffffff',
  },
  closeButtonText: {
    color: '#6d28d9',
    fontWeight: '700',
    fontSize: 12,
  },
  drawerNewChatButton: {
    backgroundColor: '#6d28d9',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 14,
  },
  drawerNewChatButtonText: {
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 14,
  },
  historyList: {
    gap: 10,
    paddingBottom: 12,
  },
  historyCard: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 18,
    padding: 14,
    backgroundColor: '#ffffff',
  },
  historyCardActive: {
    borderColor: '#c4b5fd',
    backgroundColor: '#f5f3ff',
  },
  historyCardTitle: {
    color: '#0f172a',
    fontWeight: '800',
    fontSize: 15,
  },
  historyCardTitleActive: {
    color: '#6d28d9',
  },
  historyCardPreview: {
    color: '#475569',
    marginTop: 6,
    lineHeight: 18,
  },
  historyCardMeta: {
    color: '#94a3b8',
    marginTop: 8,
    fontSize: 12,
    fontWeight: '600',
  },
});
