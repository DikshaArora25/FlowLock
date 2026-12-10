import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { getBlockingDependencies } from '../utils/dependencyEngine.js';
import { formatDate } from '../utils/dateUtils.js';

export const TaskCard = ({
  task,
  allTasks,
  isDragging,
  isShaking,
  onDragStart,
  onDragEnd,
  onInspect,
  onEdit,
  onDelete
}) => {
  const depCount = Array.isArray(task.dependsOn) ? task.dependsOn.length : 0;

  const blocking = useMemo(
    () => (task.locked ? getBlockingDependencies(task, allTasks) : []),
    [task, allTasks]
  );

  const blockingNames = blocking.map((b) => b.title).join(', ');
  const priorityColorClass =
    task.priority === 'High'
      ? 'text-flow-prio-high'
      : task.priority === 'Low'
      ? 'text-flow-prio-low'
      : 'text-flow-prio-medium';

  return (
    <div
      id={`card-${task.id}`}
      data-task-id={task.id}
      className={`task-card bg-flow-card border border-flow-border hover:border-flow-border-hover rounded-[10px] p-4 flex flex-col gap-3 cursor-grab transition-all duration-200 relative shadow-flow-sm hover:-translate-y-0.5 hover:shadow-flow-md${
        task.locked ? ' is-locked' : ''
      }${isDragging ? ' dragging opacity-40 scale-[0.98]' : ''}${
        isShaking ? ' shake' : ''
      }`}
      draggable
      onDragStart={(e) => onDragStart(e, task.id)}
      onDragEnd={onDragEnd}
    >
      <div className="flex items-start justify-between gap-2">
        <Link
          to={`/tasks/${task.id}`}
          className="text-sm font-semibold text-flow-main hover:text-flow-accent leading-snug no-underline transition-colors"
          title="Open Task Details"
        >
          {task.title}
        </Link>
        {task.locked ? (
          <span
            className="card-lock-badge locked shrink-0"
            title={`Blocked by: ${blockingNames}`}
          >
            🔒 BLOCKED
          </span>
        ) : depCount > 0 ? (
          <span className="card-lock-badge unlocked shrink-0">🔓 READY</span>
        ) : null}
      </div>

      <p className="text-xs text-flow-muted leading-relaxed line-clamp-2">
        {task.description}
      </p>

      {depCount > 0 && (
        <div className="bg-black/15 rounded-[6px] px-2.5 py-1.5 text-[11px] text-flow-muted flex items-center justify-between gap-2">
          <span>
            🔗 {depCount} Dependenc{depCount > 1 ? 'ies' : 'y'}
          </span>
          {task.locked ? (
            <span className="text-flow-locked text-[10px] truncate max-w-[130px]">
              Waiting: {blocking[0] ? blocking[0].title : 'Incomplete'}
            </span>
          ) : (
            <span className="text-flow-done text-[10px] font-semibold">
              All Done
            </span>
          )}
        </div>
      )}

      <div className="flex items-center justify-between text-[11px] text-flow-dim pt-2 border-t border-white/5">
        <span className={`inline-flex items-center gap-1 font-bold ${priorityColorClass}`}>
          ⚡ {task.priority}
        </span>
        <span className="flex items-center gap-1 truncate max-w-[140px]">
          👤 {task.assignee}
        </span>
      </div>

      <div className="flex items-center justify-between text-[10px] text-flow-dim pt-0.5">
        <span>📅 {formatDate(task.dueDate)}</span>
        <Link
          to={`/tasks/${task.id}`}
          className="text-[11px] font-semibold text-flow-accent hover:underline no-underline"
        >
          Details →
        </Link>
      </div>

      <div className="flex items-center justify-end gap-1.5 mt-0.5 flex-wrap">
        <button
          type="button"
          className="card-btn btn-inspect"
          title="View Dependency Inspector"
          onClick={() => onInspect(task)}
        >
          🔍 Inspect Graph
        </button>
        <button
          type="button"
          className="card-btn btn-edit"
          title="Edit Task"
          onClick={() => onEdit(task)}
        >
          ✏️ Edit
        </button>
        <button
          type="button"
          className="card-btn btn-delete"
          title="Delete Task"
          onClick={() => onDelete(task)}
        >
          🗑️ Delete
        </button>
      </div>
    </div>
  );
};
