import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { isValidEmail, getPasswordByteLength, PASSWORD_MAX_BYTES } from '../utils/passwordUtils.js';
import { PasswordStrengthMeter } from '../components/PasswordStrengthMeter.jsx';

export const SignupPage = () => {
  const { signup } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [role, setRole] = useState('Senior Developer');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.body.classList.add('auth-page-body');
    return () => {
      document.body.classList.remove('auth-page-body');
    };
  }, []);

  const emailInvalid = email.trim() !== '' && !isValidEmail(email.trim());
  const confirmMismatch =
    confirmPassword !== '' && confirmPassword !== password;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanEmail = email.trim();
    if (!isValidEmail(cleanEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    if (getPasswordByteLength(password) > PASSWORD_MAX_BYTES) {
      setErrorMsg('Password cannot exceed 72 UTF-8 bytes.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await signup({
        name: name.trim(),
        role,
        email: cleanEmail,
        password,
        confirmPassword
      });

      if (result.success) {
        navigate('/dashboard', { replace: true });
      } else {
        setErrorMsg(result.message || 'Registration failed.');
      }
    } catch (err) {
      setErrorMsg(
        err.message || 'An unexpected error occurred. Please try again.'
      );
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
              Join thousands of engineers building constraint-safe projects.
            </h2>
            <p className="auth-hero-sub">
              Set up your workspace in seconds. Connect task dependencies,
              prevent circular bottlenecks, and automate lock propagation.
            </p>
          </div>

          <div className="auth-visual-card">
            <div className="auth-visual-header">
              <span className="visual-dot green" />
              <span className="visual-dot yellow" />
              <span className="visual-dot red" />
              <span className="visual-title">Workspace Setup</span>
            </div>
            <div className="auth-feature-list">
              <div className="auth-feature-item">
                ✓ Real-time DAG Dependency Engine
              </div>
              <div className="auth-feature-item">
                ✓ Depth-First Search Cycle Protection
              </div>
              <div className="auth-feature-item">
                ✓ Anti-Cheat Drag &amp; Drop Kanban
              </div>
              <div className="auth-feature-item">
                ✓ Full JSON Workspace Import &amp; Export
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
            <h1 className="auth-form-title">Create Your Account</h1>
            <p className="auth-form-subtitle">
              Get started with dependency-aware project management
            </p>
          </div>

          <form
            id="signupForm"
            className="auth-form-main"
            onSubmit={handleSubmit}
            noValidate
          >
            <div className="form-group">
              <label htmlFor="signupName" className="form-label">
                Full Name *
              </label>
              <input
                type="text"
                id="signupName"
                className="form-input"
                placeholder="e.g., Diksha Arora"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="signupRole" className="form-label">
                Engineering Role
              </label>
              <select
                id="signupRole"
                className="form-input"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                <option value="Software Engineer">Software Engineer</option>
                <option value="Lead Engineer">Lead Engineer</option>
                <option value="Senior Developer">Senior Developer</option>
                <option value="Frontend Engineer">Frontend Engineer</option>
                <option value="Backend Engineer">Backend Engineer</option>
                <option value="QA Engineer">QA Engineer</option>
                <option value="Product Manager">Product Manager</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="signupEmail" className="form-label">
                Email Address *
              </label>
              <input
                type="email"
                id="signupEmail"
                name="email"
                className={`form-input${emailInvalid ? ' input-error' : ''}`}
                autoComplete="username"
                inputMode="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              {emailInvalid && (
                <div id="emailError" className="field-error active" aria-live="polite">
                  Please enter a valid email address.
                </div>
              )}
            </div>

            <div className="form-group">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}
              >
                <label htmlFor="signupPassword" className="form-label">
                  Password *
                </label>
              </div>
              <div className="password-input-group">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="signupPassword"
                  className="form-input"
                  placeholder="Create secure password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  id="toggleSignupPw"
                  className="btn-toggle-pw"
                  aria-label="Toggle password visibility"
                  title="Show/Hide Password"
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? '🙈' : '👁️'}
                </button>
              </div>

              <PasswordStrengthMeter password={password} />
            </div>

            <div className="form-group">
              <label htmlFor="signupConfirmPassword" className="form-label">
                Confirm Password *
              </label>
              <div className="password-input-group">
                <input
                  type={showConfirm ? 'text' : 'password'}
                  id="signupConfirmPassword"
                  className="form-input"
                  placeholder="Re-enter password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  id="toggleConfirmPw"
                  className="btn-toggle-pw"
                  aria-label="Toggle password visibility"
                  title="Show/Hide Password"
                  onClick={() => setShowConfirm((prev) => !prev)}
                >
                  {showConfirm ? '🙈' : '👁️'}
                </button>
              </div>
              {confirmMismatch && (
                <div
                  id="confirmPwError"
                  className="field-error active"
                  aria-live="polite"
                >
                  Passwords do not match.
                </div>
              )}
            </div>

            {errorMsg && (
              <div
                id="signupError"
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
              {submitting
                ? 'Creating Account & Launching...'
                : 'Create Account & Launch Workspace ➔'}
            </button>
          </form>

          <div className="auth-form-footer">
            <p>
              Already have an account?{' '}
              <Link to="/login" className="auth-link">
                Sign In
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
