export const INCIDENT_CATEGORIES = [
  'Infrastructure',
  'Application',
  'Database',
  'Network',
  'Security',
  'Deployment',
  'Other'
];

export const INCIDENT_PRIORITIES = ['Critical', 'High', 'Medium', 'Low'];

export const INCIDENT_STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed'];

export const INCIDENT_ENVIRONMENTS = ['Production', 'Staging', 'Development', 'QA'];

export const USER_ROLES = ['ADMIN', 'DEVELOPER'];

export const ALLOWED_TRANSITIONS = {
  Open: ['In Progress'],
  'In Progress': ['Open', 'Resolved'],
  Resolved: ['In Progress', 'Closed'],
  Closed: ['In Progress']
};

export const getNextStatusesForRole = (currentStatus, role) => {
  const next = ALLOWED_TRANSITIONS[currentStatus] || [];
  if (role === 'ADMIN') return next;
  if (currentStatus === 'Closed') return [];
  return next.filter((status) => status !== 'Closed');
};

export const PRIORITY_STYLES = {
  Critical: 'bg-red-50 text-red-700 border-red-200 ring-red-600/20',
  High: 'bg-orange-50 text-orange-700 border-orange-200 ring-orange-600/20',
  Medium: 'bg-amber-50 text-amber-700 border-amber-200 ring-amber-600/20',
  Low: 'bg-sky-50 text-sky-700 border-sky-200 ring-sky-600/20'
};

export const STATUS_STYLES = {
  Open: 'bg-blue-50 text-blue-700 border-blue-200',
  'In Progress': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Closed: 'bg-slate-100 text-slate-700 border-slate-200'
};

export const ROLE_STYLES = {
  ADMIN: 'bg-purple-50 text-purple-700 border-purple-200',
  DEVELOPER: 'bg-slate-100 text-slate-700 border-slate-200'
};

export const formatDateTime = (value) => {
  if (!value) return '—';
  return new Date(value).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

export const formatRelativeTime = (value) => {
  if (!value) return '';
  const diffMs = Date.now() - new Date(value).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};
