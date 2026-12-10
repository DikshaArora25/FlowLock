export const resolveApiBaseUrl = () => {
  if (typeof window !== 'undefined') {
    if (window.FLOWLOCK_API_URL) {
      return window.FLOWLOCK_API_URL.replace(/\/+$/, '');
    }
    if (window.__ENV__?.API_BASE_URL) {
      return window.__ENV__.API_BASE_URL.replace(/\/+$/, '');
    }
    try {
      const stored = localStorage.getItem('flowlock_api_url');
      if (stored) {
        return stored.replace(/\/+$/, '');
      }
    } catch (_) {}
  }

  if (import.meta.env?.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL.replace(/\/+$/, '');
  }

  const isLocalHost =
    typeof window !== 'undefined' &&
    (
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1' ||
      window.location.protocol === 'file:'
    );

  return isLocalHost
    ? 'http://localhost:5000/api'
    : 'https://flowlock.onrender.com/api';
};
