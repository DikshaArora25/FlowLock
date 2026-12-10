/**
 * FlowLock Frontend Environment Configuration
 * 
 * -------------------------------------------------------------
 * BACKEND API URL:
 * -------------------------------------------------------------
 * Configured for production on Render:
 * https://flowlock.onrender.com/api
 *
 * All modules across the frontend (tasks, auth, activity)
 * route all API calls through this base URL.
 * -------------------------------------------------------------
 */

const isLocalHost =
  typeof window !== 'undefined' &&
  (
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1' ||
    window.location.protocol === 'file:'
  );

export const ENV = {
  API_BASE_URL: isLocalHost
    ? 'http://localhost:5000/api'
    : 'https://flowlock.onrender.com/api'
};

export const envReady = Promise.resolve(ENV);

// Expose on window for runtime browser debugging or script tag access
if (typeof window !== 'undefined') {
  window.__ENV__ = ENV;
}
