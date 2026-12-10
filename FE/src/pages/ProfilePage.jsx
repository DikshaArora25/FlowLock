import { useState, useEffect } from 'react';
import { PasswordStrengthMeter } from '../components/PasswordStrengthMeter.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export const ProfilePage = () => {
  const { user, logout, updateProfile, changePassword } = useAuth();
  const { showToast } = useToast();

  const [editName, setEditName] = useState(user?.name || '');
  const [editRole, setEditRole] = useState(user?.role || 'Software Engineer');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmNewPw, setShowConfirmNewPw] = useState(false);
  const [pwError, setPwError] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (user) {
      setEditName(user.name || '');
      setEditRole(user.role || 'Software Engineer');
    }
  }, [user]);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const result = await updateProfile({
        name: editName.trim(),
        role: editRole
      });
      if (result.success) {
        showToast('✓ Profile information updated successfully!', 'success');
      } else {
        showToast(`Error: ${result.message}`, 'error');
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPwError('');
    setSavingPassword(true);
    try {
      const result = await changePassword({
        currentPassword,
        newPassword,
        confirmNewPassword
      });
      if (result.success) {
        showToast('✓ Password updated successfully!', 'success');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmNewPassword('');
      } else {
        setPwError(result.message);
        showToast(`Password update failed: ${result.message}`, 'error');
      }
    } finally {
      setSavingPassword(false);
    }
  };

  const initial = (user?.name || 'U').charAt(0).toUpperCase();

  return (
    <main className="p-4 sm:p-6 max-w-[820px] mx-auto w-full mt-2 sm:mt-4 flex flex-col gap-6">
      <div className="profile-section-card">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-5">
            <div
              id="profileAvatarBig"
              className="w-[68px] h-[68px] rounded-full bg-flow-accent text-white flex items-center justify-center font-bold text-[28px] border-2 border-white/20 shrink-0"
            >
              {initial}
            </div>
            <div>
              <h2
                id="profileNameDisplay"
                className="text-xl sm:text-[22px] font-extrabold text-flow-main tracking-tight"
              >
                {(user?.name || 'USER').toUpperCase()}
              </h2>
              <div className="flex items-center gap-2.5 mt-1 flex-wrap">
                <span
                  id="profileRoleBadge"
                  className="card-priority priority-high text-[11px] px-2 py-0.5 rounded"
                >
                  {user?.role || 'Software Engineer'}
                </span>
                <span className="text-[13px] text-flow-done font-semibold flex items-center gap-1.5">
                  <span className="inline-block w-2 h-2 rounded-full bg-flow-done" />
                  Active Session
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            id="logoutBtn"
            className="btn btn-danger text-[13px]"
            onClick={logout}
          >
            🚪 Sign Out
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        <div className="profile-section-card">
          <div className="profile-section-header">
            <h3 className="profile-section-title">Personal Information</h3>
            <p className="profile-section-subtitle">
              Update your profile display name and engineering role
            </p>
          </div>

          <form
            id="profileInfoForm"
            className="flex flex-col gap-4"
            onSubmit={handleProfileSubmit}
          >
            <div className="form-group">
              <label htmlFor="editFullName" className="form-label">
                Full Name *
              </label>
              <input
                type="text"
                id="editFullName"
                className="form-input"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="editRole" className="form-label">
                Engineering Role
              </label>
              <select
                id="editRole"
                className="form-input"
                value={editRole}
                onChange={(e) => setEditRole(e.target.value)}
              >
                <option value="Software Engineer">Software Engineer</option>
                <option value="Lead Engineer">Lead Engineer</option>
                <option value="Senior Developer">Senior Developer</option>
                <option value="Frontend Engineer">Frontend Engineer</option>
                <option value="Backend Engineer">Backend Engineer</option>
                <option value="QA Engineer">QA Engineer</option>
                <option value="Product Manager">Product Manager</option>
                <option value="Project Member">Project Member</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="displayEmail" className="form-label">
                Account Email (Primary ID)
              </label>
              <input
                type="email"
                id="displayEmail"
                className="form-input opacity-70 cursor-not-allowed"
                value={user?.email || ''}
                disabled
              />
            </div>

            <div className="flex justify-end mt-2">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={savingProfile}
              >
                {savingProfile ? 'Saving...' : 'Save Profile Changes'}
              </button>
            </div>
          </form>
        </div>

        <div className="profile-section-card">
          <div className="profile-section-header">
            <h3 className="profile-section-title">Security &amp; Password</h3>
            <p className="profile-section-subtitle">
              Update your account password (server-side bcrypt encryption)
            </p>
          </div>

          <form
            id="changePasswordForm"
            className="flex flex-col gap-4"
            onSubmit={handlePasswordSubmit}
          >
            <div className="form-group">
              <label htmlFor="currentPassword" className="form-label">
                Current Password *
              </label>
              <div className="password-input-group">
                <input
                  type={showCurrentPw ? 'text' : 'password'}
                  id="currentPassword"
                  className="form-input"
                  placeholder="Enter current password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  id="toggleCurrentPw"
                  className="btn-toggle-pw"
                  aria-label="Toggle password visibility"
                  onClick={() => setShowCurrentPw((p) => !p)}
                >
                  {showCurrentPw ? '🙈' : '👁️'}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="newPassword" className="form-label">
                New Password *
              </label>
              <div className="password-input-group">
                <input
                  type={showNewPw ? 'text' : 'password'}
                  id="newPassword"
                  className="form-input"
                  placeholder="Create new strong password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  id="toggleNewPw"
                  className="btn-toggle-pw"
                  aria-label="Toggle password visibility"
                  onClick={() => setShowNewPw((p) => !p)}
                >
                  {showNewPw ? '🙈' : '👁️'}
                </button>
              </div>

              <PasswordStrengthMeter password={newPassword} />
            </div>

            <div className="form-group">
              <label htmlFor="confirmNewPassword" className="form-label">
                Confirm New Password *
              </label>
              <div className="password-input-group">
                <input
                  type={showConfirmNewPw ? 'text' : 'password'}
                  id="confirmNewPassword"
                  className="form-input"
                  placeholder="Re-enter new password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  id="toggleConfirmNewPw"
                  className="btn-toggle-pw"
                  aria-label="Toggle password visibility"
                  onClick={() => setShowConfirmNewPw((p) => !p)}
                >
                  {showConfirmNewPw ? '🙈' : '👁️'}
                </button>
              </div>
              {pwError && (
                <div id="newPwError" className="field-error active">
                  {pwError}
                </div>
              )}
            </div>

            <div className="flex justify-end mt-2">
              <button
                type="submit"
                className="btn btn-secondary"
                disabled={savingPassword}
              >
                {savingPassword ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        </div>

        <div className="profile-section-card">
          <div className="profile-section-header">
            <h3 className="profile-section-title">Active Session</h3>
            <p className="profile-section-subtitle">
              Current sign-in status and session expiry
            </p>
          </div>

          <div className="flex flex-col gap-3.5 text-[13px]">
            <div className="flex justify-between items-center border-b border-flow-border pb-2.5">
              <span className="text-flow-dim">Session Status</span>
              <span id="sessionTokenDisplay" className="session-info-badge">
                Active
              </span>
            </div>

            <div className="flex justify-between items-center border-b border-flow-border pb-2.5">
              <span className="text-flow-dim">Authentication Engine</span>
              <span
                id="authEngineDisplay"
                className="font-semibold text-flow-done"
              >
                bcrypt (server-side)
              </span>
            </div>

            <div className="flex justify-between items-center border-b border-flow-border pb-2.5">
              <span className="text-flow-dim">Authenticated At</span>
              <span
                id="sessionLoggedInDisplay"
                className="text-flow-main font-medium"
              >
                {user?.loggedInAt
                  ? new Date(user.loggedInAt).toLocaleString()
                  : 'Active Session'}
              </span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-flow-dim">Session Expires</span>
              <span
                id="sessionExpiresDisplay"
                className="text-flow-main font-medium"
              >
                {user?.expiresAt
                  ? new Date(user.expiresAt).toLocaleString()
                  : '24 Hours'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};
