import React, { useState } from 'react';
import {
  ActivityIndicator,
  View,
  Text,
  Alert,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Image,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { fetchCourses, CourseItem } from '../services/courseService';
import { normalizeApiMediaUrl } from '../config/api';

interface CourseCard extends CourseItem {
  videoCount?: number;
}

export default function HomeScreen({ navigation }: any) {
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [userName, setUserName] = useState('Learner');
  const [courses, setCourses] = useState<CourseCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [hideUpgrade, setHideUpgrade] = useState(false);
  const totalVideos = courses.reduce((sum, course) => sum + (course.videoCount || 0), 0);

  useFocusEffect(
    React.useCallback(() => {
      void loadAuthState();
      void loadCourses();
    }, [])
  );

  const loadAuthState = async () => {
    try {
      const subscribedValue = await AsyncStorage.getItem('is_subscribed');
      const storedUserName = await AsyncStorage.getItem('user_name');
      const userEmail = await AsyncStorage.getItem('user_email');
      const hide = await AsyncStorage.getItem('hide_upgrade_banner');

      setIsSubscribed(subscribedValue === 'true');
      setHideUpgrade(hide === 'true');
      if (storedUserName) {
        setUserName(storedUserName);
      } else if (userEmail) {
        setUserName(userEmail.split('@')[0]);
      }
    } catch (error) {
      console.error('Error loading auth state:', error);
    }
  };

  const loadCourses = async () => {
    try {
      setLoading(true);
      const fetchedCourses = await fetchCourses();

      const coursesWithVideoCount = fetchedCourses.map(
        (course: CourseItem) => ({
          ...course,
          videoCount: course.videos?.length || 0,
        })
      );

      setCourses(coursesWithVideoCount);
    } catch (error) {
      console.error('Error loading courses:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#7c3aed" />
          <Text style={styles.loadingText}>Loading courses...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>👋 Welcome back</Text>
            <Text style={styles.userName}>{userName}!</Text>
          </View>
          {isSubscribed && (
            <View style={styles.premiumBadge}>
              <Text style={styles.premiumText}>✨ PRO</Text>
            </View>
          )}
        </View>

        {/* Stats Cards */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statIcon}>📚</Text>
            <Text style={styles.statValue}>{courses.length}</Text>
            <Text style={styles.statLabel}>Courses</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statIcon}>🎬</Text>
            <Text style={styles.statValue}>{totalVideos}</Text>
            <Text style={styles.statLabel}>Lessons</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statIcon}>{isSubscribed ? '✨' : '🔒'}</Text>
            <Text style={styles.statValue}>{isSubscribed ? 'PRO' : 'FREE'}</Text>
            <Text style={styles.statLabel}>Access</Text>
          </View>
        </View>

        {/* Subscription Status */}
        {!isSubscribed && !hideUpgrade && (
          <View style={styles.upgradeRow}>
            <TouchableOpacity
              style={styles.upgradeCard}
              onPress={() => navigation.navigate('Subscription')}
            >
              <View>
                <Text style={styles.upgradeTitle}>🚀 Unlock Premium</Text>
                <Text style={styles.upgradeSubtitle}>
                  Get access to all courses, MCQ tests & more
                </Text>
              </View>
              <Text style={styles.upgradeArrow}>→</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={async () => { setHideUpgrade(true); await AsyncStorage.setItem('hide_upgrade_banner','true'); }} style={styles.dismissBtn}>
              <Text style={styles.dismissText}>✕</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Featured Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Featured Courses</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Video')}>
              <Text style={styles.seeAllLink}>See All →</Text>
            </TouchableOpacity>
          </View>

          {courses.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>No courses available yet</Text>
            </View>
          ) : (
            courses.slice(0, 3).map((course, index) => (
              <TouchableOpacity
                key={index}
                style={styles.courseCard}
                onPress={() =>
                  navigation.navigate('Video', {
                    selectedCourseId: course.id,
                    selectedCourseTitle: course.title,
                  })
                }
              >
                <View style={styles.courseCardContent}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.courseName}>{course.title}</Text>
                    <Text
                      style={styles.courseDescription}
                      numberOfLines={2}
                    >
                      {course.description || 'Master AI concepts'}
                    </Text>
                    <View style={styles.courseFooter}>
                      <Text style={styles.videoCount}>
                        📹 {course.videoCount} videos
                      </Text>
                      {(course as any).level && (
                        <Text style={styles.courseLevel}>
                          Level: {(course as any).level}
                        </Text>
                      )}
                    </View>
                  </View>
                  <View style={styles.courseThumbWrap}>
                    {normalizeApiMediaUrl(course.thumbnail_url) ? (
                      <Image
                        source={{ uri: normalizeApiMediaUrl(course.thumbnail_url) as string }}
                        style={styles.courseThumb}
                      />
                    ) : (
                      <View
                        style={[
                          styles.courseIndicator,
                          {
                            backgroundColor: getColorByIndex(index),
                          },
                        ]}
                      >
                        <Text style={styles.indicatorText}>{index + 1}</Text>
                      </View>
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionsGrid}>
            <TouchableOpacity
              style={styles.actionCard}
              onPress={() => navigation.navigate('Video')}
            >
              <Text style={styles.actionIcon}>📹</Text>
              <Text style={styles.actionLabel}>Watch Videos</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionCard}
              onPress={() => navigation.navigate('MCQ')}
            >
              <Text style={styles.actionIcon}>📚</Text>
              <Text style={styles.actionLabel}>Take Quiz</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionCard}
              onPress={() => navigation.getParent?.()?.navigate('AI')}
            >
              <Text style={styles.actionIcon}>🤖</Text>
              <Text style={styles.actionLabel}>AI Assistant</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionCard}
              onPress={() => navigation.navigate('Account')}
            >
              <Text style={styles.actionIcon}>👤</Text>
              <Text style={styles.actionLabel}>My Account</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionCard}
              onPress={() => navigation.navigate('Subscription')}
            >
              <Text style={styles.actionIcon}>💳</Text>
              <Text style={styles.actionLabel}>Upgrade Plan</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Tips Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>💡 Learning Tips</Text>
          <View style={styles.tipCard}>
            <Text style={styles.tipTitle}>Consistency is key</Text>
            <Text style={styles.tipText}>
              Try to complete at least one video per day for best results
            </Text>
          </View>
          <View style={styles.tipCard}>
            <Text style={styles.tipTitle}>Take notes</Text>
            <Text style={styles.tipText}>
              Jot down key concepts while watching videos
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const getColorByIndex = (index: number) => {
  const colors = ['#7c3aed', '#06b6d4', '#ec4899'];
  return colors[index % colors.length];
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  content: {
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#64748b',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  greeting: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 4,
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  premiumBadge: {
    backgroundColor: '#fef3c7',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  premiumText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#d97706',
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  statIcon: {
    fontSize: 24,
    marginBottom: 8,
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  statLabel: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 4,
  },
  upgradeRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  upgradeCard: {
    flex: 1,
    backgroundColor: '#7c3aed',
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dismissBtn: { marginLeft: 8, backgroundColor: '#fff', width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  dismissText: { fontSize: 16, color: '#6b7280' },
  upgradeTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#fff',
  },
  upgradeSubtitle: {
    fontSize: 12,
    color: '#ede9fe',
    marginTop: 4,
  },
  upgradeArrow: {
    fontSize: 20,
    color: '#fff',
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  seeAllLink: {
    fontSize: 13,
    color: '#7c3aed',
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 14,
    color: '#64748b',
  },
  courseCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  courseCardContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  courseName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 4,
  },
  courseDescription: {
    fontSize: 12,
    color: '#64748b',
    marginBottom: 8,
    lineHeight: 16,
  },
  courseFooter: {
    flexDirection: 'row',
    gap: 12,
  },
  videoCount: {
    fontSize: 12,
    color: '#7c3aed',
    fontWeight: '500',
  },
  courseLevel: {
    fontSize: 12,
    color: '#64748b',
  },
  courseIndicator: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  courseThumbWrap: {
    width: 72,
    height: 72,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  courseThumb: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  indicatorText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  actionCard: {
    width: '48%',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    aspectRatio: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  actionIcon: {
    fontSize: 28,
    marginBottom: 8,
  },
  actionLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1e293b',
    textAlign: 'center',
  },
  tipCard: {
    backgroundColor: '#ede9fe',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#7c3aed',
  },
  tipTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#7c3aed',
    marginBottom: 4,
  },
  tipText: {
    fontSize: 12,
    color: '#5b21b6',
    lineHeight: 16,
  },
});
