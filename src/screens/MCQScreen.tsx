import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  SafeAreaView,
  Alert,
} from 'react-native';
import ModalAlert from '../components/ModalAlert';
import apiClient from '../services/apiClient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { showAlert } from '../services/alertService';

interface MCQ {
  id: number;
  question: string;
  options: string[];
  correct_answer: string;
  course?: string | number;
}

export default function MCQScreen({ navigation }: any) {
  const [mcqs, setMcqs] = useState<MCQ[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [selectedAnswers, setSelectedAnswers] = useState<{
    [key: number]: string;
  }>({});
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [alertVisible, setAlertVisible] = useState(false);
  const [alertTitle, setAlertTitle] = useState('');
  const [alertMessage, setAlertMessage] = useState('');

  useEffect(() => {
    loadMCQs();
    void checkSubscription();
  }, []);

  const loadMCQs = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get('mcq/');
      const rawMcqs = response.data?.results || response.data || [];
      const normalized = (Array.isArray(rawMcqs) ? rawMcqs : []).map((item: any) => {
        const optionMap: Record<string, string> = {
          A: item.option_a,
          B: item.option_b,
          C: item.option_c,
          D: item.option_d,
        };
        return {
          id: item.id,
          question: item.question,
          options: [item.option_a, item.option_b, item.option_c, item.option_d].filter(Boolean),
          correct_answer: optionMap[item.correct_option] || item.correct_answer || '',
          course: item.course,
        } as MCQ;
      });
      setMcqs(normalized);
    } catch (error) {
      console.error('Error loading MCQs:', error);
      showAlert('Error', 'Failed to load MCQs');
    } finally {
      setLoading(false);
    }
  };

  const checkSubscription = async () => {
    try {
      const local = await AsyncStorage.getItem('is_subscribed');
      setIsSubscribed(local === 'true');
    } catch (e) {
      console.warn('Failed to read subscription status', e);
      setIsSubscribed(false);
    }
  };

  const handleSelectAnswer = (mcqId: number, option: string) => {
    if (!submitted) {
      setSelectedAnswers({ ...selectedAnswers, [mcqId]: option });
    }
  };

  const handleSubmit = async () => {
    try {
      let correctCount = 0;
      mcqs.forEach((mcq) => {
        if (selectedAnswers[mcq.id] === mcq.correct_answer) {
          correctCount++;
        }
      });

      setScore(correctCount);
      setSubmitted(true);
      setAlertTitle('Quiz Submitted');
      setAlertMessage(`You got ${correctCount} out of ${mcqs.length} correct!`);
      setAlertVisible(true);
    } catch (error) {
      console.error('Error submitting MCQ:', error);
      setAlertTitle('Error');
      setAlertMessage('Failed to submit quiz');
      setAlertVisible(true);
    }
  };

  const handleReset = () => {
    setSelectedAnswers({});
    setSubmitted(false);
    setScore(0);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator size="large" color="#7c3aed" />
      </SafeAreaView>
    );
  }

  if (!isSubscribed) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }}>
          <Text style={{ fontSize: 18, fontWeight: '700', marginBottom: 12 }}>Locked</Text>
          <Text style={{ color: '#64748b', textAlign: 'center', marginBottom: 20 }}>
            MCQ quizzes are available after applying a coupon or subscribing.
          </Text>
          <TouchableOpacity
            style={{ backgroundColor: '#7c3aed', paddingVertical: 12, paddingHorizontal: 20, borderRadius: 8 }}
            onPress={() => navigation?.navigate('MainTabs', { screen: 'Home', params: { screen: 'Subscription' } })}
          >
            <Text style={{ color: '#fff', fontWeight: '700' }}>Go to Subscription</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.content}>
        <Text style={styles.header}>📚 MCQ Quiz</Text>

        {mcqs.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No MCQs available</Text>
          </View>
        ) : (
          <>
            {mcqs.map((mcq, index) => (
              <View key={mcq.id} style={styles.mcqCard}>
                <View style={styles.questionHeader}>
                  <View
                    style={[
                      styles.questionNumber,
                      submitted &&
                        selectedAnswers[mcq.id] === mcq.correct_answer &&
                        styles.correctBg,
                      submitted &&
                        selectedAnswers[mcq.id] !== mcq.correct_answer &&
                        styles.wrongBg,
                    ]}
                  >
                    <Text style={styles.questionNumberText}>{index + 1}</Text>
                  </View>
                  <Text style={styles.question}>{mcq.question}</Text>
                </View>

                <View style={styles.optionsContainer}>
                  {mcq.options.map((option, optionIndex) => {
                    const isSelected = selectedAnswers[mcq.id] === option;
                    const isCorrect = option === mcq.correct_answer;
                    const shouldShowCorrect =
                      submitted && isCorrect;
                    const shouldShowIncorrect =
                      submitted && isSelected && !isCorrect;

                    return (
                      <TouchableOpacity
                        key={optionIndex}
                        onPress={() =>
                          handleSelectAnswer(mcq.id, option)
                        }
                        style={[
                          styles.option,
                          isSelected && styles.selectedOption,
                          shouldShowCorrect && styles.correctOption,
                          shouldShowIncorrect && styles.incorrectOption,
                        ]}
                        disabled={submitted}
                      >
                        <View
                          style={[
                            styles.radioButton,
                            isSelected && styles.radioButtonSelected,
                          ]}
                        >
                          {isSelected && (
                            <View style={styles.radioButtonInner} />
                          )}
                        </View>
                        <Text style={styles.optionText}>{option}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ))}

            {submitted && (
              <View style={styles.scoreCard}>
                <Text style={styles.scoreLabel}>Your Score</Text>
                <Text style={styles.scoreValue}>
                  {score} / {mcqs.length}
                </Text>
                <Text style={styles.scorePercentage}>
                  {Math.round((score / mcqs.length) * 100)}%
                </Text>
              </View>
            )}

            <TouchableOpacity
              style={[
                styles.button,
                submitted && styles.buttonSecondary,
              ]}
              onPress={submitted ? handleReset : handleSubmit}
            >
              <Text style={styles.buttonText}>
                {submitted ? 'Retake Quiz' : 'Submit Quiz'}
              </Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
      <ModalAlert visible={alertVisible} title={alertTitle} message={alertMessage} onClose={() => setAlertVisible(false)} />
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
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#64748b',
  },
  mcqCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  questionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  questionNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#ede9fe',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  questionNumberText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#7c3aed',
  },
  correctBg: {
    backgroundColor: '#dcfce7',
  },
  wrongBg: {
    backgroundColor: '#fee2e2',
  },
  question: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    flex: 1,
    lineHeight: 24,
  },
  optionsContainer: {
    gap: 10,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#e2e8f0',
    backgroundColor: '#fff',
  },
  selectedOption: {
    borderColor: '#7c3aed',
    backgroundColor: '#f5f3ff',
  },
  correctOption: {
    borderColor: '#22c55e',
    backgroundColor: '#f0fdf4',
  },
  incorrectOption: {
    borderColor: '#ef4444',
    backgroundColor: '#fef2f2',
  },
  radioButton: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#cbd5e1',
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioButtonSelected: {
    borderColor: '#7c3aed',
  },
  radioButtonInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#7c3aed',
  },
  optionText: {
    fontSize: 14,
    color: '#475569',
    flex: 1,
  },
  scoreCard: {
    backgroundColor: '#ede9fe',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    marginBottom: 16,
  },
  scoreLabel: {
    fontSize: 16,
    color: '#6d28d9',
    marginBottom: 8,
  },
  scoreValue: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#7c3aed',
  },
  scorePercentage: {
    fontSize: 18,
    color: '#7c3aed',
    marginTop: 8,
  },
  button: {
    backgroundColor: '#7c3aed',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 24,
  },
  buttonSecondary: {
    backgroundColor: '#06b6d4',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});
