import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  SafeAreaView,
  Image,
} from 'react-native';
import { showAlert } from '../services/alertService';
import { fetchCourses, CourseItem, VideoItem } from '../services/courseService';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface VideoWithCourse extends VideoItem {
  courseTitle: string;
  courseId: number;
}

type VideoFilter = 'all' | 'recent' | 'bookmarked';

const BOOKMARK_STORAGE_KEY = 'bookmarked_videos';

export default function VideoScreen({ navigation, route }: any) {
  const [videos, setVideos] = useState<VideoWithCourse[]>([]);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<VideoFilter>('all');
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [selectedCourseId, setSelectedCourseId] = useState<number | 'all'>('all');
  const [bookmarkedVideoIds, setBookmarkedVideoIds] = useState<number[]>([]);

  useEffect(() => {
    loadVideos();
    void checkSubscription();
    void loadBookmarks();
  }, []);

  useEffect(() => {
    const routeCourseId = route?.params?.selectedCourseId;
    setSelectedCourseId(routeCourseId ?? 'all');
  }, [route?.params?.selectedCourseId]);

  const loadVideos = async () => {
    try {
      setLoading(true);
      const courses = await fetchCourses();
      setCourses(courses);
      const allVideos: VideoWithCourse[] = [];

      courses.forEach((course: CourseItem) => {
        if (course.videos && Array.isArray(course.videos)) {
          course.videos.forEach((video: VideoItem) => {
            allVideos.push({
              ...video,
              courseTitle: course.title,
              courseId: course.id,
            });
          });
        }
      });

      setVideos(allVideos);
    } catch (error) {
      console.error('Error loading videos:', error);
      showAlert('Error', 'Failed to load videos');
    } finally {
      setLoading(false);
    }
  };

  const loadBookmarks = async () => {
    try {
      const storedBookmarks = await AsyncStorage.getItem(BOOKMARK_STORAGE_KEY);
      const parsedBookmarks = storedBookmarks ? JSON.parse(storedBookmarks) : [];

      if (Array.isArray(parsedBookmarks)) {
        setBookmarkedVideoIds(parsedBookmarks.filter((id) => typeof id === 'number'));
      }
    } catch (error) {
      console.warn('Failed to load bookmarked videos', error);
      setBookmarkedVideoIds([]);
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

  const formatDuration = (durationSeconds?: number) => {
    if (!durationSeconds) return 'N/A';
    const minutes = Math.floor(durationSeconds / 60);
    const seconds = durationSeconds % 60;
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  };

  const isBookmarked = (videoId: number) => bookmarkedVideoIds.includes(videoId);

  const toggleBookmark = async (videoId: number) => {
    try {
      const nextBookmarks = bookmarkedVideoIds.includes(videoId)
        ? bookmarkedVideoIds.filter((id) => id !== videoId)
        : [...bookmarkedVideoIds, videoId];

      setBookmarkedVideoIds(nextBookmarks);
      await AsyncStorage.setItem(BOOKMARK_STORAGE_KEY, JSON.stringify(nextBookmarks));
    } catch (error) {
      console.warn('Failed to update bookmarked videos', error);
    }
  };

  const filteredVideos = videos
    .filter((video) => selectedCourseId === 'all' || video.courseId === selectedCourseId)
    .filter((video) => {
      if (filter === 'bookmarked') {
        return isBookmarked(video.id);
      }

      return true;
    })
    .sort((left, right) => {
      if (filter !== 'recent') {
        return 0;
      }

      return (right.id || 0) - (left.id || 0);
    });

  const handlePlayVideo = (video: VideoWithCourse) => {
    navigation?.navigate('VideoPlayer', {
      videoUrl: video.video_url,
      title: video.title,
      description: video.description,
      duration: formatDuration(video.duration),
      courseTitle: video.courseTitle,
    });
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
            Videos are available after applying a coupon or subscribing.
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
      <View style={styles.header}>
        <Text style={styles.headerTitle}>📹 Video Courses</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.courseFilterScroll}
        contentContainerStyle={styles.courseFilterContainer}
      >
        <TouchableOpacity
          style={[
            styles.courseFilterTab,
            selectedCourseId === 'all' && styles.courseFilterTabActive,
          ]}
          onPress={() => setSelectedCourseId('all')}
        >
          <Text
            style={[
              styles.courseFilterText,
              selectedCourseId === 'all' && styles.courseFilterTextActive,
            ]}
          >
            All Courses
          </Text>
        </TouchableOpacity>

        {courses.map((course) => (
          <TouchableOpacity
            key={course.id}
            style={[
              styles.courseFilterTab,
              selectedCourseId === course.id && styles.courseFilterTabActive,
            ]}
            onPress={() => setSelectedCourseId(course.id)}
          >
            <Text
              style={[
                styles.courseFilterText,
                selectedCourseId === course.id && styles.courseFilterTextActive,
              ]}
              numberOfLines={1}
            >
              {course.title}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Filter Tabs */}
      <View style={styles.filterContainer}>
        <TouchableOpacity
          style={[
            styles.filterTab,
            filter === 'all' && styles.filterTabActive,
          ]}
          onPress={() => setFilter('all')}
        >
          <Text
            style={[
              styles.filterTabText,
              filter === 'all' && styles.filterTabTextActive,
            ]}
          >
            All
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.filterTab,
            filter === 'recent' && styles.filterTabActive,
          ]}
          onPress={() => setFilter('recent')}
        >
          <Text
            style={[
              styles.filterTabText,
              filter === 'recent' && styles.filterTabTextActive,
            ]}
          >
            Recent
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.filterTab,
            filter === 'bookmarked' && styles.filterTabActive,
          ]}
          onPress={() => setFilter('bookmarked')}
        >
          <Text
            style={[
              styles.filterTabText,
              filter === 'bookmarked' &&
                styles.filterTabTextActive,
            ]}
          >
            Bookmarked
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {filteredVideos.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🎬</Text>
            <Text style={styles.emptyText}>
              {filter === 'bookmarked'
                ? 'No bookmarked videos yet'
                : 'No videos available for this course'}
            </Text>
          </View>
        ) : (
          <View style={styles.videosGrid}>
            {filteredVideos.map((video, index) => (
              <TouchableOpacity
                key={index}
                style={styles.videoCard}
                onPress={() => handlePlayVideo(video)}
              >
                <View style={styles.videoThumbnail}>
                  {video.thumbnail_url ? (
                    <Image
                      source={{ uri: video.thumbnail_url }}
                      style={styles.thumbnailImage}
                    />
                  ) : (
                    <View style={styles.thumbnailPlaceholder}>
                      <Text style={styles.playIcon}>▶️</Text>
                    </View>
                  )}
                  <View style={styles.durationBadge}>
                    <Text style={styles.durationText}>
                      {formatDuration(video.duration)}
                    </Text>
                  </View>
                </View>

                <View style={styles.videoInfo}>
                  <Text style={styles.videoTitle} numberOfLines={2}>
                    {video.title}
                  </Text>
                  <Text style={styles.courseName} numberOfLines={1}>
                    {video.courseTitle}
                  </Text>
                  {video.description && (
                    <Text
                      style={styles.videoDescription}
                      numberOfLines={2}
                    >
                      {video.description}
                    </Text>
                  )}

                  <View style={styles.videoMeta}>
                    <TouchableOpacity
                      style={[
                        styles.bookmarkBtn,
                        isBookmarked(video.id) && styles.bookmarkBtnActive,
                      ]}
                      onPress={() => toggleBookmark(video.id)}
                    >
                      <Text style={styles.bookmarkBtnText}>
                        {isBookmarked(video.id) ? '🔖 Bookmarked' : '🔖 Bookmark'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  courseFilterScroll: {
    height: 54,
    maxHeight: 54,
  },
  courseFilterContainer: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
    alignItems: 'flex-start',
  },
  courseFilterTab: {
    paddingHorizontal: 14,
    paddingVertical: 0,
    borderRadius: 18,
    marginRight: 8,
    backgroundColor: '#e2e8f0',
    maxWidth: 180,
    height: 34,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  courseFilterTabActive: {
    backgroundColor: '#1e293b',
  },
  courseFilterText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
    includeFontPadding: false,
  },
  courseFilterTextActive: {
    color: '#fff',
  },
  filterTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 8,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
  },
  filterTabActive: {
    backgroundColor: '#7c3aed',
  },
  filterTabText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748b',
  },
  filterTabTextActive: {
    color: '#fff',
  },
  content: {
    flex: 1,
    padding: 12,
  },
  videosGrid: {
    gap: 12,
  },
  videoCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    marginBottom: 8,
  },
  videoThumbnail: {
    position: 'relative',
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: '#e2e8f0',
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
  },
  thumbnailPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#cbd5e1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  playIcon: {
    fontSize: 40,
  },
  durationBadge: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  durationText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  videoInfo: {
    padding: 12,
  },
  videoTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 4,
    lineHeight: 20,
  },
  courseName: {
    fontSize: 12,
    color: '#7c3aed',
    fontWeight: '500',
    marginBottom: 4,
  },
  videoDescription: {
    fontSize: 12,
    color: '#64748b',
    marginBottom: 8,
    lineHeight: 16,
  },
  videoMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bookmarkBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  bookmarkBtnActive: {
    backgroundColor: '#fef3c7',
    borderColor: '#f59e0b',
  },
  bookmarkBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 60,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 16,
    color: '#64748b',
  },
});
