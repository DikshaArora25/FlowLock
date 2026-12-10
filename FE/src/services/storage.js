const STORAGE_KEYS = {
  PREFERENCES: 'flowlock_prefs_v1',
  SESSION_USER: 'flowlock_session_user'
};

export const savePreferences = (prefs) => {
  try {
    const currentPrefs = loadPreferences() || {};
    const updated = { ...currentPrefs, ...prefs };
    localStorage.setItem(STORAGE_KEYS.PREFERENCES, JSON.stringify(updated));
  } catch (error) {
    console.error('Error saving preferences:', error);
  }
};

export const loadPreferences = () => {
  try {
    const jsonString = localStorage.getItem(STORAGE_KEYS.PREFERENCES);
    return jsonString ? JSON.parse(jsonString) : { theme: 'dark' };
  } catch {
    return { theme: 'dark' };
  }
};

export const saveSessionUser = (userObject, rememberMe = false) => {
  try {
    const jsonStr = JSON.stringify(userObject);
    sessionStorage.setItem(STORAGE_KEYS.SESSION_USER, jsonStr);
    if (rememberMe) {
      localStorage.setItem(STORAGE_KEYS.SESSION_USER, jsonStr);
    } else {
      localStorage.removeItem(STORAGE_KEYS.SESSION_USER);
    }
  } catch (error) {
    console.error('Error saving session user:', error);
  }
};

export const getSessionUser = () => {
  try {
    let jsonString = sessionStorage.getItem(STORAGE_KEYS.SESSION_USER);
    if (!jsonString) {
      jsonString = localStorage.getItem(STORAGE_KEYS.SESSION_USER);
      if (jsonString) {
        sessionStorage.setItem(STORAGE_KEYS.SESSION_USER, jsonString);
      }
    }
    if (!jsonString) return null;

    const user = JSON.parse(jsonString);
    if (user && user.expiresAt) {
      const expiry = new Date(user.expiresAt).getTime();
      if (expiry <= Date.now()) {
        clearSessionUser();
        return null;
      }
    }
    return user;
  } catch {
    return null;
  }
};

export const clearSessionUser = () => {
  try {
    sessionStorage.removeItem(STORAGE_KEYS.SESSION_USER);
    localStorage.removeItem(STORAGE_KEYS.SESSION_USER);
  } catch (error) {
    console.error('Error clearing session user:', error);
  }
};

export const exportBoardAsJSON = (tasks) => {
  const exportData = {
    appName: 'FlowLock',
    version: '1.0.0',
    exportedAt: new Date().toISOString(),
    taskCount: tasks.length,
    tasks
  };

  const jsonStr = JSON.stringify(exportData, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = `flowlock-board-${Date.now()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export const parseAndValidateImportedJSON = (jsonString) => {
  try {
    const data = JSON.parse(jsonString);
    let tasksToValidate = null;

    if (Array.isArray(data)) {
      tasksToValidate = data;
    } else if (data && Array.isArray(data.tasks)) {
      tasksToValidate = data.tasks;
    } else {
      throw new Error('Invalid JSON format: Must be an array of tasks or export payload.');
    }

    const validatedTasks = tasksToValidate.map((task, index) => {
      if (!task.title || typeof task.title !== 'string' || !task.title.trim()) {
        throw new Error(`Task at index ${index} missing valid title.`);
      }
      return {
        id: task.id || `task-imp-${index}-${Date.now()}`,
        title: task.title.trim(),
        description: task.description || '',
        status: ['Backlog', 'Todo', 'In Progress', 'Done'].includes(task.status)
          ? task.status
          : 'Todo',
        priority: ['High', 'Medium', 'Low'].includes(task.priority)
          ? task.priority
          : 'Medium',
        assignee: task.assignee || 'Unassigned',
        dueDate: task.dueDate || '',
        dependsOn: Array.isArray(task.dependsOn) ? task.dependsOn : [],
        locked: Boolean(task.locked),
        createdAt: task.createdAt || new Date().toISOString(),
        updatedAt: task.updatedAt || new Date().toISOString()
      };
    });

    const validIds = new Set(validatedTasks.map((t) => t.id));
    validatedTasks.forEach((t) => {
      t.dependsOn = t.dependsOn.filter(
        (depId) => validIds.has(depId) && depId !== t.id
      );
    });

    return { success: true, tasks: validatedTasks };
  } catch (error) {
    return { success: false, error: error.message };
  }
};
