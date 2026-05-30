import apiClient from './apiClient';
import { normalizeApiMediaUrl } from '../config/api';

export interface VideoItem {
  id: number;
  title: string;
  description: string;
  duration: number;
  video_url: string | null;
  thumbnail_url: string | null;
  is_free: boolean;
  locked?: boolean;
}

export interface CourseItem {
  id: number;
  title: string;
  description: string;
  thumbnail_url: string | null;
  videos: VideoItem[];
}

export const fetchCourses = async (): Promise<CourseItem[]> => {
  const response = await apiClient.get('courses/');
  const payload = response.data;

  const courses = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.results)
      ? payload.results
      : [];

  console.log('=== COURSES API RESPONSE ===');
  console.log('Raw payload:', JSON.stringify(payload, null, 2));
  
  const mapped = courses.map((course: any) => {
    const thumbnailSource =
      course?.thumbnail_url ??
      course?.thumbnail ??
      course?.image_url ??
      course?.image ??
      course?.cover_image ??
      course?.cover;

    const mapped_course = {
      ...course,
      thumbnail_url: normalizeApiMediaUrl(thumbnailSource),
      videos: Array.isArray(course?.videos) ? course.videos : [],
    };
    console.log('Course:', course.title, '| Thumbnail:', course.thumbnail_url);
    if (course.videos && course.videos.length > 0) {
      console.log('  Video[0]:', course.videos[0].title, '| Thumbnail:', course.videos[0].thumbnail_url);
    }
    return mapped_course;
  });

  return mapped;
};
