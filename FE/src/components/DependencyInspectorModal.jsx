import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

const getTaskState = (t) => {
  if (t.status === 'Done') return { text: 'DONE', cls: 'done', icon: '🟢' };
  if (t.locked) return { text: 'BLOCKED', cls: 'blocking', icon: '🔒' };
  if (t.status === 'In Progress')
    return { text: 'IN PROGRESS', cls: 'pending', icon: '🟡' };
  return { text: 'READY', cls: 'ready', icon: '🔵' };
};

export const DependencyInspectorModal = ({ task, allTasks, onClose }) => {
  const navigate = useNavigate();

  const taskMap = useMemo(
    () => new Map(allTasks.map((t) => [t.id, t])),
    [allTasks]
  );

  const dependents = useMemo(() => {
    if (!task) return [];
    return allTasks.filter(
      (t) => Array.isArray(t.dependsOn) && t.dependsOn.includes(task.id)
    );
  }, [task, allTasks]);

  if (!task) return null;

  const prerequisites = Array.isArray(task.dependsOn) ? task.dependsOn : [];
  const currentStat = getTaskState(task);

  const openTaskDetails = (targetId) => {
    onClose();
    navigate(`/tasks/${targetId}`);
  };

  return (
    <div
      id="inspectorModal"
      className="modal-backdrop active"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <h3 id="inspectorModalTitle" className="modal-title truncate pr-3">
            Dependency Graph: {task.title}
          </h3>
          <button
            type="button"
            className="btn-icon btn-close-modal flex items-center justify-center shrink-0"
            onClick={onClose}
            aria-label="Close inspector"
          >
            ✕
          </button>
        </div>

        <div id="inspectorModalBody" className="modal-body">
          <div className="flex flex-col gap-5">
            {/* Prerequisites */}
            <div>
              <h4 className="text-[13px] uppercase text-flow-muted mb-2.5 flex items-center gap-1.5 font-bold">
                🔗 DEPENDS ON (Prerequisites)
              </h4>
              <div className="inspector-chain">
                {prerequisites.length === 0 ? (
                  <div className="p-3 border border-dashed border-flow-border rounded-[10px] text-center text-flow-dim text-xs">
                    No prerequisites. This task can be started immediately.
                  </div>
                ) : (
                  prerequisites.map((depId, index) => {
                    const depTask = taskMap.get(depId);
                    const state = depTask ? getTaskState(depTask) : null;
                    return (
                      <div key={depId}>
                        {depTask ? (
                          <button
                            type="button"
                            onClick={() => openTaskDetails(depTask.id)}
                            className={`inspector-node ${state.cls} w-full text-left hover:border-flow-accent transition-colors`}
                          >
                            <span className="node-status-icon">{state.icon}</span>
                            <div className="node-info flex-1">
                              <span className="node-title text-[13px] font-semibold">
                                {depTask.title}
                              </span>
                              <div className="node-meta text-[11px] text-flow-muted flex flex-wrap gap-2.5 mt-0.5">
                                <span>
                                  State:{' '}
                                  <strong className={`priority-${state.cls}`}>
                                    {state.text}
                                  </strong>
                                </span>
                                <span>Assignee: {depTask.assignee}</span>
                              </div>
                            </div>
                            <span className="text-[11px] text-flow-accent font-semibold">
                              Open →
                            </span>
                          </button>
                        ) : (
                          <div className="inspector-node blocking">
                            <span className="node-status-icon">⚠️</span>
                            <div className="node-info flex-1">
                              <span className="node-title text-[13px] font-semibold">
                                Missing Task (ID: {depId})
                              </span>
                              <div className="node-meta text-[11px] text-flow-muted flex gap-2.5 mt-0.5">
                                <span>
                                  State:{' '}
                                  <strong className="priority-blocking">
                                    UNKNOWN
                                  </strong>
                                </span>
                              </div>
                            </div>
                          </div>
                        )}
                        {index < prerequisites.length - 1 && (
                          <div className="inspector-arrow text-center text-flow-dim my-0.5">
                            ↓
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Target Task */}
            <div className="my-2 text-center flex flex-col items-center">
              <div className="text-flow-dim mb-1.5">▼</div>
              <div className="inspector-node current border-2 border-flow-accent w-full">
                <span className="node-status-icon">{currentStat.icon}</span>
                <div className="node-info text-left flex-1">
                  <span className="node-title font-bold text-sm text-flow-accent">
                    {task.title} (Target)
                  </span>
                  <div className="node-meta text-[11px] text-flow-muted flex flex-wrap gap-2.5 mt-0.5">
                    <span>
                      State: <strong>{currentStat.text}</strong>
                    </span>
                    <span>Column: {task.status}</span>
                  </div>
                </div>
              </div>
              <div className="text-flow-dim mt-1.5">▼</div>
            </div>

            {/* Downstream Dependents */}
            <div>
              <h4 className="text-[13px] uppercase text-flow-muted mb-2.5 flex items-center gap-1.5 font-bold">
                🚫 BLOCKS (Downstream Dependents)
              </h4>
              <div className="inspector-chain">
                {dependents.length === 0 ? (
                  <div className="p-3 border border-dashed border-flow-border rounded-[10px] text-center text-flow-dim text-xs">
                    No downstream tasks depend on this.
                  </div>
                ) : (
                  dependents.map((depTask, index) => {
                    const state = getTaskState(depTask);
                    return (
                      <div key={depTask.id}>
                        <button
                          type="button"
                          onClick={() => openTaskDetails(depTask.id)}
                          className={`inspector-node ${state.cls} w-full text-left hover:border-flow-accent transition-colors`}
                        >
                          <span className="node-status-icon">{state.icon}</span>
                          <div className="node-info flex-1">
                            <span className="node-title font-semibold text-[13px]">
                              {depTask.title}
                            </span>
                            <div className="node-meta text-[11px] text-flow-muted flex flex-wrap gap-2.5 mt-0.5">
                              <span>
                                State:{' '}
                                <strong className={`priority-${state.cls}`}>
                                  {state.text}
                                </strong>
                              </span>
                              <span>Assignee: {depTask.assignee}</span>
                            </div>
                          </div>
                          <span className="text-[11px] text-flow-accent font-semibold">
                            Open →
                          </span>
                        </button>
                        {index < dependents.length - 1 && (
                          <div className="inspector-arrow text-center text-flow-dim my-0.5">
                            ↓
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="modal-footer justify-between">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => openTaskDetails(task.id)}
          >
            View Full Details →
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-close-modal"
            onClick={onClose}
          >
            Close Inspector
          </button>
        </div>
      </div>
    </div>
  );
};
