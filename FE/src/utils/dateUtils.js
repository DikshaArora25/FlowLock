export const parseLocalDate = (dateString) => {
  if (!dateString) return null;
  if (typeof dateString === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateString.trim())) {
    const [year, month, day] = dateString.trim().split('-').map(Number);
    return new Date(year, month - 1, day);
  }
  const d = new Date(dateString);
  return Number.isNaN(d.getTime()) ? null : d;
};

export const formatDate = (dateString) => {
  if (!dateString) return 'No due date';
  const d = parseLocalDate(dateString);
  if (!d) return 'Invalid date';
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
};
