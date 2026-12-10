import { useState, useMemo } from 'react';
import { TaskCard } from './TaskCard.jsx';

const COLUMNS = [
  { status: 'Backlog', dotColor: 'bg-flow-backlog', countId: 'count-Backlog' },
  { status: 'Todo', dotColor: 'bg-flow-todo', countId: 'count-Todo' },
  {
    status: 'In Progress',
    dotColor: 'bg-flow-progress',
    countId: 'count-InProgress'
  },
  { status: 'Done', dotColor: 'bg-flow-done', countId: 'count-Done' }
];

export const KanbanBoard = ({
  filteredTasks,
  allTasks,
  shakingTaskId,
  onMoveTask,
  onInspectTask,
  onEditTask,
  onDeleteTask,
  onQuickAdd
}) => {
  const [draggedTaskId, setDraggedTaskId] = useState(null);
  const [dragOverColumn, setDragOverColumn] = useState(null);

  // Group filtered tasks by column only when filteredTasks changes (avoids re-grouping during drag hover)
  const tasksByColumn = useMemo(() => {
    const grouped = {
      Backlog: [],
      Todo: [],
      'In Progress': [],
      Done: []
    };
    for (const task of filteredTasks) {
      if (grouped[task.status]) {
        grouped[task.status].push(task);
      }
    }
    return grouped;
  }, [filteredTasks]);

  const handleDragStart = (e, taskId) => {
    setDraggedTaskId(taskId);
    e.dataTransfer.setData('text/plain', taskId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragEnd = () => {
    setDraggedTaskId(null);
    setDragOverColumn(null);
  };

  const handleDragOver = (e, status) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverColumn !== status) {
      setDragOverColumn(status);
    }
  };

  const handleDragLeave = (e, status) => {
    if (!e.currentTarget.contains(e.relatedTarget) && dragOverColumn === status) {
      setDragOverColumn(null);
    }
  };

  const handleDrop = (e, targetStatus) => {
    e.preventDefault();
    setDragOverColumn(null);
    const taskId = e.dataTransfer.getData('text/plain') || draggedTaskId;
    setDraggedTaskId(null);
    if (!taskId) return;
    onMoveTask(taskId, targetStatus);
  };

  return (
    <section
      id="kanbanBoard"
      className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 items-start min-h-[500px]"
    >
      {COLUMNS.map((col) => {
        const colTasks = tasksByColumn[col.status] || [];
        const isOver = dragOverColumn === col.status;

        return (
          <div
            key={col.status}
            className="bg-flow-secondary border border-flow-border rounded-2xl p-4 flex flex-col gap-3.5 max-h-[80vh]"
          >
            <div className="flex items-center justify-between pb-2.5 border-b border-flow-border">
              <div className="flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-full ${col.dotColor}`} />
                <span className="text-sm font-bold uppercase tracking-wider text-flow-main">
                  {col.status}
                </span>
              </div>
              <span
                id={col.countId}
                className="bg-flow-card text-flow-muted text-[11px] font-bold px-2 py-0.5 rounded-full border border-flow-border"
              >
                {colTasks.length}
              </span>
            </div>

            <div
              id={`list-${col.status}`}
              data-status={col.status}
              className={`flex flex-col gap-3 min-h-[200px] overflow-y-auto pr-1 flex-1 transition-colors rounded-[10px] ${
                isOver
                  ? 'bg-flow-accent/5 border-2 border-dashed border-flow-accent p-1'
                  : ''
              }`}
              onDragOver={(e) => handleDragOver(e, col.status)}
              onDragLeave={(e) => handleDragLeave(e, col.status)}
              onDrop={(e) => handleDrop(e, col.status)}
            >
              {colTasks.length > 0 ? (
                colTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    allTasks={allTasks}
                    isDragging={draggedTaskId === task.id}
                    isShaking={shakingTaskId === task.id}
                    onDragStart={handleDragStart}
                    onDragEnd={handleDragEnd}
                    onInspect={onInspectTask}
                    onEdit={onEditTask}
                    onDelete={onDeleteTask}
                  />
                ))
              ) : (
                <div className="flex flex-col items-center justify-center p-6 border border-dashed border-flow-border rounded-[10px] text-flow-dim text-center text-xs h-[120px]">
                  {col.status === 'Todo' ? (
                    <>
                      <span>No tasks here yet.</span>
                      <button
                        type="button"
                        onClick={onQuickAdd}
                        className="bg-transparent text-[11px] text-flow-accent font-semibold mt-1.5 hover:underline cursor-pointer"
                      >
                        + Add Task
                      </button>
                    </>
                  ) : col.status === 'In Progress' ? (
                    'Move a ready task here when work begins.'
                  ) : (
                    'No tasks here yet.'
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </section>
  );
};
