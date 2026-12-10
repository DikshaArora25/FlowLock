import axios from 'axios';
import { resolveApiBaseUrl } from '../config/env.js';
import { getSessionUser } from './storage.js';

let unauthorizedHandler = null;

export const setUnauthorizedHandler = (handler) => {
  unauthorizedHandler = handler;
};

/**
 * Centralized Axios HTTP client for FlowLock REST API communication.
 * Configures baseURL, timeouts, JWT request interception, and unified error/401 response handling.
 */
export const axiosClient = axios.create({
  baseURL: resolveApiBaseUrl(),
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json'
  }
});

// Request interceptor: sync dynamic baseURL and inject JWT Bearer token
axiosClient.interceptors.request.use(
  (config) => {
    config.baseURL = resolveApiBaseUrl();

    const session = getSessionUser();
    const existingAuth =
      config.headers?.get?.('Authorization') ||
      config.headers?.Authorization ||
      config.headers?.authorization;

    if (session?.token && !existingAuth) {
      if (typeof config.headers?.set === 'function') {
        config.headers.set('Authorization', `Bearer ${session.token}`);
      } else {
        config.headers = {
          ...config.headers,
          Authorization: `Bearer ${session.token}`
        };
      }
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: unwrap response.data, handle 401 expiry, and normalize network/API errors
axiosClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const baseUrl = error.config?.baseURL || resolveApiBaseUrl();

    if (!error.response) {
      const networkError = new Error(
        error.code === 'ECONNABORTED'
          ? `Request to FlowLock backend at ${baseUrl} timed out. Please check if the server is responsive.`
          : `Cannot connect to FlowLock backend at ${baseUrl}. Ensure the backend service is running and CORS is permitted.`
      );
      networkError.isNetworkError = true;
      networkError.isTimeout = error.code === 'ECONNABORTED';
      return Promise.reject(networkError);
    }

    const { status, data } = error.response;
    const skipAuthRedirect = Boolean(error.config?.skipAuthRedirect);

    if (status === 401 && !skipAuthRedirect && unauthorizedHandler) {
      unauthorizedHandler(data?.message);
    }

    const message =
      (data && typeof data === 'object' && data.message) ||
      `Request failed with status ${status}`;
    const apiError = new Error(message);
    apiError.status = status;
    apiError.data = data;
    return Promise.reject(apiError);
  }
);

export default axiosClient;
