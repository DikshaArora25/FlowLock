import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo
} from 'react';
import { useNavigate } from 'react-router-dom';
import {
  getSessionUser,
  saveSessionUser,
  clearSessionUser
} from '../services/storage.js';
import {
  signupAPI,
  loginAPI,
  getMeAPI,
  updateProfileAPI,
  changePasswordAPI,
  setUnauthorizedHandler
} from '../services/api.js';
import {
  isValidEmail,
  isValidPassword,
  getTokenExpiry
} from '../utils/passwordUtils.js';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const navigate = useNavigate();
  const [user, setUser] = useState(() => getSessionUser());
  const [isVerifying, setIsVerifying] = useState(Boolean(getSessionUser()?.token));

  const handleUnauthorized = useCallback(() => {
    clearSessionUser();
    setUser(null);
    navigate('/login?expired=1', { replace: true });
  }, [navigate]);

  useEffect(() => {
    setUnauthorizedHandler(handleUnauthorized);
    return () => setUnauthorizedHandler(null);
  }, [handleUnauthorized]);

  useEffect(() => {
    let active = true;
    const session = getSessionUser();
    if (!session?.token) {
      setIsVerifying(false);
      return;
    }

    getMeAPI(session.token)
      .then((res) => {
        if (!active) return;
        if (res?.user) {
          const synced = {
            ...session,
            ...res.user,
            id: res.user.id || res.user._id || session.id
          };
          saveSessionUser(synced, session.rememberMe);
          setUser(synced);
        }
      })
      .catch((err) => {
        if (!active) return;
        if (err.status === 401) {
          clearSessionUser();
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setIsVerifying(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const signup = useCallback(
    async ({ name, email, password, confirmPassword, role = 'Software Engineer' }) => {
      const cleanName = name ? name.trim() : '';
      const cleanEmail = email ? email.trim().toLowerCase() : '';
      const cleanRole = role ? role.trim() : 'Software Engineer';

      if (!cleanName || cleanName.length < 2) {
        return {
          success: false,
          message: 'Please enter your full name (at least 2 characters).'
        };
      }

      if (!isValidEmail(cleanEmail)) {
        return { success: false, message: 'Please enter a valid email address.' };
      }

      if (!isValidPassword(password)) {
        return {
          success: false,
          message:
            'Password must be at least 8 characters and include uppercase, lowercase, a number, and a special character.'
        };
      }

      if (password !== confirmPassword) {
        return { success: false, message: 'Passwords do not match.' };
      }

      try {
        const res = await signupAPI({
          name: cleanName,
          email: cleanEmail,
          password,
          role: cleanRole
        });

        const expiresAt =
          getTokenExpiry(res.token) ||
          new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

        const userSession = {
          id: res.user.id || res.user._id,
          email: res.user.email,
          name: res.user.name,
          role: res.user.role || cleanRole,
          sessionToken: res.token,
          token: res.token,
          rememberMe: true,
          createdAt: res.user.createdAt,
          loggedInAt: new Date().toISOString(),
          expiresAt
        };

        saveSessionUser(userSession, true);
        setUser(userSession);
        return { success: true, user: userSession, token: res.token };
      } catch (error) {
        return {
          success: false,
          message: error.message || 'Registration failed. Please try again.'
        };
      }
    },
    []
  );

  const login = useCallback(async (email, password, rememberMe = false) => {
    const cleanEmail = email ? email.trim().toLowerCase() : '';
    const cleanPassword = typeof password === 'string' ? password : '';

    if (!isValidEmail(cleanEmail)) {
      return { success: false, message: 'Please enter a valid email address.' };
    }

    if (!cleanPassword) {
      return { success: false, message: 'Please enter your password.' };
    }

    try {
      const res = await loginAPI({
        email: cleanEmail,
        password: cleanPassword
      });

      const expiresAt =
        getTokenExpiry(res.token) ||
        new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

      const userSession = {
        id: res.user.id || res.user._id,
        email: res.user.email,
        name: res.user.name,
        role: res.user.role || 'Software Engineer',
        sessionToken: res.token,
        token: res.token,
        rememberMe: Boolean(rememberMe),
        createdAt: res.user.createdAt,
        loggedInAt: new Date().toISOString(),
        expiresAt
      };

      saveSessionUser(userSession, rememberMe);
      setUser(userSession);
      return { success: true, user: userSession };
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Invalid email or password.'
      };
    }
  }, []);

  const updateProfile = useCallback(async ({ name, role }) => {
    const current = getSessionUser();
    if (!current?.token) {
      return { success: false, message: 'No active session.' };
    }

    if (
      (name !== undefined && typeof name !== 'string') ||
      (role !== undefined && typeof role !== 'string')
    ) {
      return { success: false, message: 'Name and role must be text values.' };
    }

    const cleanName = typeof name === 'string' ? name.trim() : current.name;
    const cleanRole =
      typeof role === 'string' && role.trim()
        ? role.trim()
        : current.role || 'Software Engineer';

    if (cleanName.length < 2 || cleanName.length > 80) {
      return {
        success: false,
        message: 'Full name must be between 2 and 80 characters.'
      };
    }

    if (cleanRole.length > 60) {
      return { success: false, message: 'Role cannot exceed 60 characters.' };
    }

    try {
      const response = await updateProfileAPI(current.token, {
        name: cleanName,
        role: cleanRole
      });
      const updatedSession = { ...current, ...response.user };
      saveSessionUser(updatedSession, current.rememberMe);
      setUser(updatedSession);
      return { success: true, user: updatedSession };
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Unable to update your profile. Please try again.'
      };
    }
  }, []);

  const changePassword = useCallback(
    async ({ currentPassword, newPassword, confirmNewPassword }) => {
      const current = getSessionUser();
      if (!current?.token) {
        return { success: false, message: 'No active session.' };
      }

      if (newPassword !== confirmNewPassword) {
        return { success: false, message: 'New passwords do not match.' };
      }

      if (!isValidPassword(newPassword)) {
        return {
          success: false,
          message:
            'New password must be at least 8 characters and include uppercase, lowercase, a number, and a special character.'
        };
      }

      try {
        const response = await changePasswordAPI(current.token, {
          currentPassword,
          newPassword
        });
        return {
          success: true,
          message: response.message || 'Password updated successfully!'
        };
      } catch (error) {
        return {
          success: false,
          message: error.message || 'Failed to update password.'
        };
      }
    },
    []
  );

  const logout = useCallback(() => {
    clearSessionUser();
    setUser(null);
    navigate('/login', { replace: true });
  }, [navigate]);

  const isAuthenticated = Boolean(user?.token);

  const authValue = useMemo(
    () => ({
      user,
      isAuthenticated,
      isVerifying,
      signup,
      login,
      logout,
      updateProfile,
      changePassword
    }),
    [user, isAuthenticated, isVerifying, signup, login, logout, updateProfile, changePassword]
  );

  return (
    <AuthContext.Provider value={authValue}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
