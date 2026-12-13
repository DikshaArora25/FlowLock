import mongoose from 'mongoose';
import Task from '../models/Task.js';
import Activity from '../models/Activity.js';
import {
  detectCycle,
  isTaskLocked,
  recalculateLocks,
  canMoveTask,
  propagateDependencyState,
  getDependentTasks
} from '../services/dependencyEngine.js';
import { seedDemoTasksForUser } from '../config/seedData.js';

/**
 * Helper to generate unique task string ID matching frontend format
 */
const generateTaskId = (prefix = 'task') => {
  const randomStr = Math.random().toString(36).substring(2, 9);
  return `${prefix}-${Date.now().toString(36)}-${randomStr}`;
};

/**
 * Helper to log an activity event to MongoDB
 */
const recordActivity = async (userId, text, type = 'info') => {
  try {
    const activityId = `act-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 7)}`;
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    await Activity.create({ userId, id: activityId, text, type, timestamp });
  } catch (err) {
    console.error('[Activity] Failed to record activity:', err.message);
  }
};

/**
 * Helper to find task by custom string ID or MongoDB _id scoped to user
 */
const findTaskByIdOrCustomId = async (idParam, userId) => {
  let task = await Task.findOne({ id: idParam, userId });
  if (!task && mongoose.Types.ObjectId.isValid(idParam)) {
    task = await Task.findOne({ _id: idParam, userId });
  }
  return task;
};

/**
 * @desc   Fetch all tasks
 * @route  GET /api/tasks
 */
