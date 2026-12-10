import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export const LoginPage = () => {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState(() => searchParams.get('email') || '');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.body.classList.add('auth-page-body');
    return () => {
      document.body.classList.remove('auth-page-body');
    };
  }, []);

  useEffect(() => {
    if (searchParams.get('registered') === '1') {
      showToast('✓ Account created successfully! Please sign in.', 'success');
    } else if (searchParams.get('expired') === '1') {
      showToast('Your session has expired. Please sign in again.', 'info');
    }
  }, [searchParams, showToast]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);

    try {
      const result = await login(email, password, rememberMe);
      if (result.success) {
        showToast(`Welcome back, ${result.user.name}!`, 'success');
        const requestedPath = location.state?.from?.pathname;
        const safeRedirect =
          requestedPath && requestedPath.startsWith('/')
            ? `${requestedPath}${location.state?.from?.search || ''}${location.state?.from?.hash || ''}`
            : '/dashboard';
        navigate(safeRedirect, { replace: true });
      } else {
        setErrorMsg(result.message || 'Unable to sign in. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-split-layout">
      <div className="auth-hero-pane">
        <div className="auth-hero-content">
          <Link to="/" className="auth-hero-logo">
            <span className="auth-hero-logo-icon">🔒</span>
            <span className="auth-hero-logo-text">FlowLock</span>
          </Link>

          <div className="auth-hero-quote">
            <h2 className="auth-hero-heading">
              Move work forward without losing sight of what blocks it.
            </h2>
            <p className="auth-hero-sub">
              The dependency-aware Kanban platform built for engineering teams
              who need complete visibility into workflow constraints.
            </p>
          </div>

          <div className="auth-visual-card">
            <div className="auth-visual-header">
              <span className="visual-dot green" />
              <span className="visual-dot yellow" />
              <span className="visual-dot red" />
              <span className="visual-title">Dependency State Engine</span>
            </div>
            <div className="auth-visual-flow">
              <div className="visual-node node-done">
                <span className="node-icon">✓</span>
                <span className="node-label">Database Schema</span>
              </div>
              <div className="visual-arrow active">➔</div>
              <div className="visual-node node-ready">
                <span className="node-icon">⚡</span>
                <span className="node-label">Authentication</span>
              </div>
              <div className="visual-arrow">➔</div>
              <div className="visual-node node-locked">
                <span className="node-icon">🔒</span>
                <span className="node-label">Dashboard UI</span>
              </div>
            </div>
          </div>

          <div className="auth-hero-footer">
            <span>
              © 2026 FlowLock SaaS. Dependency-aware task management system.
            </span>
          </div>
        </div>
      </div>

      <div className="auth-form-pane">
        <div className="auth-card-container">
          <div className="auth-form-header">
            <h1 className="auth-form-title">Welcome Back</h1>
            <p className="auth-form-subtitle">
              Sign in to access your dependency workspace
            </p>
          </div>

          <form id="loginForm" className="auth-form-main" onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="loginEmail" className="form-label">
                Email Address
              </label>
              <input
                type="email"
                id="loginEmail"
                className="form-input"
                placeholder="name@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}
              >
                <label htmlFor="loginPassword" className="form-label">
                  Password
                </label>
              </div>
              <div className="password-input-group">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="loginPassword"
                  className="form-input"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  id="toggleLoginPw"
                  className="btn-toggle-pw"
                  aria-label="Toggle password visibility"
                  title="Show/Hide Password"
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? '🙈' : '👁️'}
                </button>
              </div>
            </div>

            <div className="form-options">
              <label className="form-checkbox-label">
                <input
                  type="checkbox"
                  id="rememberMe"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>Keep me signed in on this device</span>
              </label>
            </div>

            {errorMsg && (
              <div
                id="loginError"
                className="form-error-banner active"
                aria-live="polite"
                style={{ display: 'block' }}
              >
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary auth-submit-btn"
              disabled={submitting}
            >
              {submitting ? 'Signing In...' : 'Sign In to Workspace ➔'}
            </button>
          </form>

          <div className="auth-form-footer">
            <p>
              Don&apos;t have an account?{' '}
              <Link to="/signup" className="auth-link">
                Create account
              </Link>
            </p>
            <p style={{ marginTop: '10px' }}>
              <Link
                to="/"
                style={{
                  fontWeight: 500,
                  fontSize: '12px',
                  color: 'var(--text-dim)',
                  textDecoration: 'none'
                }}
              >
                ← Back to Product Overview
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
