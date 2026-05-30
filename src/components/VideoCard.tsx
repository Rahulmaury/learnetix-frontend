import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image, ActivityIndicator } from 'react-native';
import { API_HOST, API_MEDIA_URL } from '../config/api';

interface VideoCardProps {
  title: string;
  category?: string;
  duration?: string;
  thumbnail?: string;
  locked: boolean;
  onPress: () => void;
}

export default function VideoCard({ title, category, duration, thumbnail, locked, onPress }: VideoCardProps) {
  const [imageLoading, setImageLoading] = useState(!!thumbnail);
  const [imageError, setImageError] = useState(false);

  // Ensure URL is absolute
  const normalizeImageUrl = (url?: string): string | null => {
    if (!url) return null;
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    if (url.startsWith('/')) {
      return `${API_HOST}${url}`;
    }
    return `${API_MEDIA_URL}${url}`;
  };

  const normalizedThumbnail = normalizeImageUrl(thumbnail);
  const shouldShowImage = normalizedThumbnail && !imageError;

  console.log('VideoCard:', title, '| Raw thumbnail:', thumbnail, '| Normalized:', normalizedThumbnail);

  return (
    <TouchableOpacity onPress={onPress} style={[styles.container, locked && styles.lockedContainer]} activeOpacity={0.85}>
      <View style={styles.thumbnailContainer}>
        {shouldShowImage ? (
          <>
            {imageLoading && <ActivityIndicator size="small" color="#7C5DFA" style={styles.loadingIndicator} />}
            <Image
              source={{ uri: normalizedThumbnail }}
              style={styles.thumbnail}
              onLoadStart={() => setImageLoading(true)}
              onLoadEnd={() => setImageLoading(false)}
              onError={() => {
                setImageError(true);
                setImageLoading(false);
              }}
            />
          </>
        ) : (
          <View style={styles.thumbnailPlaceholder}>
            <Text style={styles.thumbnailText}>AI</Text>
          </View>
        )}
      </View>
      <View style={styles.content}>
        <Text style={styles.category}>{category?.toUpperCase()}</Text>
        <Text style={styles.title}>{title}</Text>
        {duration ? <Text style={styles.duration}>⏱ {duration}</Text> : null}
      </View>
      <View style={[styles.badge, locked ? styles.lockedBadge : styles.openBadge]}>
        <Text style={[styles.status, locked ? styles.lockedStatus : styles.openStatus]}>{locked ? '🔒' : '▶'}</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: '#111629',
    padding: 16,
    marginBottom: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#222',
    alignItems: 'center',
  },
  lockedContainer: {
    opacity: 0.94,
  },
  thumbnailContainer: {
    position: 'relative',
    width: 72,
    height: 72,
    marginRight: 14,
  },
  thumbnail: {
    width: 72,
    height: 72,
    borderRadius: 18,
    backgroundColor: '#222',
  },
  loadingIndicator: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  thumbnailPlaceholder: {
    width: 72,
    height: 72,
    borderRadius: 18,
    backgroundColor: '#1F2340',
    justifyContent: 'center',
    alignItems: 'center',
  },
  thumbnailText: {
    color: '#7C5DFA',
    fontSize: 18,
    fontWeight: '800',
  },
  content: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFF',
    marginBottom: 6,
  },
  category: {
    color: '#9CA6D8',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 4,
  },
  duration: {
    color: '#7A86B3',
    fontSize: 13,
  },
  badge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  lockedBadge: {
    backgroundColor: '#333',
  },
  openBadge: {
    backgroundColor: '#007AFF22',
  },
  status: {
    fontSize: 18,
  },
  lockedStatus: {
    color: '#AAA',
  },
  openStatus: {
    color: '#007AFF',
  },
});