export const getTasks = async (req, res, next) => {
  try {
    const userId = req.user._id;
    let tasks = await Task.find({ userId }).sort({ createdAt: 1 });

    // Auto-seed user's workspace with demo tasks if empty
    if (tasks.length === 0) {
      console.log('[Seed] User workspace empty. Auto-seeding initial demo tasks...');
      await seedDemoTasksForUser(userId);
      tasks = await Task.find({ userId }).sort({ createdAt: 1 });
    }

    // Ensure all locks are up-to-date with current state
    const recalculated = recalculateLocks(tasks);
    const updates = [];
    for (let i = 0; i < tasks.length; i++) {
      if (tasks[i].locked !== recalculated[i].locked) {
        updates.push(Task.updateOne({ _id: tasks[i]._id, userId }, { locked: recalculated[i].locked }));
        tasks[i].locked = recalculated[i].locked;
      }
    }
    if (updates.length > 0) {
      await Promise.all(updates);
    }

    // Support query filtering if specified
    const { search, status, priority, sortBy } = req.query;
    if (
      (search !== undefined && typeof search !== 'string') ||
      (status !== undefined && typeof status !== 'string') ||
      (priority !== undefined && typeof priority !== 'string') ||
      (sortBy !== undefined && typeof sortBy !== 'string')
    ) {
      return res.status(400).json({
        success: false,
        message: 'Task query parameters must be strings.'
      });
    }

    let filtered = [...tasks];

    if (search && search.trim() !== '') {
      const q = search.toLowerCase().trim();
      filtered = filtered.filter(t =>
        t.title.toLowerCase().includes(q) ||
        (t.description && t.description.toLowerCase().includes(q)) ||
        (t.assignee && t.assignee.toLowerCase().includes(q))
      );
    }

    if (status && status !== 'all') {
      if (status === 'locked') {
        filtered = filtered.filter(t => t.locked);
      } else {
        filtered = filtered.filter(t => t.status === status);
      }
    }

    if (priority && priority !== 'all') {
      filtered = filtered.filter(t => t.priority === priority);
    }

    if (sortBy) {
      const priorityWeight = { High: 3, Medium: 2, Low: 1 };
      filtered.sort((a, b) => {
        if (sortBy === 'priority') {
          return (priorityWeight[b.priority] || 0) - (priorityWeight[a.priority] || 0);
        } else if (sortBy === 'dueDate') {
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return new Date(a.dueDate) - new Date(b.dueDate);
        } else if (sortBy === 'title') {
          return a.title.localeCompare(b.title);
        } else if (sortBy === 'dependencies') {
          return (b.dependsOn || []).length - (a.dependsOn || []).length;
        }
        return new Date(b.createdAt) - new Date(a.createdAt);
      });
    }

    res.status(200).json({
      success: true,
      count: filtered.length,
      data: filtered,
      tasks: filtered
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Fetch single task
 * @route  GET /api/tasks/:id
 */
export const getTaskById = async (req, res, next) => {
  try {
    const task = await findTaskByIdOrCustomId(req.params.id, req.user._id);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: `Task not found with ID: ${req.params.id}`
      });
    }

    res.status(200).json({
      success: true,
      data: task,
      task: task
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Create new task
 * @route  POST /api/tasks
 */
export const createTask = async (req, res, next) => {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid request body.'
      });
    }

    const userId = req.user._id;
    const { title, description, status = 'Todo', priority = 'Medium', assignee, dueDate, dependsOn = [] } = req.body;

    if (req.body.id !== undefined && (typeof req.body.id !== 'string' || req.body.id.trim() === '')) {
      return res.status(400).json({
        success: false,
        message: 'Task ID must be a non-empty string.'
      });
    }

    if (description !== undefined && typeof description !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Description must be a string.'
      });
    }
    if (typeof description === 'string' && description.trim().length > 2000) {
      return res.status(400).json({
        success: false,
        message: 'Description cannot exceed 2000 characters.'
      });
    }

    if (assignee !== undefined && typeof assignee !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Assignee must be a string.'
      });
    }

    if (dueDate !== undefined && typeof dueDate !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Due date must be a string.'
      });
    }

    if (Array.isArray(dependsOn) && dependsOn.some(depId => typeof depId !== 'string' || depId.trim() === '')) {
      return res.status(400).json({
        success: false,
        message: 'All dependency IDs in dependsOn must be non-empty strings.'
      });
    }

    const allTasks = await Task.find({ userId });
    const taskId = req.body.id ? req.body.id.trim() : generateTaskId();

    if (allTasks.some(t => t.id === taskId)) {
      return res.status(409).json({
        success: false,
        message: `Task with ID "${taskId}" already exists in your workspace.`
      });
    }

    // 1. Verify invalid dependency references
    if (dependsOn && dependsOn.length > 0) {
      const existingTaskIds = new Set(allTasks.map(t => t.id));
      const invalidDeps = dependsOn.filter(depId => !existingTaskIds.has(depId));
      if (invalidDeps.length > 0) {
        return res.status(400).json({
          success: false,
          message: `Invalid dependency reference(s): ${invalidDeps.join(', ')}. Target dependency task does not exist.`
        });
      }

      // 2. Cycle detection
      const cycleCheck = detectCycle(taskId, dependsOn, allTasks);
      if (cycleCheck.hasCycle) {
        return res.status(400).json({
          success: false,
          message: `Circular dependency detected: ${cycleCheck.cycleChain.join(' → ')}`,
          cycleChain: cycleCheck.cycleChain
        });
      }
    }

    // 3. Determine initial lock status
    const tempTask = { id: taskId, dependsOn, status };
    const locked = isTaskLocked(tempTask, allTasks);

    // Rule: Cannot create a task directly in 'In Progress' or 'Done' if it is locked
    if (locked && (status === 'In Progress' || status === 'Done')) {
      return res.status(400).json({
        success: false,
        message: `Cannot create task "${title.trim()}" directly in "${status}" because its dependencies are not complete.`
      });
    }

    const newTask = await Task.create({
      userId,
      id: taskId,
      title: title.trim(),
      description: description ? description.trim() : '',
      status,
      priority,
      assignee: assignee ? assignee.trim() : 'Unassigned',
      dueDate: dueDate || '',
      dependsOn,
      locked
    });

    await recordActivity(userId, `Created task "${newTask.title}"`, 'add');

    res.status(201).json({
      success: true,
      data: newTask,
      task: newTask
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Update task (fields, status, dependencies)
 * @route  PATCH /api/tasks/:id
 */
export const updateTask = async (req, res, next) => {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid request body.'
      });
    }

    const userId = req.user._id;
    const { title, description, status, priority, assignee, dueDate, dependsOn } = req.body;

    if (description !== undefined && typeof description !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Description must be a string.'
      });
    }
    if (typeof description === 'string' && description.trim().length > 2000) {
      return res.status(400).json({
        success: false,
        message: 'Description cannot exceed 2000 characters.'
      });
    }

    if (assignee !== undefined && typeof assignee !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Assignee must be a string.'
      });
    }

    if (dueDate !== undefined && typeof dueDate !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Due date must be a string.'
      });
    }

    if (dependsOn !== undefined && Array.isArray(dependsOn) && dependsOn.some(depId => typeof depId !== 'string' || depId.trim() === '')) {
      return res.status(400).json({
        success: false,
        message: 'All dependency IDs in dependsOn must be non-empty strings.'
      });
    }

    const task = await findTaskByIdOrCustomId(req.params.id, userId);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: `Task not found with ID: ${req.params.id}`
      });
    }

    const allTasks = await Task.find({ userId });

    // 1. Dependency validation & cycle detection
    if (dependsOn !== undefined) {
      if (dependsOn.includes(task.id)) {
        return res.status(400).json({
          success: false,
          message: 'A task cannot depend on itself.'
        });
      }

      const existingTaskIds = new Set(allTasks.map(t => t.id));
      const invalidDeps = dependsOn.filter(depId => !existingTaskIds.has(depId));
      if (invalidDeps.length > 0) {
        return res.status(400).json({
          success: false,
          message: `Invalid dependency reference(s): ${invalidDeps.join(', ')}. Target dependency task does not exist.`
        });
      }

      const cycleCheck = detectCycle(task.id, dependsOn, allTasks);
      if (cycleCheck.hasCycle) {
        return res.status(400).json({
          success: false,
          message: `Circular dependency detected: ${cycleCheck.cycleChain.join(' → ')}`,
          cycleChain: cycleCheck.cycleChain
        });
      }
    }

    // 2. Status transition & workflow anti-cheat rules
    const effectiveStatus = status !== undefined ? status : task.status;
    const effectiveDependsOn = dependsOn !== undefined ? dependsOn : task.dependsOn;
    const oldStatus = task.status;
    const statusChanged = status !== undefined && status !== oldStatus;

    // Check lock state under proposed changes whenever status transitions OR dependencies change
    const updatedTaskPreview = {
      ...task.toObject(),
      status: effectiveStatus,
      dependsOn: effectiveDependsOn
    };

    if (statusChanged || dependsOn !== undefined) {
      const validation = canMoveTask(updatedTaskPreview, effectiveStatus, allTasks);
      if (!validation.allowed) {
        await recordActivity(userId, `Blocked: "${task.title}" → ${effectiveStatus} (dependency not met)`, 'blocked');
        return res.status(400).json({
          success: false,
          message: validation.reason,
          blockingTasks: validation.blockingTasks
        });
      }
    }

    // Detect whether any persisted field actually changed
    const nextTitle = title !== undefined ? title.trim() : task.title;
    const nextDescription = description !== undefined ? description.trim() : task.description;
    const nextPriority = priority !== undefined ? priority : task.priority;
    const nextAssignee = assignee !== undefined ? assignee.trim() : task.assignee;
    const nextDueDate = dueDate !== undefined ? dueDate : task.dueDate;
    const nextDependsOn = dependsOn !== undefined ? dependsOn : task.dependsOn;
    const nextStatus = status !== undefined ? status : task.status;

    const depsChanged =
      dependsOn !== undefined &&
      (nextDependsOn.length !== task.dependsOn.length ||
        nextDependsOn.some((depId, idx) => depId !== task.dependsOn[idx]));

    const hasFieldChanges =
      nextTitle !== task.title ||
      nextDescription !== task.description ||
      nextPriority !== task.priority ||
      nextAssignee !== task.assignee ||
      nextDueDate !== task.dueDate ||
      depsChanged ||
      nextStatus !== task.status;

    if (!hasFieldChanges) {
      return res.status(200).json({
        success: true,
        data: task,
        task: task,
        affectedDependents: []
      });
    }

    // Apply updates
    if (title !== undefined) task.title = nextTitle;
    if (description !== undefined) task.description = nextDescription;
    if (priority !== undefined) task.priority = nextPriority;
    if (assignee !== undefined) task.assignee = nextAssignee;
    if (dueDate !== undefined) task.dueDate = nextDueDate;
    if (dependsOn !== undefined) task.dependsOn = nextDependsOn;
    if (status !== undefined) task.status = nextStatus;

    // Update locked state of this task
    task.locked = isTaskLocked(task, allTasks);

    await task.save();

    // 3. Cascading state propagation down the dependency graph
    const refreshedTasks = await Task.find({ userId });
    const propagation = propagateDependencyState(refreshedTasks, task.id);

    // Persist any updated lock statuses across the user's workspace
    const updatePromises = [];
    for (const t of propagation.tasks) {
      const original = refreshedTasks.find(o => o.id === t.id);
      if (original && original.locked !== t.locked) {
        updatePromises.push(Task.updateOne({ _id: original._id, userId }, { locked: t.locked }));
      }
    }
    if (updatePromises.length > 0) {
      await Promise.all(updatePromises);
    }

    // Activity logging
    if (statusChanged) {
      await recordActivity(userId, `"${task.title}": ${oldStatus} → ${task.status}`, 'move');
      if (task.status === 'Done') {
        const newlyUnlocked = propagation.affectedDependents.filter(d => !d.locked);
        for (const u of newlyUnlocked) {
          await recordActivity(userId, `"${u.title}" is now unblocked`, 'unlock');
        }
      }
    } else {
      await recordActivity(userId, `Updated task "${task.title}"`, 'edit');
    }

    const finalTask = await Task.findOne({ _id: task._id, userId });

    res.status(200).json({
      success: true,
      data: finalTask,
      task: finalTask,
      affectedDependents: propagation.affectedDependents
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Delete task
 * @route  DELETE /api/tasks/:id
 */
export const deleteTask = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const task = await findTaskByIdOrCustomId(req.params.id, userId);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: `Task not found with ID: ${req.params.id}`
      });
    }

    const allTasks = await Task.find({ userId });
    const dependentTasks = getDependentTasks(task.id, allTasks);
    const isForce = req.query.force === 'true' || req.body?.force === true;

    // If other tasks depend on this task and force is false, require confirmation
    if (dependentTasks.length > 0 && !isForce) {
      return res.status(409).json({
        success: false,
        requiresConfirmation: true,
        dependentCount: dependentTasks.length,
        dependentTitles: dependentTasks.map(t => t.title),
        message: `"${task.title}" is required by ${dependentTasks.length} task(s): ${dependentTasks.map(t => t.title).join(', ')}`
      });
    }

    // Remove task from DB
    await Task.deleteOne({ _id: task._id, userId });

    // Clean up broken references in remaining user tasks
    const tasksWithReference = await Task.find({ userId, dependsOn: task.id });
    if (tasksWithReference.length > 0) {
      for (const t of tasksWithReference) {
        t.dependsOn = t.dependsOn.filter(depId => depId !== task.id);
        await t.save();
      }
    }

    // Recalculate locks across remaining user tasks
    const remainingTasks = await Task.find({ userId });
    const updatedRemaining = recalculateLocks(remainingTasks);
    for (const t of updatedRemaining) {
      await Task.updateOne({ _id: t._id, userId }, { locked: t.locked });
    }

    await recordActivity(userId, `Deleted task "${task.title}"`, 'delete');

    res.status(200).json({
      success: true,
      message: `Task "${task.title}" deleted successfully. Cleaned up dependencies.`
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Reset workspace to initial demo seed tasks
 * @route  POST /api/tasks/reset-demo
 */
export const resetDemoTasks = async (req, res, next) => {
  try {
    const userId = req.user._id;
    await Task.deleteMany({ userId });
    await seedDemoTasksForUser(userId, 'Workspace reset to initial demo state');

    const tasks = await Task.find({ userId }).sort({ createdAt: 1 });
    res.status(200).json({
      success: true,
      message: 'Workspace successfully reset to demo state.',
      count: tasks.length,
      data: tasks,
      tasks: tasks
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Bulk import tasks from JSON
 * @route  POST /api/tasks/import
 */
export const importTasks = async (req, res, next) => {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid request body.'
      });
    }

    const userId = req.user._id;
    const { tasks: importedTasks } = req.body;
    if (!Array.isArray(importedTasks) || importedTasks.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Must provide an array of tasks to import.'
      });
    }

    const VALID_STATUSES = ['Backlog', 'Todo', 'In Progress', 'Done'];
    const VALID_PRIORITIES = ['High', 'Medium', 'Low'];
    const seenIds = new Set();
    const preparedTasks = [];

    // 1. Validate every task structure and field before modifying existing data
    for (let idx = 0; idx < importedTasks.length; idx++) {
      const t = importedTasks[idx];
      if (!t || typeof t !== 'object' || Array.isArray(t)) {
        return res.status(400).json({
          success: false,
          message: `Invalid task object at index ${idx}.`
        });
      }

      if (typeof t.title !== 'string' || t.title.trim().length === 0) {
        return res.status(400).json({
          success: false,
          message: `Task at index ${idx} is missing a valid title.`
        });
      }
      if (t.title.trim().length > 160) {
        return res.status(400).json({
          success: false,
          message: `Task "${t.title.trim()}" exceeds maximum title length of 160 characters.`
        });
      }

      if (t.description !== undefined && typeof t.description !== 'string') {
        return res.status(400).json({
          success: false,
          message: `Description must be a string on task "${t.title.trim()}".`
        });
      }
      const description = t.description !== undefined ? t.description.trim() : '';
      if (description.length > 2000) {
        return res.status(400).json({
          success: false,
          message: `Task "${t.title.trim()}" exceeds maximum description length of 2000 characters.`
        });
      }

      const status = t.status !== undefined ? t.status : 'Todo';
      if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `Invalid status "${status}" on task "${t.title.trim()}".`
        });
      }

      const priority = t.priority !== undefined ? t.priority : 'Medium';
      if (!VALID_PRIORITIES.includes(priority)) {
        return res.status(400).json({
          success: false,
          message: `Invalid priority "${priority}" on task "${t.title.trim()}".`
        });
      }

      if (t.dependsOn !== undefined && !Array.isArray(t.dependsOn)) {
        return res.status(400).json({
          success: false,
          message: `dependsOn must be an array on task "${t.title.trim()}".`
        });
      }
      if (Array.isArray(t.dependsOn) && t.dependsOn.some(dep => typeof dep !== 'string' || dep.trim() === '')) {
        return res.status(400).json({
          success: false,
          message: `All dependency IDs in dependsOn must be non-empty strings on task "${t.title.trim()}".`
        });
      }

      if (t.assignee !== undefined && typeof t.assignee !== 'string') {
        return res.status(400).json({
          success: false,
          message: `Assignee must be a string on task "${t.title.trim()}".`
        });
      }

      if (t.dueDate !== undefined && typeof t.dueDate !== 'string') {
        return res.status(400).json({
          success: false,
          message: `Due date must be a string on task "${t.title.trim()}".`
        });
      }

      if (t.id !== undefined && (typeof t.id !== 'string' || t.id.trim() === '')) {
        return res.status(400).json({
          success: false,
          message: `Invalid task ID at index ${idx}.`
        });
      }

      const id = t.id !== undefined ? t.id.trim() : `task-imp-${idx}-${Date.now()}`;
      if (seenIds.has(id)) {
        return res.status(400).json({
          success: false,
          message: `Duplicate task ID "${id}" found in import dataset.`
        });
      }
      seenIds.add(id);

      preparedTasks.push({
        userId,
        id,
        title: t.title.trim(),
        description,
        status,
        priority,
        assignee: t.assignee ? t.assignee.trim() : 'Unassigned',
        dueDate: t.dueDate || '',
        dependsOn: Array.isArray(t.dependsOn) ? t.dependsOn.map(dep => dep.trim()) : [],
        locked: false
      });
    }

    // 2. Validate dependency references, self-dependencies, cycles, and workflow rules
    for (const task of preparedTasks) {
      if (task.dependsOn.includes(task.id)) {
        return res.status(400).json({
          success: false,
          message: `Task "${task.title}" cannot depend on itself.`
        });
      }

      const invalidDeps = task.dependsOn.filter(depId => !seenIds.has(depId));
      if (invalidDeps.length > 0) {
        return res.status(400).json({
          success: false,
          message: `Invalid dependency reference(s) on "${task.title}": ${invalidDeps.join(', ')}.`
        });
      }

      const cycleCheck = detectCycle(task.id, task.dependsOn, preparedTasks);
      if (cycleCheck.hasCycle) {
        return res.status(400).json({
          success: false,
          message: `Circular dependency detected in import: ${cycleCheck.cycleChain.join(' → ')}`,
          cycleChain: cycleCheck.cycleChain
        });
      }
    }

    const lockedTasks = recalculateLocks(preparedTasks);
    for (const task of lockedTasks) {
      if (task.locked && (task.status === 'In Progress' || task.status === 'Done')) {
        return res.status(400).json({
          success: false,
          message: `Imported task "${task.title}" cannot have status "${task.status}" while its dependencies are incomplete.`
        });
      }
    }

    // 3. Only after full validation succeeds, replace user's workspace tasks
    await Task.deleteMany({ userId });
    await Task.insertMany(lockedTasks);
    await recordActivity(userId, `Imported workspace: ${lockedTasks.length} tasks`, 'system');

    const savedTasks = await Task.find({ userId }).sort({ createdAt: 1 });
    res.status(200).json({
      success: true,
      message: `Successfully imported ${savedTasks.length} tasks.`,
      count: savedTasks.length,
      data: savedTasks,
      tasks: savedTasks
    });
  } catch (error) {
    next(error);
  }
};
