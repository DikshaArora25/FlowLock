import axiosClient, { setUnauthorizedHandler } from './axiosClient.js';

export { setUnauthorizedHandler };

// Health
export const checkHealthAPI = () =>
  axiosClient.get('/health', { skipAuthRedirect: true });

// Auth
export const signupAPI = (userData) =>
  axiosClient.post('/auth/signup', userData, { skipAuthRedirect: true });

export const loginAPI = (credentials) =>
  axiosClient.post('/auth/login', credentials, { skipAuthRedirect: true });

export const getMeAPI = (token) =>
  axiosClient.get('/auth/me', {
    headers: token ? { Authorization: `Bearer ${token}` } : {}
  });

export const updateProfileAPI = (token, profile) =>
  axiosClient.put('/auth/profile', profile, {
    headers: token ? { Authorization: `Bearer ${token}` } : {}
  });

export const changePasswordAPI = (token, passwords) =>
  axiosClient.put('/auth/password', passwords, {
    headers: token ? { Authorization: `Bearer ${token}` } : {}
  });

// Tasks
export const getTasksAPI = (filters = {}) => {
  const params = {};
  if (filters.search) params.search = filters.search;
  if (filters.priority && filters.priority !== 'all') {
    params.priority = filters.priority;
  } else if (filters.filterStatus && filters.filterStatus !== 'all') {
    if (['High', 'Medium', 'Low'].includes(filters.filterStatus)) {
      params.priority = filters.filterStatus;
    } else {
      params.status = filters.filterStatus;
    }
  }
  if (filters.sortBy) params.sortBy = filters.sortBy;

  return axiosClient.get('/tasks', { params });
};

export const getTaskByIdAPI = (id) =>
  axiosClient.get(`/tasks/${encodeURIComponent(id)}`);

export const createTaskAPI = (taskData) =>
  axiosClient.post('/tasks', taskData);

export const updateTaskAPI = (id, fields) =>
  axiosClient.patch(`/tasks/${encodeURIComponent(id)}`, fields);

export const deleteTaskAPI = (id, force = false) =>
  axiosClient.delete(`/tasks/${encodeURIComponent(id)}`, {
    params: force ? { force: true } : undefined
  });

export const resetDemoTasksAPI = () =>
  axiosClient.post('/tasks/reset-demo');

export const importTasksAPI = (tasks) =>
  axiosClient.post('/tasks/import', { tasks });

// Activity
export const getActivityAPI = (limit = 50) =>
  axiosClient.get('/activity', { params: { limit } });

export const logActivityAPI = (text, type = 'info') =>
  axiosClient.post('/activity', { text, type });

export const clearActivityAPI = () =>
  axiosClient.delete('/activity');
