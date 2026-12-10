import { useState, useCallback, useMemo } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Sidebar } from './Sidebar.jsx';
import { DependencyInspectorModal } from './DependencyInspectorModal.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const ROUTE_TITLES = {
  '/dashboard': 'FlowLock Workspace',
  '/tasks': 'Task Management View',
  '/activity': 'Real-Time Workspace Audit Trail',
  '/profile': 'Account Settings & Security'
};

export const AuthenticatedLayout = () => {
  const { user } = useAuth();
  const {
    tasks,
    loading,
    lastError,
    isBackendOffline,
    loadWorkspace,
    getFirstLockedTask
  } = useWorkspace();
  const { showToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarInspectorTask, setSidebarInspectorTask] = useState(null);

  const pageTitle = useMemo(() => {
    if (location.pathname.startsWith('/tasks/')) {
      return 'Task Details & Dependencies';
    }
    return ROUTE_TITLES[location.pathname] || 'FlowLock Workspace';
  }, [location.pathname]);

  const handleInspectDependencies = useCallback(() => {
    const locked = getFirstLockedTask();
    const target = locked || tasks[0] || null;
    if (!target) {
      if (location.pathname !== '/dashboard') {
        navigate('/dashboard#inspector');
      } else {
        showToast('No tasks loaded yet to inspect dependencies.', 'info');
      }
      return;
    }
    setSidebarInspectorTask(target);
  }, [getFirstLockedTask, tasks, location.pathname, navigate, showToast]);

  const userInitial = (user?.name || 'U').charAt(0).toUpperCase();
  const showBackToWorkspace =
    location.pathname === '/profile' || location.pathname.startsWith('/tasks/');

  return (
    <div className="flex min-h-screen bg-flow-primary text-flow-main">
      <Sidebar
        onInspectDependencies={handleInspectDependencies}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-flow-secondary/95 backdrop-blur-md border-b border-flow-border px-4 sm:px-7 py-3.5 flex items-center justify-between gap-3 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden w-9 h-9 rounded-[10px] bg-flow-card border border-flow-border flex items-center justify-center text-flow-main hover:bg-flow-card-hover shrink-0"
            >
              ☰
            </button>

            {showBackToWorkspace && (
              <Link
                to={location.pathname.startsWith('/tasks/') ? '/tasks' : '/dashboard'}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-flow-card border border-flow-border text-xs font-semibold text-flow-main hover:bg-flow-card-hover hover:border-flow-border-hover no-underline transition-all shrink-0"
              >
                ← {location.pathname.startsWith('/tasks/') ? 'Tasks' : 'Workspace'}
              </Link>
            )}

            <span className="text-xs sm:text-sm font-medium text-flow-muted md:border-l md:border-flow-border md:pl-3.5 truncate">
              {pageTitle}
            </span>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
            {isBackendOffline && (
              <span
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-flow-locked/15 text-flow-locked border border-flow-locked/30"
                title={lastError || 'Backend unreachable'}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-flow-locked animate-pulse" />
                Offline Mode
              </span>
            )}

            <Link
              to="/profile"
              id="profileLink"
              className="flex items-center gap-2.5 bg-flow-card hover:bg-flow-card-hover border border-flow-border hover:border-flow-border-hover px-2.5 sm:px-3 py-1.5 rounded-[10px] transition-all no-underline"
              title="Open Profile Page"
            >
              <div
                id="headerUserAvatar"
                className="w-7 h-7 rounded-full bg-flow-accent text-white flex items-center justify-center font-bold text-xs shrink-0"
              >
                {userInitial}
              </div>
              <span
                id="userName"
                className="hidden sm:inline text-[13px] font-semibold text-flow-main max-w-[140px] truncate"
              >
                {user?.name || 'User'}
              </span>
            </Link>
          </div>
        </header>

        {(isBackendOffline || lastError) && (
          <div
            role="alert"
            className="mx-4 sm:mx-6 mt-4 p-3.5 rounded-xl bg-flow-locked/10 border border-flow-locked/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-[13px]"
          >
            <div className="flex items-start sm:items-center gap-2.5 text-flow-main">
              <span className="text-base shrink-0">⚠️</span>
              <div>
                <strong className="font-semibold text-flow-locked">
                  Backend Connection Issue:
                </strong>{' '}
                <span className="text-flow-muted">
                  {lastError || 'Unable to reach the FlowLock Express API.'}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => loadWorkspace()}
              disabled={loading}
              className="px-3 py-1.5 rounded-lg bg-flow-card hover:bg-flow-card-hover border border-flow-border text-xs font-semibold text-flow-main shrink-0 disabled:opacity-50"
            >
              {loading ? 'Retrying...' : '↻ Retry Connection'}
            </button>
          </div>
        )}

        <div className="flex-1 flex flex-col">
          <Outlet context={{ openGlobalInspector: setSidebarInspectorTask }} />
        </div>

        <footer className="text-center px-5 py-5 text-xs text-flow-dim border-t border-flow-border mt-auto">
          FlowLock — Dependencies decide what moves next. Designed for software engineering teams.
        </footer>
      </div>

      <DependencyInspectorModal
        task={sidebarInspectorTask}
        allTasks={tasks}
        onClose={() => setSidebarInspectorTask(null)}
      />
    </div>
  );
};
