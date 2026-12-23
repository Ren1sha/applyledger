export const APPLICATION_STATUSES = [
  'Wishlist',
  'Applied',
  'Interviewing',
  'Offer',
  'Rejected',
  'Withdrawn',
];

export const ACTIVE_BOARD_STATUSES = ['Wishlist', 'Applied', 'Interviewing', 'Offer', 'Rejected'];
export const WORK_MODES = ['Remote', 'Hybrid', 'Onsite'];
export const PRIORITIES = ['Low', 'Medium', 'High'];
export const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD'];
export const INTERVIEW_FORMATS = ['Phone', 'Video', 'Onsite', 'Take-Home', 'Panel'];
export const INTERVIEW_OUTCOMES = ['Pending', 'Passed', 'Failed', 'Rescheduled', 'Cancelled'];

export const STATUS_COLORS = {
  Wishlist: '#64748B',
  Applied: '#0284C7',
  Interviewing: '#D97706',
  Offer: '#059669',
  Rejected: '#E11D48',
  Withdrawn: '#71717A',
};

export function formatSalaryRange(min, max, currency = 'USD') {
  if (min == null && max == null) return '—';
  const isInr = currency === 'INR';
  const fmt = new Intl.NumberFormat(isInr ? 'en-IN' : 'en-US', {
    style: 'currency',
    currency,
    notation: 'compact',
    minimumFractionDigits: 0,
    maximumFractionDigits: isInr ? 1 : 1,
  });
  if (min != null && max != null) return `${fmt.format(min)} – ${fmt.format(max)}`;
  if (min != null) return `${fmt.format(min)}+`;
  return `Up to ${fmt.format(max)}`;
}

export function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function toInputDate(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

export function toInputDateTime(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatRelativeTime(value) {
  if (!value) return '';
  const date = new Date(value);
  const diffMs = Date.now() - date.getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(value);
}

export function isFollowUpOverdue(followUpDate, status) {
  if (!followUpDate) return false;
  if (!['Wishlist', 'Applied', 'Interviewing'].includes(status)) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(followUpDate) < today;
}

export function getInitials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('') || 'AL';
}
