import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const getActivityStyle = (type) => {
  if (type === 'move') return { icon: '➔', cls: 'act-move' };
  if (type === 'unlock') return { icon: '⚡', cls: 'act-unlock' };
  if (type === 'blocked') return { icon: '🔒', cls: 'act-blocked' };
  if (type === 'add') return { icon: '➕', cls: 'act-add' };
  if (type === 'edit') return { icon: '✏️', cls: 'act-edit' };
  if (type === 'delete') return { icon: '🗑️', cls: 'act-delete' };
  return { icon: 'ℹ️', cls: 'act-info' };
};

export const ActivityPage = () => {
  const { activities, loading, loadWorkspace, clearActivities } = useWorkspace();
  const { showToast } = useToast();
  const [clearing, setClearing] = useState(false);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const handleClear = async () => {
    if (activities.length === 0) {
      showToast('Activity log is already empty.', 'info');
      return;
    }

    const confirmed = window.confirm(
      'Are you sure you want to clear all workspace activity history? This action cannot be undone.'
    );
    if (!confirmed) return;

    setClearing(true);
    try {
      const res = await clearActivities();
      if (res.success) {
        showToast('✓ Activity log cleared.', 'success');
      } else {
        showToast(res.message || 'Failed to clear activity log.', 'error');
      }
    } finally {
      setClearing(false);
    }
  };

  const displayActivities = useMemo(() => activities.slice(0, 50), [activities]);

  return (
    <div className="flex-1 flex flex-col">
      <section className="px-4 sm:px-6 pt-6 pb-2 text-center">
        <div className="max-w-2xl mx-auto">
          <h1 className="text-2xl sm:text-4xl font-extrabold text-flow-main mb-3">
            Real-Time Activity
          </h1>
          <p className="text-sm sm:text-base text-flow-muted mb-6 leading-relaxed">
            Track task state changes, lock recalculations, and system events
            instantly.
          </p>
          <Link to="/dashboard" className="btn btn-primary no-underline">
            Back to Dashboard →
          </Link>
        </div>
      </section>

      <main className="p-4 sm:p-6 max-w-[900px] mx-auto w-full pb-10">
        <div className="glass-card p-5 sm:p-8 rounded-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-flow-border pb-5 mb-6">
            <div>
              <h2 className="text-xl font-extrabold text-flow-main">
                Workspace Activity Timeline
              </h2>
              <p className="text-[13px] text-flow-muted mt-1">
                Audit trail tracking task state changes, lock recalculations, and
                system events.
              </p>
            </div>
            <button
              type="button"
              id="clearActivityBtn"
              className="btn btn-secondary text-[11px] py-1.5 px-3 self-start sm:self-auto"
              onClick={handleClear}
              disabled={clearing}
            >
              {clearing ? 'Clearing...' : 'Clear History'}
            </button>
          </div>

          <div
            id="fullActivityList"
            className="relative pl-5 border-l-2 border-flow-border ml-3 sm:ml-4"
          >
            {loading && displayActivities.length === 0 ? (
              <div className="p-8 flex flex-col items-center justify-center gap-3 text-flow-muted">
                <div className="w-7 h-7 border-2 border-flow-accent border-t-transparent rounded-full animate-spin" />
                <span className="text-xs">Loading activity timeline...</span>
              </div>
            ) : displayActivities.length === 0 ? (
              <div className="p-8 text-center text-flow-muted text-[13px]">
                📜 No activity logged yet. Move or edit tasks on the Kanban board to
                trigger event logs.
              </div>
            ) : (
              displayActivities.map((act) => {
                const { icon, cls } = getActivityStyle(act.type);
                return (
                  <div
                    key={act.id || act._id}
                    className={`activity-timeline-item ${cls} gap-3 flex-wrap`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="text-base shrink-0">{icon}</div>
                      <span className="text-xs sm:text-[13px] text-flow-main break-words">
                        {act.text}
                      </span>
                    </div>
                    <span className="activity-time shrink-0">
                      {act.timestamp || 'Just now'}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
