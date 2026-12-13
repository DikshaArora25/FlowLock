import { useState, useEffect, useRef, useMemo } from 'react';
import { validateTaskForm } from '../utils/validation.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export const TaskModal = ({
  isOpen,
  editingTask,
  allTasks,
  onClose,
  onSubmitTask
}) => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const titleInputRef = useRef(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [assignee, setAssignee] = useState('Unassigned');
  const [dueDate, setDueDate] = useState('');
  const [status, setStatus] = useState('Todo');
  const [dependsOn, setDependsOn] = useState([]);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const defaultAssignee = user?.name || 'Unassigned';
    if (editingTask) {
      setTitle(editingTask.title || '');
      setDescription(editingTask.description || '');
      setPriority(editingTask.priority || 'Medium');
      setAssignee(editingTask.assignee || defaultAssignee);
      setDueDate(editingTask.dueDate || '');
      setStatus(editingTask.status || 'Todo');
      setDependsOn(
        Array.isArray(editingTask.dependsOn) ? [...editingTask.dependsOn] : []
      );
    } else {
      setTitle('');
      setDescription('');
      setPriority('Medium');
      setAssignee(defaultAssignee);
      setDueDate('');
      setStatus('Todo');
      setDependsOn([]);
    }
    setErrors({});
    setServerError('');
    setSubmitting(false);

    // Focus title input once modal is mounted
    const focusTimer = setTimeout(() => {
      titleInputRef.current?.focus();
    }, 30);
    return () => clearTimeout(focusTimer);
  }, [isOpen, editingTask, user?.name]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, submitting, onClose]);

  const currentTaskId = editingTask ? editingTask.id : '';

  const availableTasks = useMemo(
    () => allTasks.filter((t) => t.id !== currentTaskId),
    [allTasks, currentTaskId]
  );

  if (!isOpen) return null;

  const toggleDependency = (depId) => {
    setDependsOn((prev) =>
      prev.includes(depId) ? prev.filter((id) => id !== depId) : [...prev, depId]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    setServerError('');

    const formData = {
      title: title.trim(),
      description: description.trim(),
      priority,
      assignee: assignee.trim(),
      dueDate,
      status,
      dependsOn
    };

    const validation = validateTaskForm(formData, currentTaskId, allTasks);
    if (!validation.isValid) {
      setErrors(validation.errors);
      const firstKey = Object.keys(validation.errors)[0];
      showToast(validation.errors[firstKey] || 'Please fix the form errors.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const result = await onSubmitTask(currentTaskId, formData);
      if (result.success) {
        onClose();
      } else {
        const msg = result.message || 'Failed to save task.';
        setServerError(msg);
        showToast(`Error: ${msg}`, 'error');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      id="taskModal"
      className="modal-backdrop active"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <h3 id="formTitle" className="modal-title">
            {editingTask ? 'Edit Task' : 'Create New Task'}
          </h3>
          <button
            type="button"
            className="btn-icon btn-close-modal flex items-center justify-center"
            onClick={onClose}
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        <form id="taskForm" onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label" htmlFor="taskTitle">
                Task Title *
              </label>
              <input
                ref={titleInputRef}
                type="text"
                id="taskTitle"
                className="form-input"
                placeholder="e.g., Build Authentication API"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              {errors.title && (
                <div id="error-title" className="form-error active">
                  {errors.title}
                </div>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="taskDescription">
                Description *
              </label>
              <textarea
                id="taskDescription"
                className="form-textarea"
                placeholder="Detailed technical scope of the task..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              {errors.description && (
                <div id="error-description" className="form-error active">
                  {errors.description}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="form-group">
                <label className="form-label" htmlFor="taskPriority">
                  Priority
                </label>
                <select
                  id="taskPriority"
                  className="form-select"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                >
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="taskAssignee">
                  Assignee
                </label>
                <input
                  type="text"
                  id="taskAssignee"
                  className="form-input"
                  value={assignee}
                  onChange={(e) => setAssignee(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="form-group">
                <label className="form-label" htmlFor="taskDueDate">
                  Due Date
                </label>
                <input
                  type="date"
                  id="taskDueDate"
                  className="form-input"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
                {errors.dueDate && (
                  <div id="error-dueDate" className="form-error active">
                    {errors.dueDate}
                  </div>
                )}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="taskStatus">
                  {editingTask ? 'Status' : 'Initial Status'}
                </label>
                <select
                  id="taskStatus"
                  className="form-select"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="Backlog">Backlog</option>
                  <option value="Todo">Todo</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Done">Done</option>
                </select>
                {errors.status && (
                  <div id="error-status" className="form-error active">
                    {errors.status}
                  </div>
                )}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">
                Prerequisite Dependencies (Depends On)
              </label>
              <div id="dependencyCheckboxes" className="dependency-select-box">
                {availableTasks.length === 0 ? (
                  <span className="text-xs text-flow-dim">
                    No other tasks available for dependency selection.
                  </span>
                ) : (
                  availableTasks.map((t) => (
                    <label key={t.id} className="dependency-checkbox-item">
                      <input
                        type="checkbox"
                        name="dependsOn"
                        value={t.id}
                        checked={dependsOn.includes(t.id)}
                        onChange={() => toggleDependency(t.id)}
                      />
                      <span className="text-xs text-flow-main">{t.title}</span>
                      <span className="text-[10px] text-flow-dim ml-auto">
                        ({t.status})
                      </span>
                    </label>
                  ))
                )}
              </div>
              {errors.dependsOn && (
                <div id="error-dependsOn" className="form-error active">
                  {errors.dependsOn}
                </div>
              )}
            </div>

            {serverError && (
              <div
                id="taskModalServerError"
                className="form-error-banner active"
                role="alert"
                aria-live="polite"
                style={{ display: 'block' }}
              >
                {serverError}
              </div>
            )}
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary btn-close-modal"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="submit"
              id="submitTaskBtn"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting
                ? 'Saving...'
                : editingTask
                ? 'Save Changes'
                : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
