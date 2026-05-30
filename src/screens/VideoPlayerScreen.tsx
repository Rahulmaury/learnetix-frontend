import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
  ScrollView,
  ActivityIndicator,
  StatusBar,
  TextInput,
  Dimensions,
  Pressable,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoute, useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchCourses } from '../services/courseService';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import Ionicons from 'react-native-vector-icons/Ionicons';

import Video, {
  OnLoadData,
  OnProgressData,
} from 'react-native-video';

import Orientation from 'react-native-orientation-locker';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const speedOptions = [0.75, 1, 1.25, 1.5, 2];

// Define navigation param types
type VideoPlayerParams = {
  title?: string;
  description?: string;
  courseTitle?: string;
  duration?: number;
  videoUrl?: string;
  nextLesson?: {
    title: string;
    description: string;
    duration: number;
    courseTitle: string;
    videoUrl: string | undefined;
  };
};

// Define types for states
interface Note {
  id: string;
  text: string;
  timestamp: number;
}

interface NextLessonType {
  title: string;
  description: string;
  duration: number;
  courseTitle: string;
  videoUrl: string | undefined;
}

export default function VideoPlayerScreen() {
  const route = useRoute();
  const navigation = useNavigation();

  const params = route.params as VideoPlayerParams | undefined;
  
  const {
    title = 'Video',
    description = 'This lesson is available after login or subscription.',
    courseTitle = 'Learnetix Course',
    duration,
    videoUrl,
    nextLesson,
  } = params || {};

  const playerRef = useRef<any>(null);
  const controlsTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [paused, setPaused] = useState<boolean>(false);
  const [isBuffering, setIsBuffering] = useState<boolean>(false);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [videoDuration, setVideoDuration] = useState<number>(0);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [speedMenuOpen, setSpeedMenuOpen] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [showControls, setShowControls] = useState<boolean>(true);
  const [notes, setNotes] = useState<Note[]>([]);
  const [noteInput, setNoteInput] = useState<string>('');
  const [derivedNextLesson, setDerivedNextLesson] = useState<NextLessonType | null>(null);

  const hideControlsAfterDelay = () => {
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => {
      if (!paused) setShowControls(false);
    }, 3000);
  };

  const handleShowControls = () => {
    setShowControls(true);
    hideControlsAfterDelay();
  };

  const toggleControls = () => {
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    setShowControls(prev => {
      const next = !prev;
      if (next && !paused) hideControlsAfterDelay();
      return next;
    });
  };

  const loadNotesFromStorage = async () => {
    try {
      const storageKey = `video_notes_${videoUrl}`;
      const storedNotes = await AsyncStorage.getItem(storageKey);
      if (storedNotes) setNotes(JSON.parse(storedNotes));
    } catch (error) {
      console.error('Error loading notes:', error);
    }
  };

  const saveNotesToStorage = async (updatedNotes: Note[]) => {
    try {
      const storageKey = `video_notes_${videoUrl}`;
      await AsyncStorage.setItem(storageKey, JSON.stringify(updatedNotes));
    } catch (error) {
      console.error('Error saving notes:', error);
    }
  };

  useEffect(() => {
    loadNotesFromStorage();
    return () => {
      if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    };
  }, [videoUrl]);

  useEffect(() => {
    return () => Orientation.lockToPortrait();
  }, []);

  useEffect(() => {
    if (!paused && showControls) hideControlsAfterDelay();
  }, [paused]);

  useEffect(() => {
    let isMounted = true;
    const loadDerivedNextLesson = async () => {
      if (nextLesson) {
        setDerivedNextLesson(nextLesson);
        return;
      }
      try {
        const courses = await fetchCourses();
        let currentCourse = courses.find((course: any) => course.title === courseTitle);
        if (!currentCourse) {
          currentCourse = courses.find((course: any) =>
            (course.videos || []).some((video: any) => video.video_url === videoUrl)
          );
        }
        const courseVideos = currentCourse?.videos || [];
        const currentIndex = courseVideos.findIndex((video: any) => video.video_url === videoUrl);
        if (!isMounted || currentIndex < 0 || currentIndex + 1 >= courseVideos.length) {
          setDerivedNextLesson(null);
          return;
        }
        const nextVideo = courseVideos[currentIndex + 1];
        setDerivedNextLesson({
          title: nextVideo.title,
          description: nextVideo.description,
          duration: nextVideo.duration,
          courseTitle: currentCourse?.title || courseTitle,
          videoUrl: nextVideo.video_url ?? undefined,
        });
      } catch (error) {
        console.error('Error loading next lesson:', error);
        if (isMounted) setDerivedNextLesson(null);
      }
    };
    loadDerivedNextLesson();
    return () => { isMounted = false; };
  }, [courseTitle, nextLesson, videoUrl]);

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? `0${secs}` : secs}`;
  };

  const handleLoad = (data: OnLoadData) => {
    setVideoDuration(data.duration);
    setVideoError(null);
  };

  const handleProgress = (progress: OnProgressData) => {
    setCurrentTime(progress.currentTime);
  };

  const togglePlay = () => {
    setPaused(prev => !prev);
    handleShowControls();
  };

  const seekBy = (seconds: number) => {
    if (playerRef.current && videoDuration > 0) {
      const nextTime = Math.min(Math.max(currentTime + seconds, 0), videoDuration);
      playerRef.current.seek(nextTime);
      setCurrentTime(nextTime);
      handleShowControls();
    }
  };

  const changeSpeed = (speed: number) => {
    setPlaybackRate(speed);
    setSpeedMenuOpen(false);
  };

  const toggleFullscreen = () => {
    if (!isFullscreen) {
      Orientation.lockToLandscape();
      setIsFullscreen(true);
    } else {
      Orientation.lockToPortrait();
      setIsFullscreen(false);
    }
    setShowControls(true);
  };

  const addNote = async () => {
    if (noteInput.trim()) {
      const newNote: Note = {
        id: Date.now().toString(),
        text: noteInput.trim(),
        timestamp: Math.floor(currentTime),
      };
      const updatedNotes: Note[] = [newNote, ...notes];
      setNotes(updatedNotes);
      setNoteInput('');
      await saveNotesToStorage(updatedNotes);
    }
  };

  const deleteNote = async (noteId: string) => {
    const updatedNotes: Note[] = notes.filter((note: Note) => note.id !== noteId);
    setNotes(updatedNotes);
    await saveNotesToStorage(updatedNotes);
  };

  const formatNoteTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? `0${secs}` : secs}`;
  };

  // Fixed navigation function - using 'as any' to bypass TypeScript error
  const navigateToVideo = (videoParams: VideoPlayerParams) => {
    try {
      // Try to use replace if available
      if ((navigation as any).replace) {
        (navigation as any).replace('VideoPlayer', videoParams);
      } else {
        (navigation as any).navigate('VideoPlayer', videoParams);
      }
    } catch (error) {
      // Fallback navigation
      (navigation as any).navigate('VideoPlayer', videoParams);
    }
  };

  const currentNextLesson = nextLesson || derivedNextLesson;

  // Seek Bar Component
  const SeekBar = () => (
    <View style={styles.seekBarContainer}>
      <Text style={styles.seekTimeText}>{formatTime(currentTime)}</Text>
      <TouchableOpacity 
        style={styles.seekBarTrack}
        activeOpacity={0.8}
        onPress={(event) => {
          const { locationX } = event.nativeEvent;
          const trackWidth = SCREEN_WIDTH - 100;
          const percentage = locationX / trackWidth;
          const newTime = percentage * videoDuration;
          if (playerRef.current && videoDuration > 0) {
            playerRef.current.seek(newTime);
            setCurrentTime(newTime);
          }
        }}>
        <View style={[styles.seekBarProgress, { width: videoDuration ? `${(currentTime / videoDuration) * 100}%` : '0%' }]} />
        <View style={[styles.seekBarThumb, { left: videoDuration ? `${(currentTime / videoDuration) * 100}%` : '0%' }]} />
      </TouchableOpacity>
      <Text style={styles.seekTimeText}>{formatTime(videoDuration || 0)}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar hidden={isFullscreen} barStyle="light-content" />

      {!isFullscreen && (
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#0f172a" />
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {title}
          </Text>
        </View>
      )}

      <TouchableWithoutFeedback onPress={() => {
        toggleControls();
        setSpeedMenuOpen(false);
      }}>
        <View style={isFullscreen ? styles.fullscreenWrapper : styles.playerWrapper}>
          {videoUrl ? (
            <>
              <Video
                ref={playerRef}
                source={{ uri: videoUrl }}
                style={styles.videoPlayer}
                paused={paused}
                muted={isMuted}
                volume={1.0}
                rate={playbackRate}
                resizeMode="contain"
                ignoreSilentSwitch="ignore"
                onLoad={handleLoad}
                onProgress={handleProgress}
                onBuffer={({ isBuffering }: { isBuffering: boolean }) => setIsBuffering(isBuffering)}
                onEnd={() => {
                  setPaused(true);
                  setShowControls(true);
                }}
                onError={(err: any) => {
                  console.error(err);
                  setVideoError('Unable to load video/audio.');
                }}
                repeat={false}
              />

              {/* Fullscreen tap overlay - only visible when controls are HIDDEN */}
              {isFullscreen && !showControls && (
                <Pressable 
                  style={styles.fullscreenTapOverlay}
                  onPress={() => {
                    toggleControls();
                    setSpeedMenuOpen(false);
                  }}
                />
              )}

              {/* FULLSCREEN CONTROLS */}
              {showControls && isFullscreen && (
                <>
                  <Pressable
                    style={styles.overlayTapBackdrop}
                    onPress={() => {
                      toggleControls();
                      setSpeedMenuOpen(false);
                    }}
                  />

                  <View style={styles.overlayControls} pointerEvents="box-none">
      <View style={styles.topControls}>
        <TouchableOpacity onPress={toggleFullscreen} style={styles.topIconButton}>
          <Ionicons name="arrow-back" size={24} color="#ffffff" />
        </TouchableOpacity>
        <Text style={styles.fullscreenTitle} numberOfLines={1}>
          {title}
        </Text>
        <TouchableOpacity style={styles.topIconButton}>
          <Ionicons name="settings-outline" size={24} color="#ffffff" />
        </TouchableOpacity>
      </View>

      <View style={styles.centerControls}>
        <TouchableOpacity onPress={() => seekBy(-10)} style={styles.controlCircle} activeOpacity={0.7}>
          <MaterialIcons name="replay-10" size={34} color="#ffffff" />
        </TouchableOpacity>

        <TouchableOpacity onPress={togglePlay} style={styles.playCircle} activeOpacity={0.8}>
          <Ionicons name={paused ? "play-circle" : "pause-circle"} size={72} color="#7c3aed" />
        </TouchableOpacity>

        <TouchableOpacity onPress={() => seekBy(10)} style={styles.controlCircle} activeOpacity={0.7}>
          <MaterialIcons name="forward-10" size={34} color="#ffffff" />
        </TouchableOpacity>
      </View>

      {/* ==================== UPDATED BOTTOM CONTROLS ==================== */}
      <View style={styles.fullscreenBottomControls}>
        <View style={styles.progressRow}>
          <Text style={styles.timeText}>{formatTime(currentTime)}</Text>
          <View style={styles.progressBarContainer}>
            <View style={[styles.progressBarFill, { width: videoDuration ? `${(currentTime / videoDuration) * 100}%` : '0%' }]} />
          </View>
          <Text style={styles.timeText}>{formatTime(videoDuration || 0)}</Text>
        </View>

        <View style={styles.bottomRowWithNext}>
          <View style={styles.bottomActions}>
            <TouchableOpacity onPress={() => setIsMuted(!isMuted)} style={styles.smallButton}>
              <Ionicons name={isMuted ? "volume-mute" : "volume-high"} size={20} color="#ffffff" />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setSpeedMenuOpen(!speedMenuOpen)} style={styles.smallButton}>
              <Text style={styles.smallButtonText}>{playbackRate}x</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={toggleFullscreen} style={styles.smallButton}>
              <Ionicons name="expand-outline" size={20} color="#ffffff" />
            </TouchableOpacity>
          </View>

        </View>
      </View>

      {speedMenuOpen && (
        <View style={styles.speedMenu}>
          {speedOptions.map(speed => (
            <TouchableOpacity key={speed} onPress={() => changeSpeed(speed)} style={styles.speedOption}>
              <Text style={[styles.speedOptionText, playbackRate === speed && styles.speedOptionTextActive]}>
                {speed}x
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  </>
)}
              {isBuffering && (
                <View style={styles.bufferOverlay}>
                  <ActivityIndicator size="large" color="#7c3aed" />
                  <Text style={styles.bufferText}>Buffering...</Text>
                </View>
              )}
            </>
          ) : (
            <View style={styles.videoFallback}>
              <Ionicons name="videocam-off-outline" size={48} color="#64748b" />
              <Text style={styles.videoFallbackText}>No playable video source available.</Text>
            </View>
          )}
        </View>
      </TouchableWithoutFeedback>

      {/* PORTRAIT MODE CONTROLS */}
      {!isFullscreen && (
        <View style={styles.portraitControlsContainer}>
          <SeekBar />
          
          <View style={styles.portraitControlsBar}>
            <TouchableOpacity onPress={() => seekBy(-10)} style={styles.portraitIconButton} activeOpacity={0.7}>
              <MaterialIcons name="replay-10" size={26} color="#475569" />
            </TouchableOpacity>

            <TouchableOpacity onPress={togglePlay} style={styles.portraitPlayButton} activeOpacity={0.8}>
              <Ionicons name={paused ? "play" : "pause"} size={32} color="#ffffff" />
            </TouchableOpacity>

            <TouchableOpacity onPress={() => seekBy(10)} style={styles.portraitIconButton} activeOpacity={0.7}>
              <MaterialIcons name="forward-10" size={26} color="#475569" />
            </TouchableOpacity>

            <View style={styles.portraitActionButtons}>
              <TouchableOpacity onPress={() => setIsMuted(!isMuted)} style={styles.portraitSmallIconButton}>
                <Ionicons name={isMuted ? "volume-mute" : "volume-medium"} size={20} color="#475569" />
              </TouchableOpacity>

              <TouchableOpacity onPress={() => setSpeedMenuOpen(!speedMenuOpen)} style={styles.portraitSmallIconButton}>
                <Text style={styles.portraitSpeedText}>{playbackRate}x</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={toggleFullscreen} style={styles.portraitSmallIconButton}>
                <Ionicons name="expand-outline" size={20} color="#475569" />
              </TouchableOpacity>
            </View>
          </View>

          {speedMenuOpen && (
            <View style={styles.portraitSpeedMenu}>
              {speedOptions.map(speed => (
                <TouchableOpacity key={speed} onPress={() => changeSpeed(speed)} style={styles.portraitSpeedOption}>
                  <Text style={[styles.portraitSpeedOptionText, playbackRate === speed && styles.portraitSpeedOptionTextActive]}>
                    {speed}x
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      )}

      {videoError && (
        <View style={styles.errorBox}>
          <Ionicons name="alert-circle-outline" size={20} color="#b91c1c" />
          <Text style={styles.errorText}>{videoError}</Text>
        </View>
      )}

      {!isFullscreen && (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Text style={styles.courseLabel}>{courseTitle}</Text>
          <Text style={styles.videoTitle}>{title}</Text>
          
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Ionicons name="time-outline" size={16} color="#64748b" />
              <Text style={styles.duration}>{videoDuration ? formatTime(videoDuration) : duration || 'N/A'}</Text>
            </View>
          </View>

          <Text style={styles.description}>{description}</Text>

          {/* NOTES SECTION */}
          <View style={styles.notesSection}>
            <Text style={styles.sectionTitle}>
              <Ionicons name="create-outline" size={20} color="#0f172a" /> My Notes
            </Text>

            <View style={styles.noteInputContainer}>
              <TextInput
                style={styles.noteInput}
                placeholder="Add a note at this timestamp..."
                placeholderTextColor="#94a3b8"
                value={noteInput}
                onChangeText={setNoteInput}
                multiline
                maxLength={200}
              />
              <TouchableOpacity style={styles.addNoteButton} onPress={addNote} disabled={!noteInput.trim()}>
                <Ionicons name="save-outline" size={20} color="#ffffff" />
              </TouchableOpacity>
            </View>

            {notes.length > 0 ? (
              <View style={styles.notesList}>
                {notes.map((note: Note) => (
                  <View key={note.id} style={styles.noteItem}>
                    <View style={styles.noteContent}>
                      <TouchableOpacity onPress={() => seekBy(note.timestamp - currentTime)}>
                        <Text style={styles.noteTimestamp}>
                          <Ionicons name="time-outline" size={12} color="#7c3aed" /> {formatNoteTime(note.timestamp)}
                        </Text>
                      </TouchableOpacity>
                      <Text style={styles.noteText}>{note.text}</Text>
                    </View>
                    <TouchableOpacity onPress={() => deleteNote(note.id)} style={styles.deleteNoteButton}>
                      <Ionicons name="close-circle" size={20} color="#ef4444" />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            ) : (
              <Text style={styles.noNotesText}>No notes yet. Add one to get started!</Text>
            )}
          </View>

        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    flexDirection: 'row',
    padding: 16,
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    color: '#0f172a',
    fontSize: 18,
    marginLeft: 12,
    fontWeight: '600',
    flex: 1,
  },
  playerWrapper: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  fullscreenWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
    backgroundColor: '#000',
    zIndex: 999,
    elevation: 999,
  },
  videoPlayer: {
    width: '100%',
    height: '100%',
    backgroundColor: '#000',
  },
  overlayControls: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'space-between',
    backgroundColor: 'rgba(0,0,0,0.5)',
    zIndex: 9999,
    elevation: 9999,
    padding: 20,
  },
  overlayTapBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9998,
    elevation: 9998,
  },
  fullscreenTapOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 99,
    elevation: 99,
  },
  fullscreenBottomControls: {
    marginTop: 'auto',
    width: '100%',
    marginBottom: 20,
  },
  topControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  topIconButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullscreenTitle: {
    color: '#ffffff',
    flex: 1,
    marginHorizontal: 12,
    fontSize: 16,
    fontWeight: '600',
  },
  centerControls: {
    position: 'absolute',
    top: '50%',
    left: 0,
    right: 0,
    transform: [{ translateY: -40 }],
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignItems: 'center',
    zIndex: 99999,
    elevation: 99999,
  },
  controlCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  playCircle: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  timeText: {
    color: '#ffffff',
    fontSize: 12,
    width: 45,
  },
  progressBarContainer: {
    flex: 1,
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 2,
    marginHorizontal: 10,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#7c3aed',
  },
  bottomActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  smallButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  smallButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 13,
  },
  bufferOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  bufferText: {
    color: '#ffffff',
    marginTop: 12,
  },
  videoFallback: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#e2e8f0',
  },
  videoFallbackText: {
    color: '#64748b',
    fontSize: 16,
    marginTop: 12,
  },
  errorBox: {
    marginHorizontal: 16,
    marginTop: 12,
    padding: 12,
    backgroundColor: '#fef2f2',
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  errorText: {
    color: '#b91c1c',
    fontSize: 14,
    flex: 1,
  },
  speedMenu: {
    position: 'absolute',
    right: 16,
    bottom: 100,
    backgroundColor: '#1e293b',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 8,
    minWidth: 80,
  },
  speedOption: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  speedOptionText: {
    color: '#94a3b8',
    fontSize: 14,
    textAlign: 'center',
  },
  speedOptionTextActive: {
    color: '#7c3aed',
    fontWeight: '700',
  },
  portraitControlsContainer: {
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  seekBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  seekTimeText: {
    color: '#475569',
    fontSize: 12,
    width: 40,
  },
  seekBarTrack: {
    flex: 1,
    height: 4,
    backgroundColor: '#e2e8f0',
    borderRadius: 2,
    marginHorizontal: 10,
    justifyContent: 'center',
    position: 'relative',
  },
  seekBarProgress: {
    height: '100%',
    backgroundColor: '#7c3aed',
    borderRadius: 2,
  },
  seekBarThumb: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#7c3aed',
    marginLeft: -6,
  },
  portraitControlsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  portraitIconButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  portraitPlayButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#7c3aed',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#7c3aed',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  portraitActionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  portraitSmallIconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  portraitSpeedText: {
    color: '#475569',
    fontSize: 12,
    fontWeight: '600',
  },
  portraitSpeedMenu: {
    position: 'absolute',
    bottom: 90,
    right: 16,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 8,
    minWidth: 80,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  portraitSpeedOption: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  portraitSpeedOptionText: {
    color: '#475569',
    fontSize: 14,
    textAlign: 'center',
  },
  portraitSpeedOptionTextActive: {
    color: '#7c3aed',
    fontWeight: '700',
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  courseLabel: {
    color: '#7c3aed',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  videoTitle: {
    color: '#0f172a',
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 8,
  },
  statsRow: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginRight: 16,
  },
  duration: {
    color: '#64748b',
    fontSize: 13,
  },
  description: {
    color: '#475569',
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 24,
  },
  sectionTitle: {
    color: '#0f172a',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  notesSection: {
    marginBottom: 24,
    paddingBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  noteInputContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  noteInput: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    color: '#0f172a',
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    maxHeight: 80,
  },
  addNoteButton: {
    backgroundColor: '#7c3aed',
    borderRadius: 12,
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notesList: {
    gap: 8,
  },
  noteItem: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 12,
    alignItems: 'flex-start',
  },
  noteContent: {
    flex: 1,
  },
  noteTimestamp: {
    color: '#7c3aed',
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 6,
  },
  noteText: {
    color: '#0f172a',
    fontSize: 14,
    lineHeight: 20,
  },
  deleteNoteButton: {
    marginLeft: 8,
    padding: 4,
  },
  noNotesText: {
    color: '#64748b',
    fontSize: 14,
    fontStyle: 'italic',
    textAlign: 'center',
    paddingVertical: 20,
  },
  relatedSection: {
    marginBottom: 16,
  },
  relatedVideoCard: {
    flexDirection: 'row',
    padding: 12,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
  },
  relatedVideoThumbnail: {
    width: 52,
    height: 52,
    borderRadius: 8,
    backgroundColor: '#ede9fe',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  relatedVideoInfo: {
    flex: 1,
  },
  relatedVideoTitle: {
    color: '#0f172a',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  relatedVideoMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  relatedVideoDuration: {
    color: '#64748b',
    fontSize: 11,
  },
  noNextLessonText: {
    color: '#64748b',
    fontSize: 14,
    fontStyle: 'italic',
    textAlign: 'center',
    paddingVertical: 16,
  },bottomRowWithNext: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginTop: 8,
},

nextEpisodeButton: {
  flexDirection: 'row',
  alignItems: 'center',
  backgroundColor: 'rgba(255,255,255,0.15)',
  paddingHorizontal: 16,
  paddingVertical: 8,
  borderRadius: 20,
  gap: 6,
},

nextEpisodeText: {
  color: '#ffffff',
  fontWeight: '600',
  fontSize: 14,
},
});