/**
 * FlowLock Dependency Validation & Graph Cycle Detection Engine
 */

export const detectCycle = (targetTaskId, proposedDependencyId, tasks) => {
  const proposedDeps = Array.isArray(proposedDependencyId)
    ? proposedDependencyId
    : [proposedDependencyId];
  const taskMap = new Map(tasks.map((t) => [t.id, t]));

  for (const depId of proposedDeps) {
    if (targetTaskId === depId) {
      const task = taskMap.get(targetTaskId);
      const name = task ? task.title : targetTaskId;
      return {
        hasCycle: true,
        cycleChain: [name, name]
      };
    }
  }

  const getDeps = (taskId) => {
    if (taskId === targetTaskId) {
      return proposedDeps;
    }
    const t = taskMap.get(taskId);
    return t && Array.isArray(t.dependsOn) ? t.dependsOn : [];
  };

  for (const depId of proposedDeps) {
    const visited = new Set();
    const path = [];

    const dfs = (currentId) => {
      visited.add(currentId);
      path.push(currentId);

      if (currentId === targetTaskId) {
        return true;
      }

      const nextDeps = getDeps(currentId);
      for (const nextId of nextDeps) {
        if (!visited.has(nextId)) {
          if (dfs(nextId)) return true;
        } else if (path.includes(nextId) && nextId === targetTaskId) {
          path.push(nextId);
          return true;
        }
      }

      path.pop();
      return false;
    };

    if (dfs(depId)) {
      const fullPathIds = [targetTaskId, ...path];
      const cycleChainTitles = fullPathIds.map((id) => {
        const t = taskMap.get(id);
        return t ? t.title : id;
      });
      return {
        hasCycle: true,
        cycleChain: cycleChainTitles
      };
    }
  }

  return {
    hasCycle: false,
    cycleChain: []
  };
};

export const isTaskLocked = (task, tasks) => {
  if (!task || !Array.isArray(task.dependsOn) || task.dependsOn.length === 0) {
    return false;
  }

  const taskMap = new Map(tasks.map((t) => [t.id, t]));
  for (const depId of task.dependsOn) {
    const depTask = taskMap.get(depId);
    if (depTask && depTask.status !== 'Done') {
      return true;
    }
  }
  return false;
};

export const getBlockingDependencies = (task, tasks) => {
  if (!task || !Array.isArray(task.dependsOn)) return [];
  const taskMap = new Map(tasks.map((t) => [t.id, t]));
  const blocking = [];

  for (const depId of task.dependsOn) {
    const depTask = taskMap.get(depId);
    if (depTask && depTask.status !== 'Done') {
      blocking.push(depTask);
    }
  }
  return blocking;
};

export const recalculateLocks = (tasks) => {
  return tasks.map((task) => {
    const locked = isTaskLocked(task, tasks);
    if (locked === task.locked) {
      return { ...task };
    }
    return {
      ...task,
      locked
    };
  });
};

export const getDependentTasks = (taskId, tasks) => {
  return tasks.filter(
    (t) => Array.isArray(t.dependsOn) && t.dependsOn.includes(taskId)
  );
};

export const canMoveTask = (task, newStatus, tasks) => {
  if (!task) {
    return { allowed: false, reason: 'Task not found.' };
  }

  if (newStatus === 'In Progress') {
    if (isTaskLocked(task, tasks)) {
      const blocking = getBlockingDependencies(task, tasks);
      const blockingTitles = blocking.map((b) => b.title).join(', ');
      return {
        allowed: false,
        reason: `Task "${task.title}" is locked. Complete blocking dependencies first: [${blockingTitles}]`,
        blockingTasks: blocking
      };
    }
  }

  if (newStatus === 'Done') {
    if (isTaskLocked(task, tasks)) {
      const blocking = getBlockingDependencies(task, tasks);
      const blockingTitles = blocking.map((b) => b.title).join(', ');
      return {
        allowed: false,
        reason: `Cannot complete "${task.title}" while its dependencies are incomplete: [${blockingTitles}]`,
        blockingTasks: blocking
      };
    }
  }

  return { allowed: true };
};

export const propagateDependencyState = (tasks, changedTaskId) => {
  const updatedTasks = recalculateLocks(tasks);
  const directDependents = getDependentTasks(changedTaskId, updatedTasks);
  return {
    tasks: updatedTasks,
    affectedDependents: directDependents
  };
};
