import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { MetricsGrid } from '../components/MetricsGrid.jsx';
import { KanbanBoard } from '../components/KanbanBoard.jsx';
import { TaskModal } from '../components/TaskModal.jsx';
import { DependencyInspectorModal } from '../components/DependencyInspectorModal.jsx';
import { DeleteConfirmModal } from '../components/DeleteConfirmModal.jsx';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useDebounce } from '../hooks/useDebounce.js';
import { canMoveTask } from '../utils/dependencyEngine.js';
import {
  exportBoardAsJSON,
  parseAndValidateImportedJSON
} from '../services/storage.js';

export const DashboardPage = () => {
  const {
    tasks,
    activities,
    loading,
    metrics,
    loadWorkspace,
    addTask,
    updateTask,
    moveTaskStatus,
    deleteTask,
    resetDemoWorkspace,
    importBoardTasks,
    getFilteredTasks,
    getFirstLockedTask,
    getFirstBlockingDependency
  } = useWorkspace();
  const { showToast } = useToast();
  const location = useLocation();

  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 200);
  const [filterStatus, setFilterStatus] = useState('all');
  const [sortBy, setSortBy] = useState('priority');

  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [inspectorTask, setInspectorTask] = useState(null);
  const [taskToDelete, setTaskToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [shakingTaskId, setShakingTaskId] = useState(null);

  const fileInputRef = useRef(null);

  useEffect(() => {
    let mounted = true;
    loadWorkspace().then((res) => {
      if (mounted && !res.success && res.message) {
        showToast(`⚠️ Server Connection: ${res.message}`, 'error', 7000);
      }
    });
    return () => {
      mounted = false;
    };
  }, [loadWorkspace, showToast]);

  const openInspectorForFirstLocked = useCallback(() => {
    const locked = getFirstLockedTask();
    if (!locked) {
      showToast('No locked tasks currently in workspace.', 'info');
      return;
    }
    setInspectorTask(locked);
  }, [getFirstLockedTask, showToast]);

  useEffect(() => {
    if (location.hash === '#inspector' && tasks.length > 0) {
      const target = getFirstLockedTask() || tasks[0];
      if (target) {
        setInspectorTask(target);
      }
    }
  }, [location.hash, tasks, getFirstLockedTask]);

  const triggerShake = useCallback((taskId) => {
    setShakingTaskId(taskId);
    setTimeout(() => {
      setShakingTaskId((prev) => (prev === taskId ? null : prev));
    }, 600);
  }, []);

  const handleMoveTask = async (taskId, targetStatus) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task || task.status === targetStatus) return;

    const validation = canMoveTask(task, targetStatus, tasks);
    if (!validation.allowed) {
      triggerShake(taskId);
      showToast(`🔒 ${validation.reason}`, 'error', 5000);
      setInspectorTask(task);
      return;
    }

    const result = await moveTaskStatus(taskId, targetStatus);
    if (!result.success) {
      triggerShake(taskId);
      showToast(`🔒 ${result.message}`, 'error', 5000);
      const refreshed = tasks.find((t) => t.id === taskId);
      if (refreshed && refreshed.locked) {
        setInspectorTask(refreshed);
      }
    } else {
      showToast(`✓ "${result.task.title}" → ${targetStatus}`, 'success');
    }
  };

  const handleTaskSubmit = async (taskId, formData) => {
    let result;
    if (taskId) {
      result = await updateTask(taskId, formData);
      if (result.success) {
        showToast(`✓ Updated "${result.task.title}"`, 'success');
      }
    } else {
      result = await addTask(formData);
      if (result.success) {
        showToast(`✓ Created "${result.task.title}"`, 'success');
      }
    }

    if (result.success) {
      setSearchInput('');
    }
    return result;
  };

  const handleConfirmDelete = async (taskId) => {
    setDeleting(true);
    try {
      const result = await deleteTask(taskId, true);
      if (result.success) {
        showToast('Task deleted successfully.', 'success');
      } else {
        showToast(result.message || 'Failed to delete task.', 'error');
      }
      setTaskToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleResetDemo = async () => {
    const res = await resetDemoWorkspace();
    if (res.success) {
      showToast('Workspace reset to initial demo state in MongoDB', 'success');
    } else {
      showToast(res.message || 'Failed to reset workspace.', 'error');
    }
  };

  const handleCompletePrereq = async () => {
    const blocking = getFirstBlockingDependency();
    if (!blocking) {
      showToast(
        'No blocking dependencies found. Try resetting the workspace first.',
        'warning'
      );
      return;
    }
    const result = await moveTaskStatus(blocking.id, 'Done');
    if (result.success) {
      const unlocked = result.affectedDependents || [];
      const unlockedNames = unlocked
        .filter((t) => !t.locked)
        .map((t) => t.title)
        .join(', ');
      showToast(
        unlockedNames
          ? `✓ Completed "${blocking.title}"! Unblocked: ${unlockedNames}`
          : `✓ Completed "${blocking.title}"!`,
        'success',
        5000
      );
    } else {
      showToast(result.message, 'error');
    }
  };

  const handleSimulateBlockedMove = () => {
    const locked = getFirstLockedTask();
    if (!locked) {
      showToast(
        'No locked tasks in workspace. Reset workspace to try this demo.',
        'warning'
      );
      return;
    }
    const cardEl = document.getElementById(`card-${locked.id}`);
    if (cardEl) {
      cardEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    triggerShake(locked.id);
    const validation = canMoveTask(locked, 'In Progress', tasks);
    showToast(
      `🔒 ${validation.reason || `Task "${locked.title}" is locked.`}`,
      'error',
      5000
    );
    setInspectorTask(locked);
  };

  const handleExportJson = () => {
    exportBoardAsJSON(tasks);
    showToast('Board exported as JSON', 'success');
  };

  const handleImportFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const parsed = parseAndValidateImportedJSON(event.target.result);
      if (parsed.success) {
        const importResult = await importBoardTasks(parsed.tasks);
        if (importResult.success) {
          showToast(
            `Imported ${parsed.tasks.length} tasks successfully to MongoDB!`,
            'success'
          );
        } else {
          showToast(`Import failed: ${importResult.message}`, 'error', 6000);
        }
      } else {
        showToast(`Import Error: ${parsed.error}`, 'error', 6000);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const filteredTasks = useMemo(
    () =>
      getFilteredTasks({
        search: debouncedSearch,
        filterStatus,
        sortBy
      }),
    [getFilteredTasks, debouncedSearch, filterStatus, sortBy]
  );

  const recentActivities = useMemo(() => activities.slice(0, 20), [activities]);

  return (
    <main className="p-4 sm:p-6 flex-1 max-w-[1600px] mx-auto w-full flex flex-col gap-6">
      <section className="bg-gradient-to-r from-flow-accent/15 to-flow-cyan/15 border border-flow-accent/25 rounded-2xl px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="text-xl">⚡</span>
          <div>
            <h2 className="text-sm font-bold text-flow-main">
              Dependency Engine: ACTIVE
            </h2>
            <p className="text-xs text-flow-muted">
              Monitor dependencies, task locks, and workflow state
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            id="demoResetBtn"
            className="btn btn-secondary text-[11px] py-1.5 px-3"
            onClick={handleResetDemo}
          >
            🔄 Reset Workspace
          </button>
          <button
            type="button"
            id="demoCompleteDepBtn"
            className="btn btn-secondary text-[11px] py-1.5 px-3 border-flow-done"
            onClick={handleCompletePrereq}
          >
            ✓ Complete Prerequisite
          </button>
          <button
            type="button"
            id="demoTryLockedBtn"
            className="btn btn-secondary text-[11px] py-1.5 px-3 border-flow-locked"
            onClick={handleSimulateBlockedMove}
          >
            🔒 Simulate Blocked Move
          </button>
          <button
            type="button"
            id="demoShowChainBtn"
            className="btn btn-primary text-[11px] py-1.5 px-3"
            onClick={openInspectorForFirstLocked}
          >
            🔍 Inspect Graph
          </button>
        </div>
      </section>

      <MetricsGrid metrics={metrics} />

      <section className="bg-flow-secondary border border-flow-border rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1 flex-wrap">
          <div className="relative min-w-[220px] flex-1 max-w-sm">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-flow-dim text-sm">
              🔍
            </span>
            <input
              type="text"
              id="searchInput"
              className="w-full bg-flow-card border border-flow-border rounded-[10px] py-2 pl-9 pr-3 text-flow-main text-[13px] focus:border-flow-accent focus:ring-2 focus:ring-flow-accent/20 outline-none transition-all"
              placeholder="Search tasks, assignees, or dependencies..."
              aria-label="Search tasks, assignees, or dependencies"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>

          <select
            id="filterSelect"
            className="filter-select"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="all">Filter: All Tasks</option>
            <option value="Backlog">Status: Backlog</option>
            <option value="Todo">Status: Todo</option>
            <option value="In Progress">Status: In Progress</option>
            <option value="Done">Status: Done</option>
            <option value="locked">State: 🔒 Locked Only</option>
            <option value="High">Priority: High</option>
            <option value="Medium">Priority: Medium</option>
            <option value="Low">Priority: Low</option>
          </select>

          <select
            id="sortSelect"
            className="filter-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="priority">Sort by: Priority</option>
            <option value="dueDate">Sort by: Due Date</option>
            <option value="title">Sort by: Title</option>
            <option value="dependencies">Sort by: Dependency Count</option>
          </select>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            id="addTaskBtn"
            className="btn btn-primary text-xs py-2 px-3.5"
            title="Create a new task"
            aria-label="Create a new task"
            onClick={() => {
              setEditingTask(null);
              setIsTaskModalOpen(true);
            }}
          >
            ➕ Quick Add
          </button>
          <button
            type="button"
            id="exportJsonBtn"
            className="btn btn-secondary text-xs py-2 px-3.5"
            onClick={handleExportJson}
          >
            📥 Export Board
          </button>
          <button
            type="button"
            id="importJsonBtn"
            className="btn btn-secondary text-xs py-2 px-3.5"
            onClick={() => fileInputRef.current?.click()}
          >
            📤 Import Board
          </button>
          <input
            ref={fileInputRef}
            type="file"
            id="jsonFileInput"
            accept=".json"
            className="hidden"
            onChange={handleImportFile}
          />
        </div>
      </section>

      {loading && tasks.length === 0 ? (
        <div className="bg-flow-secondary border border-flow-border rounded-2xl p-12 flex flex-col items-center justify-center gap-3 text-flow-muted">
          <div className="w-8 h-8 border-2 border-flow-accent border-t-transparent rounded-full animate-spin" />
          <p className="text-sm">Loading Kanban workspace...</p>
        </div>
      ) : (
        <KanbanBoard
          filteredTasks={filteredTasks}
          allTasks={tasks}
          shakingTaskId={shakingTaskId}
          onMoveTask={handleMoveTask}
          onInspectTask={(task) => setInspectorTask(task)}
          onEditTask={(task) => {
            setEditingTask(task);
            setIsTaskModalOpen(true);
          }}
          onDeleteTask={(task) => setTaskToDelete(task)}
          onQuickAdd={() => {
            setEditingTask(null);
            setIsTaskModalOpen(true);
          }}
        />
      )}

      <section className="bg-flow-secondary border border-flow-border rounded-2xl px-5 py-4 flex flex-col gap-3">
        <div className="flex items-center justify-between text-sm font-bold text-flow-main">
          <span>📜 Workspace Activity</span>
          <span className="text-[11px] font-medium text-flow-dim">
            Real-time events &amp; lock propagation
          </span>
        </div>
        <div
          id="activityList"
          className="flex flex-col gap-2 max-h-[150px] overflow-y-auto"
        >
          {recentActivities.length === 0 ? (
            <div className="text-xs text-flow-dim">No recent activity logged.</div>
          ) : (
            recentActivities.map((act) => (
              <div
                key={act.id || act._id}
                className="flex items-center justify-between gap-3 text-xs text-flow-muted py-1.5 border-b border-white/5 last:border-b-0"
              >
                <span>{act.text}</span>
                <span className="activity-time shrink-0">{act.timestamp}</span>
              </div>
            ))
          )}
        </div>
      </section>

      <TaskModal
        isOpen={isTaskModalOpen}
        editingTask={editingTask}
        allTasks={tasks}
        onClose={() => setIsTaskModalOpen(false)}
        onSubmitTask={handleTaskSubmit}
      />

      <DependencyInspectorModal
        task={inspectorTask}
        allTasks={tasks}
        onClose={() => setInspectorTask(null)}
      />

      <DeleteConfirmModal
        task={taskToDelete}
        allTasks={tasks}
        deleting={deleting}
        onCancel={() => setTaskToDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </main>
  );
};
