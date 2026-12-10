import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo
} from 'react';
import {
  getTasksAPI,
  getTaskByIdAPI,
  createTaskAPI,
  updateTaskAPI,
  deleteTaskAPI,
  resetDemoTasksAPI,
  importTasksAPI,
  getActivityAPI,
  clearActivityAPI
} from '../services/api.js';
import { recalculateLocks } from '../utils/dependencyEngine.js';
import { useAuth } from './AuthContext.jsx';

const WorkspaceContext = createContext(null);

export const WorkspaceProvider = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [lastError, setLastError] = useState(null);
  const [isBackendOffline, setIsBackendOffline] = useState(false);
  const [inspectorTask, setInspectorTask] = useState(null);

  // Clear all user-specific in-memory state when user logs out or switches accounts
  useEffect(() => {
    setTasks([]);
    setActivities([]);
    setLastError(null);
    setIsBackendOffline(false);
    setInspectorTask(null);
  }, [user?.id, user?.token]);

  const loadWorkspace = useCallback(async () => {
    if (!isAuthenticated) {
      setTasks([]);
      setActivities([]);
      return { success: false, message: 'Not authenticated' };
    }

    setLoading(true);
    setLastError(null);
    try {
      const [taskResponse, activityResponse] = await Promise.all([
        getTasksAPI(),
        getActivityAPI(50).catch(() => ({ activities: [] }))
      ]);

      const fetchedTasks = taskResponse.tasks || taskResponse.data || [];
      const syncedTasks = recalculateLocks(fetchedTasks);
      const fetchedActivities =
        activityResponse.activities || activityResponse.data || [];

      setTasks(syncedTasks);
      setActivities(fetchedActivities);
      setIsBackendOffline(false);
      return { success: true, tasks: syncedTasks };
    } catch (error) {
      setLastError(error.message);
      setIsBackendOffline(Boolean(error.isNetworkError));
      return {
        success: false,
        message: error.message,
        isNetworkError: Boolean(error.isNetworkError)
      };
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  const fetchTaskById = useCallback(
    async (taskId) => {
      if (!isAuthenticated || !taskId) {
        return { success: false, message: 'Invalid task request.' };
      }
      try {
        const res = await getTaskByIdAPI(taskId);
        const fetched = res.task || res.data;
        setIsBackendOffline(false);
        return { success: true, task: fetched };
      } catch (error) {
        if (error.isNetworkError) {
          setIsBackendOffline(true);
        }
        return {
          success: false,
          status: error.status,
          message: error.message || 'Could not load task details.',
          isNetworkError: Boolean(error.isNetworkError)
        };
      }
    },
    [isAuthenticated]
  );

  const refreshActivities = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await getActivityAPI(50);
      setActivities(res.activities || res.data || []);
    } catch (err) {
      console.warn('[Activity] Could not refresh activities:', err.message);
    }
  }, [isAuthenticated]);

  const addTask = useCallback(
    async (taskData) => {
      try {
        const payload = {
          title: taskData.title ? taskData.title.trim() : '',
          description: taskData.description ? taskData.description.trim() : '',
          status: taskData.status || 'Todo',
          priority: taskData.priority || 'Medium',
          assignee: taskData.assignee ? taskData.assignee.trim() : 'Unassigned',
          dueDate: taskData.dueDate || '',
          dependsOn: Array.isArray(taskData.dependsOn) ? taskData.dependsOn : []
        };

        const response = await createTaskAPI(payload);
        const created = response.task || response.data;
        await loadWorkspace();
        return { success: true, task: created };
      } catch (error) {
        if (error.isNetworkError) setIsBackendOffline(true);
        return {
          success: false,
          message: error.message || 'Failed to create task.'
        };
      }
    },
    [loadWorkspace]
  );

  const updateTask = useCallback(
    async (taskId, updatedFields) => {
      try {
        const response = await updateTaskAPI(taskId, updatedFields);
        const updated = response.task || response.data;
        await loadWorkspace();
        return {
          success: true,
          task: updated,
          affectedDependents: response.affectedDependents || []
        };
      } catch (error) {
        if (error.isNetworkError) setIsBackendOffline(true);
        return {
          success: false,
          message: error.message || 'Failed to update task.'
        };
      }
    },
    [loadWorkspace]
  );

  const moveTaskStatus = useCallback(
    async (taskId, newStatus) => {
      try {
        const response = await updateTaskAPI(taskId, { status: newStatus });
        await loadWorkspace();
        return {
          success: true,
          task: response.task || response.data,
          affectedDependents: response.affectedDependents || []
        };
      } catch (error) {
        if (error.isNetworkError) setIsBackendOffline(true);
        const blocking =
          error.data && error.data.blockingTasks ? error.data.blockingTasks : [];
        return {
          success: false,
          message: error.message || `Cannot move task to ${newStatus}.`,
          blockingTasks: blocking
        };
      }
    },
    [loadWorkspace]
  );

  const deleteTask = useCallback(
    async (taskId, force = false) => {
      try {
        const response = await deleteTaskAPI(taskId, force);
        await loadWorkspace();
        return { success: true, message: response.message };
      } catch (error) {
        if (error.isNetworkError) setIsBackendOffline(true);
        if (error.status === 409 && error.data?.requiresConfirmation) {
          return {
            success: false,
            requiresConfirmation: true,
            dependentCount: error.data.dependentCount,
            dependentTitles: error.data.dependentTitles,
            message: error.data.message
          };
        }
        return {
          success: false,
          message: error.message || 'Failed to delete task.'
        };
      }
    },
    [loadWorkspace]
  );

  const resetDemoWorkspace = useCallback(async () => {
    try {
      const response = await resetDemoTasksAPI();
      const updated = recalculateLocks(response.tasks || response.data || []);
      setTasks(updated);
      setIsBackendOffline(false);
      await refreshActivities();
      return { success: true, tasks: updated };
    } catch (error) {
      if (error.isNetworkError) setIsBackendOffline(true);
      return { success: false, message: error.message };
    }
  }, [refreshActivities]);

  const importBoardTasks = useCallback(
    async (importedTasks) => {
      try {
        const response = await importTasksAPI(importedTasks);
        const updated = recalculateLocks(response.tasks || response.data || []);
        setTasks(updated);
        setIsBackendOffline(false);
        await refreshActivities();
        return { success: true, tasks: updated };
      } catch (error) {
        if (error.isNetworkError) setIsBackendOffline(true);
        return { success: false, message: error.message };
      }
    },
    [refreshActivities]
  );

  const clearActivities = useCallback(async () => {
    try {
      await clearActivityAPI();
      setActivities([]);
      return { success: true };
    } catch (error) {
      if (error.isNetworkError) setIsBackendOffline(true);
      return { success: false, message: error.message };
    }
  }, []);

  const getFilteredTasks = useCallback(
    ({ search = '', filterStatus = 'all', sortBy = 'priority' } = {}) => {
      let result = [...tasks];

      if (search && search.trim() !== '') {
        const q = search.toLowerCase().trim();
        result = result.filter(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            (t.description && t.description.toLowerCase().includes(q)) ||
            (t.assignee && t.assignee.toLowerCase().includes(q))
        );
      }

      if (filterStatus !== 'all') {
        if (filterStatus === 'locked') {
          result = result.filter((t) => t.locked);
        } else if (['High', 'Medium', 'Low'].includes(filterStatus)) {
          result = result.filter((t) => t.priority === filterStatus);
        } else {
          result = result.filter((t) => t.status === filterStatus);
        }
      }

      const priorityWeight = { High: 3, Medium: 2, Low: 1 };
      result.sort((a, b) => {
        if (sortBy === 'priority') {
          return (priorityWeight[b.priority] || 0) - (priorityWeight[a.priority] || 0);
        }
        if (sortBy === 'dueDate') {
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return new Date(a.dueDate) - new Date(b.dueDate);
        }
        if (sortBy === 'title') {
          return a.title.localeCompare(b.title);
        }
        if (sortBy === 'dependencies') {
          return (b.dependsOn || []).length - (a.dependsOn || []).length;
        }
        return new Date(b.createdAt) - new Date(a.createdAt);
      });

      return result;
    },
    [tasks]
  );

  const taskMap = useMemo(() => new Map(tasks.map((t) => [t.id, t])), [tasks]);

  const metrics = useMemo(() => {
    const total = tasks.length;
    let backlog = 0;
    let todo = 0;
    let inProgress = 0;
    let done = 0;
    let locked = 0;
    let withDeps = 0;

    for (const t of tasks) {
      if (t.status === 'Backlog') backlog += 1;
      else if (t.status === 'Todo') todo += 1;
      else if (t.status === 'In Progress') inProgress += 1;
      else if (t.status === 'Done') done += 1;
      if (t.locked) locked += 1;
      if ((t.dependsOn || []).length > 0) withDeps += 1;
    }

    const completionRate = total > 0 ? Math.round((done / total) * 100) : 0;
    const unblockedHealth =
      total > 0 ? Math.round(((total - locked) / total) * 100) : 100;

    return {
      total,
      backlog,
      todo,
      inProgress,
      done,
      locked,
      withDeps,
      completionRate,
      unblockedHealth
    };
  }, [tasks]);

  const getMetrics = useCallback(() => metrics, [metrics]);

  const firstLockedTask = useMemo(
    () => tasks.find((t) => t.locked) || null,
    [tasks]
  );

  const getFirstLockedTask = useCallback(() => firstLockedTask, [firstLockedTask]);

  const firstBlockingDependency = useMemo(() => {
    if (!firstLockedTask) return null;
    for (const depId of firstLockedTask.dependsOn || []) {
      const dep = taskMap.get(depId);
      if (dep && dep.status !== 'Done') return dep;
    }
    return null;
  }, [firstLockedTask, taskMap]);

  const getFirstBlockingDependency = useCallback(
    () => firstBlockingDependency,
    [firstBlockingDependency]
  );

  const workspaceValue = useMemo(
    () => ({
      tasks,
      taskMap,
      activities,
      loading,
      lastError,
      isBackendOffline,
      inspectorTask,
      setInspectorTask,
      metrics,
      loadWorkspace,
      fetchTaskById,
      refreshActivities,
      addTask,
      updateTask,
      moveTaskStatus,
      deleteTask,
      resetDemoWorkspace,
      importBoardTasks,
      clearActivities,
      getFilteredTasks,
      getMetrics,
      getFirstLockedTask,
      getFirstBlockingDependency
    }),
    [
      tasks,
      taskMap,
      activities,
      loading,
      lastError,
      isBackendOffline,
      inspectorTask,
      metrics,
      loadWorkspace,
      fetchTaskById,
      refreshActivities,
      addTask,
      updateTask,
      moveTaskStatus,
      deleteTask,
      resetDemoWorkspace,
      importBoardTasks,
      clearActivities,
      getFilteredTasks,
      getMetrics,
      getFirstLockedTask,
      getFirstBlockingDependency
    ]
  );

  return (
    <WorkspaceContext.Provider value={workspaceValue}>
      {children}
    </WorkspaceContext.Provider>
  );
};

export const useWorkspace = () => {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used within WorkspaceProvider');
  return ctx;
};
