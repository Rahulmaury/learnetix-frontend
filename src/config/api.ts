// Centralized API configuration
export const API_HOST = 'http://88.222.241.97:8001';
export const API_BASE_URL = `${API_HOST}/api/v1/`;
export const API_MEDIA_URL = `${API_HOST}/media/`;

export const normalizeApiMediaUrl = (url?: string | null): string | null => {
  if (!url) return null;

  if (url.startsWith('http://') || url.startsWith('https://')) {
    try {
      const parsedUrl = new URL(url);
      if (parsedUrl.hostname === '127.0.0.1' || parsedUrl.hostname === 'localhost') {
        return `${API_HOST}${parsedUrl.pathname}${parsedUrl.search}${parsedUrl.hash}`;
      }
      return url;
    } catch {
      return url;
    }
  }

  if (url.startsWith('/')) {
    return `${API_HOST}${url}`;
  }

  return `${API_MEDIA_URL}${url}`;
};

export default {
  API_HOST,
  API_BASE_URL,
  API_MEDIA_URL,
  normalizeApiMediaUrl,
};
