import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export const Sidebar = ({
  onInspectDependencies,
  mobileOpen = false,
  onCloseMobile
}) => {
  const { theme, toggleTheme } = useTheme();
  const { logout } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const handleThemeClick = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    toggleTheme();
    showToast(`Switched to ${next} mode`, 'info');
  };

  const handleInspectClick = (e) => {
    e.preventDefault();
    if (onCloseMobile) onCloseMobile();
    if (onInspectDependencies) {
      onInspectDependencies();
    } else if (location.pathname !== '/dashboard') {
      navigate('/dashboard#inspector');
    }
  };

  const handleNavClick = () => {
    if (onCloseMobile) onCloseMobile();
  };

  const navItemClass = ({ isActive }) =>
    `flex items-center gap-2.5 px-3 py-2 rounded-[10px] text-[13px] font-medium transition-all duration-200 w-full text-left no-underline ${
      isActive
        ? 'bg-flow-accent text-white font-semibold shadow-flow-glow'
        : 'text-flow-muted hover:text-flow-main hover:bg-flow-card'
    }`;

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed md:sticky top-0 left-0 z-50 md:z-30 h-screen w-[250px] shrink-0 bg-flow-secondary border-r border-flow-border flex flex-col p-5 gap-6 transition-transform duration-200 ease-out ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
        aria-label="Workspace Navigation"
      >
        <div className="flex items-center justify-between pb-3 border-b border-flow-border">
          <Link
            to="/dashboard"
            onClick={handleNavClick}
            className="flex items-center gap-2.5 text-inherit no-underline"
          >
            <span className="text-xl leading-none">🔒</span>
            <span className="text-lg font-extrabold bg-gradient-to-br from-flow-main to-flow-accent bg-clip-text text-transparent">
              FlowLock
            </span>
          </Link>

          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="md:hidden w-8 h-8 rounded-lg flex items-center justify-center text-flow-muted hover:text-flow-main hover:bg-flow-card"
            >
              ✕
            </button>
          )}
        </div>

        <nav className="flex flex-col gap-1.5 flex-1">
          <NavLink to="/dashboard" onClick={handleNavClick} className={navItemClass}>
            <span className="text-sm leading-none">📁</span>
            <span>Workspace</span>
          </NavLink>

          <NavLink to="/tasks" onClick={handleNavClick} className={navItemClass}>
            <span className="text-sm leading-none">✓</span>
            <span>Tasks</span>
          </NavLink>

          <a
            href="/dashboard#inspector"
            id="sidebarInspectBtn"
            onClick={handleInspectClick}
            className="flex items-center gap-2.5 px-3 py-2 rounded-[10px] text-[13px] font-medium text-flow-muted hover:text-flow-main hover:bg-flow-card transition-all duration-200 w-full text-left no-underline cursor-pointer"
          >
            <span className="text-sm leading-none">🔗</span>
            <span>Dependencies</span>
          </a>

          <NavLink to="/profile" onClick={handleNavClick} className={navItemClass}>
            <span className="text-sm leading-none">👤</span>
            <span>Profile</span>
          </NavLink>

          <NavLink to="/activity" onClick={handleNavClick} className={navItemClass}>
            <span className="text-sm leading-none">📜</span>
            <span>Activity</span>
          </NavLink>
        </nav>

        <div className="flex flex-col gap-2.5 border-t border-flow-border pt-4">
          <button
            id="themeToggleBtn"
            type="button"
            title="Toggle Light/Dark Theme"
            onClick={handleThemeClick}
            className="flex items-center gap-2.5 px-3 py-2 rounded-[10px] text-[13px] font-medium text-flow-muted hover:text-flow-main hover:bg-flow-card transition-all duration-200 w-full text-left"
          >
            <span className="text-sm leading-none">{theme === 'dark' ? '🌙' : '☀️'}</span>
            <span>{theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>
          </button>

          <button
            id="sidebarLogoutBtn"
            type="button"
            title="Logout"
            onClick={() => {
              if (onCloseMobile) onCloseMobile();
              logout();
            }}
            className="flex items-center gap-2.5 px-3 py-2 rounded-[10px] text-[13px] font-semibold text-flow-locked hover:bg-flow-locked/10 transition-all duration-200 w-full text-left"
          >
            <span className="text-sm leading-none">🚪</span>
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
};
