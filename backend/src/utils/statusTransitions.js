const STATUS_VALUES = ['Open', 'In Progress', 'Resolved', 'Closed'];

const ALLOWED_TRANSITIONS = {
  Open: ['In Progress'],
  'In Progress': ['Open', 'Resolved'],
  Resolved: ['In Progress', 'Closed'],
  Closed: ['In Progress']
};

const isValidStatusTransition = (currentStatus, nextStatus) => {
  if (!currentStatus || !nextStatus) return false;
  if (currentStatus === nextStatus) return false;
  const allowed = ALLOWED_TRANSITIONS[currentStatus] || [];
  return allowed.includes(nextStatus);
};

const getAllowedNextStatuses = (currentStatus, userRole) => {
  const allowed = ALLOWED_TRANSITIONS[currentStatus] || [];
  if (userRole === 'ADMIN') {
    return allowed;
  }
  // Developers cannot close incidents or reopen closed incidents
  if (currentStatus === 'Closed') {
    return [];
  }
  return allowed.filter((status) => status !== 'Closed');
};

module.exports = {
  STATUS_VALUES,
  ALLOWED_TRANSITIONS,
  isValidStatusTransition,
  getAllowedNextStatuses
};
