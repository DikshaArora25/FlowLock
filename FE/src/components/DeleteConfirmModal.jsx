import { useMemo, useEffect } from 'react';

export const DeleteConfirmModal = ({
  task,
  allTasks,
  deleting,
  onCancel,
  onConfirm
}) => {
  const dependentTasks = useMemo(() => {
    if (!task) return [];
    return allTasks.filter(
      (t) => Array.isArray(t.dependsOn) && t.dependsOn.includes(task.id)
    );
  }, [task, allTasks]);

  useEffect(() => {
    if (!task) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !deleting) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [task, deleting, onCancel]);

  if (!task) return null;

  return (
    <div
      id="deleteModal"
      className="modal-backdrop active"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="modal-card max-w-[440px]">
        <div className="modal-header">
          <h3 className="modal-title text-flow-locked">
            Confirm Task Deletion
          </h3>
          <button
            type="button"
            className="btn-icon btn-close-modal flex items-center justify-center"
            onClick={onCancel}
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        <div className="modal-body">
          <p
            id="deleteConfirmMessage"
            className="text-[13px] text-flow-main leading-relaxed"
          >
            {dependentTasks.length > 0 ? (
              <>
                <strong className="text-flow-locked">Warning:</strong> The following
                tasks depend on this:
                <br />
                <em className="text-flow-muted">
                  {dependentTasks.map((t) => t.title).join(', ')}
                </em>
                <br />
                <br />
                Deleting it will remove the dependency reference. Continue?
              </>
            ) : (
              <>Are you sure you want to delete the task &ldquo;{task.title}&rdquo;?</>
            )}
          </p>
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="btn btn-secondary btn-close-modal"
            onClick={onCancel}
            disabled={deleting}
          >
            Cancel
          </button>
          <button
            id="confirmDeleteBtn"
            type="button"
            className="btn btn-danger"
            onClick={() => onConfirm(task.id)}
            disabled={deleting}
          >
            {deleting ? 'Deleting...' : 'Delete Task'}
          </button>
        </div>
      </div>
    </div>
  );
};
