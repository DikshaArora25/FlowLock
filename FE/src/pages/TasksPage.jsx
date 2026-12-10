import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { TaskModal } from '../components/TaskModal.jsx';
import { DeleteConfirmModal } from '../components/DeleteConfirmModal.jsx';
import { DependencyInspectorModal } from '../components/DependencyInspectorModal.jsx';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useDebounce } from '../hooks/useDebounce.js';

export const TasksPage = () => {
  const navigate = useNavigate();
  const {
    tasks,
    taskMap,
    loading,
    loadWorkspace,
    addTask,
    updateTask,
    deleteTask,
    getFilteredTasks
  } = useWorkspace();
  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchQuery, 200);
  const [filterStatus, setFilterStatus] = useState('all');
  const [sortBy, setSortBy] = useState('priority');
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [inspectorTask, setInspectorTask] = useState(null);
  const [taskToDelete, setTaskToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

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

  const filteredTasks = useMemo(
    () =>
      getFilteredTasks({
        search: debouncedSearch,
        filterStatus,
        sortBy
      }),
    [getFilteredTasks, debouncedSearch, filterStatus, sortBy]
  );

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

  return (
    <div className="flex-1 flex flex-col">
      <section className="px-4 sm:px-6 pt-6 pb-2 text-center">
        <div className="max-w-2xl mx-auto">
          <h1 className="text-2xl sm:text-4xl font-extrabold text-flow-main mb-3">
            Manage Your Tasks Efficiently
          </h1>
          <p className="text-sm sm:text-base text-flow-muted mb-6 leading-relaxed">
            Create, prioritize, and track progress with sleek, dependency‑aware UI.
          </p>
          <a href="#tasksGrid" className="btn btn-primary no-underline">
            Explore Tasks ↓
          </a>
        </div>
      </section>

      <main className="p-4 sm:p-6 flex-1 max-w-[1400px] mx-auto w-full flex flex-col gap-6">
        <div className="bg-flow-secondary/80 backdrop-blur-md border border-flow-border rounded-2xl p-4 sm:p-6 shadow-flow-md">
          <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-flow-border">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1 flex-wrap">
              <div className="relative min-w-[200px] flex-1 max-w-xs">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-flow-dim text-sm">
                  🔍
                </span>
                <input
                  type="text"
                  id="searchInput"
                  className="w-full bg-flow-card border border-flow-border rounded-[10px] py-2 pl-9 pr-3 text-flow-main text-[13px] focus:border-flow-accent focus:ring-2 focus:ring-flow-accent/20 outline-none transition-all"
                  placeholder="Search tasks, assignees..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <select
                id="filterSelect"
                className="filter-select"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
              >
                <option value="all">Filter: All Tasks</option>
                <option value="Todo">Status: Todo</option>
                <option value="In Progress">Status: In Progress</option>
                <option value="Done">Status: Done</option>
                <option value="Backlog">Status: Backlog</option>
                <option value="locked">State: 🔒 Blocked Only</option>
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

            <div className="flex items-center justify-between sm:justify-end gap-3">
              <span
                id="tasksCountBadge"
                className="text-xs text-flow-muted font-semibold"
              >
                Showing {filteredTasks.length} of {tasks.length} Tasks
              </span>
              <button
                type="button"
                id="addTaskBtn"
                className="btn btn-primary text-xs py-2 px-3.5"
                onClick={() => {
                  setEditingTask(null);
                  setIsTaskModalOpen(true);
                }}
              >
                ➕ New Task
              </button>
            </div>
          </section>

          <section id="tasksGrid" className="flex flex-col gap-3 mt-5">
            {loading && tasks.length === 0 ? (
              <div className="bg-flow-card border border-flow-border rounded-xl p-10 flex flex-col items-center justify-center gap-3 text-flow-muted">
                <div className="w-7 h-7 border-2 border-flow-accent border-t-transparent rounded-full animate-spin" />
                <span className="text-sm">Loading tasks...</span>
              </div>
            ) : filteredTasks.length === 0 ? (
              <div className="bg-flow-card border border-flow-border rounded-xl p-10 text-center text-flow-muted text-sm">
                🔍 No matching tasks found. Try resetting filters or creating a new task.
              </div>
            ) : (
              filteredTasks.map((task) => {
                const isDone = task.status === 'Done';
                const isLocked = task.locked && !isDone;
                const blockingTitles = (task.dependsOn || []).map((depId) => {
                  const dep = taskMap.get(depId);
                  return dep ? dep.title : depId;
                });

                return (
                  <div
                    key={task.id}
                    className={`tasks-row-card flex-col lg:flex-row gap-4 ${
                      isLocked ? 'card-locked-border' : ''
                    }`}
                  >
                    <div className="tasks-row-main w-full">
                      <div className="tasks-row-top flex-wrap">
                        <span
                          className={`badge ${
                            isDone
                              ? 'badge-done'
                              : isLocked
                              ? 'badge-locked'
                              : 'badge-ready'
                          }`}
                        >
                          {isDone
                            ? '✓ DONE'
                            : isLocked
                            ? '🔒 BLOCKED'
                            : '⚡ READY'}
                        </span>
                        <span
                          className={`priority-badge priority-${task.priority.toLowerCase()}`}
                        >
                          {task.priority}
                        </span>
                        <span className="text-[11px] text-flow-dim">
                          Due: {task.dueDate || 'No Date'}
                        </span>
                      </div>

                      <h3 className="tasks-row-title">
                        <Link
                          to={`/tasks/${task.id}`}
                          className="text-flow-main hover:text-flow-accent no-underline transition-colors"
                        >
                          {task.title}
                        </Link>
                      </h3>
                      <p className="tasks-row-desc">
                        {task.description || 'No description provided.'}
                      </p>

                      <div className="tasks-row-meta flex-wrap">
                        <span>
                          👤 Assignee: <strong>{task.assignee}</strong>
                        </span>
                        <span>
                          📌 Status: <strong>{task.status}</strong>
                        </span>
                        {blockingTitles.length > 0 && (
                          <span
                            className={
                              isLocked ? 'text-flow-locked' : 'text-flow-muted'
                            }
                          >
                            🔗 Depends on: {blockingTitles.join(', ')}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap shrink-0 lg:pl-5">
                      <button
                        type="button"
                        className="btn btn-secondary text-xs py-1.5 px-3"
                        onClick={() => navigate(`/tasks/${task.id}`)}
                      >
                        📄 Details
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary text-xs py-1.5 px-3"
                        onClick={() => setInspectorTask(task)}
                      >
                        🔍 Inspect
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-edit-task text-xs py-1.5 px-3"
                        onClick={() => {
                          setEditingTask(task);
                          setIsTaskModalOpen(true);
                        }}
                      >
                        ✏️ Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary text-xs py-1.5 px-3 text-flow-locked"
                        onClick={() => setTaskToDelete(task)}
                      >
                        🗑️ Delete
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </section>
        </div>
      </main>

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
    </div>
  );
};
