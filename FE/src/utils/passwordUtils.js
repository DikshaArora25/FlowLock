export const PASSWORD_MAX_BYTES = 72;

export const getPasswordByteLength = (password) => {
  if (typeof password !== 'string') return 0;
  return new TextEncoder().encode(password).length;
};

export const isValidEmail = (email) => {
  if (!email || typeof email !== 'string') return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
};

export const isValidPassword = (password) => {
  if (!password || typeof password !== 'string') return false;
  if (getPasswordByteLength(password) > PASSWORD_MAX_BYTES) return false;
  return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/.test(password);
};

export const calculatePasswordStrength = (password) => {
  if (!password) {
    return {
      score: 0,
      label: 'None',
      percent: 0,
      color: '#6b7280',
      byteLength: 0,
      withinByteLimit: true,
      criteria: {
        length: false,
        upper: false,
        lower: false,
        number: false,
        special: false,
        maxBytes: true
      }
    };
  }

  const byteLength = getPasswordByteLength(password);
  const withinByteLimit = byteLength <= PASSWORD_MAX_BYTES;

  const criteria = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /\d/.test(password),
    special: /[^A-Za-z\d]/.test(password),
    maxBytes: withinByteLimit
  };

  const complexityKeys = ['length', 'upper', 'lower', 'number', 'special'];
  const metCount = complexityKeys.filter((k) => criteria[k]).length;
  const percent = (metCount / 5) * 100;

  let label = 'Weak';
  let color = '#ef4444';

  if (!withinByteLimit) {
    label = 'Too long';
    color = '#ef4444';
  } else if (metCount <= 2) {
    label = 'Weak';
    color = '#ef4444';
  } else if (metCount === 3) {
    label = 'Fair';
    color = '#f59e0b';
  } else if (metCount === 4) {
    label = 'Good';
    color = '#3b82f6';
  } else if (metCount === 5) {
    label = 'Strong';
    color = '#10b981';
  }

  return { score: metCount, label, percent, color, byteLength, withinByteLimit, criteria };
};

export const getTokenExpiry = (token) => {
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const decoded = JSON.parse(
      atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='))
    );
    return Number.isFinite(decoded.exp)
      ? new Date(decoded.exp * 1000).toISOString()
      : null;
  } catch {
    return null;
  }
};
