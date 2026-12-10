import { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { TaskModal } from '../components/TaskModal.jsx';
import { DependencyInspectorModal } from '../components/DependencyInspectorModal.jsx';
import { DeleteConfirmModal } from '../components/DeleteConfirmModal.jsx';
import { canMoveTask, getBlockingDependencies } from '../utils/dependencyEngine.js';
import { formatDate } from '../utils/dateUtils.js';

const STATUS_OPTIONS = ['Backlog', 'Todo', 'In Progress', 'Done'];

export const TaskDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const {
    tasks,
    taskMap,
    loadWorkspace,
    fetchTaskById,
    updateTask,
    moveTaskStatus,
    deleteTask
  } = useWorkspace();

  const [fetchedTask, setFetchedTask] = useState(null);
  const [pageLoading, setPageLoading] = useState(true);
  const [errorState, setErrorState] = useState(null);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [inspectorTask, setInspectorTask] = useState(null);
  const [taskToDelete, setTaskToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [movingStatus, setMovingStatus] = useState(false);

  const loadDetails = useCallback(async () => {
    setPageLoading(true);
    setErrorState(null);

    if (tasks.length === 0) {
      await loadWorkspace();
    }

    const res = await fetchTaskById(id);
    if (res.success && res.task) {
      setFetchedTask(res.task);
    } else {
      const fromContext = tasks.find((t) => t.id === id || t._id === id);
      if (fromContext) {
        setFetchedTask(fromContext);
      } else {
        setErrorState({
          message: res.message || `Task "${id}" was not found.`,
          isNotFound: res.status === 404,
          isNetworkError: Boolean(res.isNetworkError)
        });
      }
    }
    setPageLoading(false);
  }, [id, tasks, loadWorkspace, fetchTaskById]);

  useEffect(() => {
    loadDetails();
  }, [id]);

  // Prefer live synchronized task from WorkspaceContext when available
  const task = useMemo(() => {
    return (
      taskMap.get(id) ||
      tasks.find((t) => t._id === id) ||
      fetchedTask
    );
  }, [id, taskMap, tasks, fetchedTask]);

  const prerequisites = useMemo(() => {
    if (!task || !Array.isArray(task.dependsOn)) return [];
    return task.dependsOn.map((depId) => ({
      id: depId,
      task: taskMap.get(depId) || null
    }));
  }, [task, taskMap]);

  const downstreamDependents = useMemo(() => {
    if (!task) return [];
    return tasks.filter(
      (t) => Array.isArray(t.dependsOn) && t.dependsOn.includes(task.id)
    );
  }, [task, tasks]);

  const blockingDeps = useMemo(() => {
    if (!task) return [];
    return getBlockingDependencies(task, tasks);
  }, [task, tasks]);

  const handleStatusChange = async (newStatus) => {
    if (!task || task.status === newStatus || movingStatus) return;

    const validation = canMoveTask(task, newStatus, tasks);
    if (!validation.allowed) {
      showToast(`🔒 ${validation.reason}`, 'error', 5000);
      setInspectorTask(task);
      return;
    }

    setMovingStatus(true);
    try {
      const result = await moveTaskStatus(task.id, newStatus);
      if (result.success) {
        setFetchedTask(result.task);
        showToast(`✓ Moved "${result.task.title}" to ${newStatus}`, 'success');
      } else {
        showToast(`🔒 ${result.message}`, 'error', 5000);
      }
    } finally {
      setMovingStatus(false);
    }
  };

  const handleTaskSubmit = async (taskId, formData) => {
    const result = await updateTask(taskId, formData);
    if (result.success) {
      setFetchedTask(result.task);
      showToast(`✓ Updated "${result.task.title}"`, 'success');
    }
    return result;
  };

  const handleConfirmDelete = async (taskId) => {
    setDeleting(true);
    try {
      const result = await deleteTask(taskId, true);
      if (result.success) {
        showToast('Task deleted successfully.', 'success');
        navigate('/tasks', { replace: true });
      } else {
        showToast(result.message || 'Failed to delete task.', 'error');
        setTaskToDelete(null);
      }
    } finally {
      setDeleting(false);
    }
  };

  if (pageLoading && !task) {
    return (
      <main className="p-6 max-w-5xl mx-auto w-full flex-1 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-flow-muted">
          <div className="w-8 h-8 border-2 border-flow-accent border-t-transparent rounded-full animate-spin" />
          <p className="text-sm">Loading task details...</p>
        </div>
      </main>
    );
  }

  if (!task) {
    return (
      <main className="p-6 max-w-3xl mx-auto w-full flex-1 flex items-center justify-center">
        <div className="w-full bg-flow-secondary border border-flow-border rounded-2xl p-8 text-center shadow-flow-md">
          <div className="text-4xl mb-3">{errorState?.isNetworkError ? '📡' : '🔍'}</div>
          <h1 className="text-xl font-bold text-flow-main mb-2">
            {errorState?.isNetworkError
              ? 'Unable to Load Task Details'
              : 'Task Not Found'}
          </h1>
          <p className="text-sm text-flow-muted mb-6">
            {errorState?.message || `No task matches ID "${id}".`}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/tasks')}
              className="btn btn-primary"
            >
              ← Back to Tasks
            </button>
            <button
              type="button"
              onClick={loadDetails}
              className="btn btn-secondary"
            >
              ↻ Retry
            </button>
          </div>
        </div>
      </main>
    );
  }

  const isDone = task.status === 'Done';
  const isLocked = Boolean(task.locked) && !isDone;
  const priorityTone =
    task.priority === 'High'
      ? 'text-flow-prio-high bg-flow-prio-high/15 border-flow-prio-high/30'
      : task.priority === 'Low'
      ? 'text-flow-prio-low bg-flow-prio-low/15 border-flow-prio-low/30'
      : 'text-flow-prio-medium bg-flow-prio-medium/15 border-flow-prio-medium/30';

  return (
    <main className="p-4 sm:p-6 max-w-5xl mx-auto w-full flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-flow-muted">
          <Link to="/dashboard" className="hover:text-flow-main no-underline">
            Workspace
          </Link>
          <span>/</span>
          <Link to="/tasks" className="hover:text-flow-main no-underline">
            Tasks
          </Link>
          <span>/</span>
          <span className="text-flow-main font-semibold truncate max-w-[200px]">
            {task.title}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="btn btn-secondary text-xs py-2 px-3"
          >
            ← Back
          </button>
          <button
            type="button"
            onClick={() => setInspectorTask(task)}
            className="btn btn-secondary text-xs py-2 px-3"
          >
            🔍 Inspect Graph
          </button>
          <button
            type="button"
            onClick={() => setIsTaskModalOpen(true)}
            className="btn btn-primary text-xs py-2 px-3.5"
          >
            ✏️ Edit Task
          </button>
          <button
            type="button"
            onClick={() => setTaskToDelete(task)}
            className="btn btn-danger text-xs py-2 px-3.5"
          >
            🗑️ Delete
          </button>
        </div>
      </div>

      <section
        className={`bg-flow-secondary border border-flow-border rounded-2xl p-6 shadow-flow-md ${
          isLocked ? 'border-l-4 border-l-flow-locked' : ''
        }`}
      >
        <div className="flex flex-wrap items-center gap-2.5 mb-3">
          <span
            className={`badge ${
              isDone ? 'badge-done' : isLocked ? 'badge-locked' : 'badge-ready'
            }`}
          >
            {isDone ? '✓ DONE' : isLocked ? '🔒 BLOCKED' : '⚡ READY'}
          </span>
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase border ${priorityTone}`}
          >
            ⚡ {task.priority} Priority
          </span>
          <span className="text-[11px] font-mono text-flow-dim bg-flow-card px-2 py-0.5 rounded border border-flow-border">
            ID: {task.id}
          </span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-flow-main mb-3">
          {task.title}
        </h1>

        <p className="text-sm text-flow-muted leading-relaxed mb-6">
          {task.description || 'No technical description provided.'}
        </p>

        {isLocked && blockingDeps.length > 0 && (
          <div className="mb-6 p-3.5 rounded-xl bg-flow-locked/10 border border-flow-locked/30 text-xs sm:text-sm text-flow-main">
            <strong className="text-flow-locked">🔒 Blocked by incomplete prerequisites:</strong>{' '}
            {blockingDeps.map((dep, idx) => (
              <span key={dep.id}>
                <button
                  type="button"
                  onClick={() => navigate(`/tasks/${dep.id}`)}
                  className="underline font-semibold text-flow-main hover:text-flow-accent bg-transparent p-0"
                >
                  {dep.title}
                </button>
                {idx < blockingDeps.length - 1 ? ', ' : ''}
              </span>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-4 border-t border-flow-border">
          <div className="bg-flow-card border border-flow-border rounded-xl p-3.5">
            <span className="text-[11px] uppercase tracking-wider text-flow-dim font-semibold block mb-1">
              Current Column
            </span>
            <span className="text-sm font-bold text-flow-main">{task.status}</span>
          </div>

          <div className="bg-flow-card border border-flow-border rounded-xl p-3.5">
            <span className="text-[11px] uppercase tracking-wider text-flow-dim font-semibold block mb-1">
              Assignee
            </span>
            <span className="text-sm font-bold text-flow-main">
              👤 {task.assignee || 'Unassigned'}
            </span>
          </div>

          <div className="bg-flow-card border border-flow-border rounded-xl p-3.5">
            <span className="text-[11px] uppercase tracking-wider text-flow-dim font-semibold block mb-1">
              Due Date
            </span>
            <span className="text-sm font-bold text-flow-main">
              📅 {formatDate(task.dueDate)}
            </span>
          </div>

          <div className="bg-flow-card border border-flow-border rounded-xl p-3.5">
            <span className="text-[11px] uppercase tracking-wider text-flow-dim font-semibold block mb-1">
              Prerequisites
            </span>
            <span className="text-sm font-bold text-flow-main">
              🔗 {prerequisites.length} Linked
            </span>
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-flow-border">
          <span className="text-xs font-semibold uppercase tracking-wider text-flow-dim block mb-2.5">
            Workflow Transition (Dependency-Validated)
          </span>
          <div className="flex flex-wrap gap-2">
            {STATUS_OPTIONS.map((statusOption) => {
              const isCurrent = task.status === statusOption;
              return (
                <button
                  key={statusOption}
                  type="button"
                  disabled={isCurrent || movingStatus}
                  onClick={() => handleStatusChange(statusOption)}
                  className={`px-3.5 py-2 rounded-[10px] text-xs font-semibold border transition-all ${
                    isCurrent
                      ? 'bg-flow-accent text-white border-flow-accent cursor-default'
                      : 'bg-flow-card text-flow-main border-flow-border hover:bg-flow-card-hover hover:border-flow-border-hover'
                  } disabled:opacity-70`}
                >
                  {isCurrent ? `✓ ${statusOption}` : `Move to ${statusOption}`}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-flow-secondary border border-flow-border rounded-2xl p-5">
          <h2 className="text-sm font-bold uppercase tracking-wider text-flow-muted mb-3">
            🔗 Depends On (Prerequisites)
          </h2>
          {prerequisites.length === 0 ? (
            <div className="p-4 border border-dashed border-flow-border rounded-xl text-xs text-flow-dim text-center">
              No prerequisites. This task can begin immediately.
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {prerequisites.map(({ id: depId, task: depTask }) => (
                <button
                  key={depId}
                  type="button"
                  onClick={() => depTask && navigate(`/tasks/${depTask.id}`)}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-flow-card hover:bg-flow-card-hover border border-flow-border hover:border-flow-accent/50 text-left transition-all w-full"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-flow-main truncate">
                      {depTask ? depTask.title : `Missing Task (${depId})`}
                    </div>
                    <div className="text-[11px] text-flow-muted mt-0.5">
                      {depTask
                        ? `Status: ${depTask.status} · Assignee: ${depTask.assignee}`
                        : 'Reference missing from workspace'}
                    </div>
                  </div>
                  <span
                    className={`badge shrink-0 ${
                      depTask?.status === 'Done'
                        ? 'badge-done'
                        : 'badge-locked'
                    }`}
                  >
                    {depTask?.status === 'Done' ? '✓ DONE' : '⏳ PENDING'}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="bg-flow-secondary border border-flow-border rounded-2xl p-5">
          <h2 className="text-sm font-bold uppercase tracking-wider text-flow-muted mb-3">
            🚫 Downstream Dependents (Blocked By This)
          </h2>
          {downstreamDependents.length === 0 ? (
            <div className="p-4 border border-dashed border-flow-border rounded-xl text-xs text-flow-dim text-center">
              No downstream tasks depend on this task.
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {downstreamDependents.map((dep) => (
                <button
                  key={dep.id}
                  type="button"
                  onClick={() => navigate(`/tasks/${dep.id}`)}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-flow-card hover:bg-flow-card-hover border border-flow-border hover:border-flow-accent/50 text-left transition-all w-full"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-flow-main truncate">
                      {dep.title}
                    </div>
                    <div className="text-[11px] text-flow-muted mt-0.5">
                      Status: {dep.status} · Assignee: {dep.assignee}
                    </div>
                  </div>
                  <span
                    className={`badge shrink-0 ${
                      dep.status === 'Done'
                        ? 'badge-done'
                        : dep.locked
                        ? 'badge-locked'
                        : 'badge-ready'
                    }`}
                  >
                    {dep.status === 'Done'
                      ? '✓ DONE'
                      : dep.locked
                      ? '🔒 LOCKED'
                      : '⚡ READY'}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      <TaskModal
        isOpen={isTaskModalOpen}
        editingTask={task}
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
