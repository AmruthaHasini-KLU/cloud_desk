const { Incident, PRIORITY_WEIGHT_MAP } = require('../models/Incident');
const { User } = require('../models/User');
const Comment = require('../models/Comment');
const { AuditLog } = require('../models/AuditLog');
const ApiError = require('../utils/ApiError');
const { isValidStatusTransition, ALLOWED_TRANSITIONS } = require('../utils/statusTransitions');
const { recordAudit } = require('./auditService');

const POPULATE_INCIDENT_PATHS = [
  { path: 'reportedBy', select: 'name email role department' },
  { path: 'assignedTo', select: 'name email role department' }
];

const extractId = (ref) => {
  if (!ref) return null;
  return ref._id ? String(ref._id) : String(ref);
};

const assertCanAccessIncident = (incident, user) => {
  if (user.role === 'ADMIN') {
    return;
  }

  const userId = String(user._id);
  const isAssignee = extractId(incident.assignedTo) === userId;
  const isReporter = extractId(incident.reportedBy) === userId;

  if (!isAssignee && !isReporter) {
    throw new ApiError(403, 'You do not have permission to access this incident.');
  }
};

const buildIncidentScopeFilter = (user) => {
  if (user.role === 'ADMIN') {
    return {};
  }
  return {
    $or: [{ assignedTo: user._id }, { reportedBy: user._id }]
  };
};

const createIncident = async (payload, user) => {
  let validAssigneeId = null;

  if (payload.assignedTo) {
    if (user.role !== 'ADMIN') {
      throw new ApiError(403, 'Only administrators can assign incidents during creation.');
    }
    const assignee = await User.findById(payload.assignedTo);
    if (!assignee || !assignee.isActive) {
      throw new ApiError(400, 'Assigned developer does not exist or is inactive.');
    }
    validAssigneeId = assignee._id;
  }

  const incident = await Incident.create({
    title: payload.title,
    description: payload.description,
    category: payload.category,
    priority: payload.priority || 'Medium',
    affectedService: payload.affectedService,
    environment: payload.environment || 'Production',
    reportedBy: user._id,
    assignedTo: validAssigneeId
  });

  await recordAudit({
    action: 'INCIDENT_CREATED',
    performedBy: user._id,
    incidentId: incident._id,
    previousValue: null,
    newValue: {
      title: incident.title,
      priority: incident.priority,
      status: incident.status,
      category: incident.category
    },
    summary: `Incident ${incident.incidentCode} created by ${user.name}`
  });

  if (validAssigneeId) {
    await recordAudit({
      action: 'INCIDENT_ASSIGNED',
      performedBy: user._id,
      incidentId: incident._id,
      previousValue: null,
      newValue: String(validAssigneeId),
      summary: `Incident assigned during creation`
    });
  }

  return Incident.findById(incident._id).populate(POPULATE_INCIDENT_PATHS);
};

const listIncidents = async (queryParams, user) => {
  const page = Math.max(1, Number(queryParams.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(queryParams.limit) || 10));
  const skip = (page - 1) * limit;

  const conditions = [];
  const scopeFilter = buildIncidentScopeFilter(user);
  if (Object.keys(scopeFilter).length > 0) {
    conditions.push(scopeFilter);
  }

  if (queryParams.status) {
    conditions.push({ status: queryParams.status });
  }

  if (queryParams.priority) {
    conditions.push({ priority: queryParams.priority });
  }

  if (queryParams.category) {
    conditions.push({ category: queryParams.category });
  }

  if (queryParams.assignedTo) {
    if (queryParams.assignedTo === 'unassigned') {
      conditions.push({ assignedTo: null });
    } else {
      conditions.push({ assignedTo: queryParams.assignedTo });
    }
  }

  if (queryParams.search && queryParams.search.trim()) {
    const escaped = queryParams.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    conditions.push({
      $or: [
        { title: regex },
        { description: regex },
        { affectedService: regex },
        { incidentCode: regex }
      ]
    });
  }

  const filter = conditions.length > 0 ? { $and: conditions } : {};

  const sortOrder = queryParams.sortOrder === 'asc' ? 1 : -1;
  const sortField = queryParams.sortBy === 'priority' ? 'priorityWeight' : 'createdAt';
  const sort =
    sortField === 'priorityWeight'
      ? { priorityWeight: sortOrder, createdAt: -1 }
      : { createdAt: sortOrder };

  const [incidents, total] = await Promise.all([
    Incident.find(filter)
      .populate(POPULATE_INCIDENT_PATHS)
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Incident.countDocuments(filter)
  ]);

  return {
    incidents,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1
    }
  };
};

const getIncidentById = async (incidentId, user) => {
  const incident = await Incident.findById(incidentId).populate(POPULATE_INCIDENT_PATHS);
  if (!incident) {
    throw new ApiError(404, 'Incident not found.');
  }

  assertCanAccessIncident(incident, user);
  return incident;
};

const updateIncident = async (incidentId, updates, user) => {
  const incident = await Incident.findById(incidentId);
  if (!incident) {
    throw new ApiError(404, 'Incident not found.');
  }

  assertCanAccessIncident(incident, user);

  if (incident.status === 'Closed' && user.role !== 'ADMIN') {
    throw new ApiError(403, 'Closed incidents cannot be edited by developers.');
  }

  if (
    updates.priority !== undefined &&
    updates.priority !== incident.priority &&
    user.role !== 'ADMIN'
  ) {
    throw new ApiError(403, 'Only administrators can change incident priority.');
  }

  const previousPriority = incident.priority;
  const changedFields = [];

  const editableFields = [
    'title',
    'description',
    'category',
    'affectedService',
    'environment',
    'resolutionNotes'
  ];

  if (user.role === 'ADMIN') {
    editableFields.push('priority');
  }

  for (const field of editableFields) {
    if (updates[field] !== undefined && updates[field] !== incident[field]) {
      changedFields.push(field);
      incident[field] = updates[field];
    }
  }

  if (updates.priority && PRIORITY_WEIGHT_MAP[updates.priority]) {
    incident.priorityWeight = PRIORITY_WEIGHT_MAP[updates.priority];
  }

  await incident.save();

  if (changedFields.includes('priority')) {
    await recordAudit({
      action: 'PRIORITY_CHANGED',
      performedBy: user._id,
      incidentId: incident._id,
      previousValue: previousPriority,
      newValue: incident.priority,
      summary: `Priority changed from ${previousPriority} to ${incident.priority}`
    });
  }

  const nonPriorityChanges = changedFields.filter((f) => f !== 'priority');
  if (nonPriorityChanges.length > 0) {
    await recordAudit({
      action: 'INCIDENT_UPDATED',
      performedBy: user._id,
      incidentId: incident._id,
      previousValue: null,
      newValue: { updatedFields: nonPriorityChanges },
      summary: `Updated fields: ${nonPriorityChanges.join(', ')}`
    });
  }

  return Incident.findById(incident._id).populate(POPULATE_INCIDENT_PATHS);
};

const updateIncidentStatus = async (incidentId, { status: nextStatus, resolutionNotes }, user) => {
  const incident = await Incident.findById(incidentId);
  if (!incident) {
    throw new ApiError(404, 'Incident not found.');
  }

  assertCanAccessIncident(incident, user);

  if (!isValidStatusTransition(incident.status, nextStatus)) {
    const allowed = ALLOWED_TRANSITIONS[incident.status] || [];
    throw new ApiError(
      400,
      `Invalid status transition from '${incident.status}' to '${nextStatus}'. Allowed next statuses: ${
        allowed.length > 0 ? allowed.join(', ') : 'none'
      }.`
    );
  }

  if ((nextStatus === 'Closed' || incident.status === 'Closed') && user.role !== 'ADMIN') {
    throw new ApiError(403, 'Only administrators can close or reopen closed incidents.');
  }

  const previousStatus = incident.status;
  incident.status = nextStatus;

  if (resolutionNotes !== undefined) {
    incident.resolutionNotes = resolutionNotes;
  }

  if (nextStatus === 'Resolved') {
    incident.resolvedAt = new Date();
  } else if (nextStatus === 'Closed') {
    incident.closedAt = new Date();
    if (!incident.resolvedAt) {
      incident.resolvedAt = new Date();
    }
  } else if (nextStatus === 'In Progress' || nextStatus === 'Open') {
    incident.resolvedAt = null;
    incident.closedAt = null;
  }

  await incident.save();

  let auditAction = 'STATUS_CHANGED';
  if (nextStatus === 'Resolved') {
    auditAction = 'INCIDENT_RESOLVED';
  } else if (nextStatus === 'Closed') {
    auditAction = 'INCIDENT_CLOSED';
  }

  await recordAudit({
    action: auditAction,
    performedBy: user._id,
    incidentId: incident._id,
    previousValue: previousStatus,
    newValue: nextStatus,
    summary: `Status changed from ${previousStatus} to ${nextStatus}`
  });

  return Incident.findById(incident._id).populate(POPULATE_INCIDENT_PATHS);
};

const assignIncident = async (incidentId, assignedTo, adminUser) => {
  const incident = await Incident.findById(incidentId).populate('assignedTo', 'name email');
  if (!incident) {
    throw new ApiError(404, 'Incident not found.');
  }

  const previousAssignee = incident.assignedTo
    ? { id: String(incident.assignedTo._id), name: incident.assignedTo.name }
    : null;

  let nextAssigneeDoc = null;
  if (assignedTo) {
    nextAssigneeDoc = await User.findById(assignedTo);
    if (!nextAssigneeDoc || !nextAssigneeDoc.isActive) {
      throw new ApiError(400, 'Selected assignee does not exist or is inactive.');
    }
    incident.assignedTo = nextAssigneeDoc._id;
  } else {
    incident.assignedTo = null;
  }

  await incident.save();

  await recordAudit({
    action: 'INCIDENT_ASSIGNED',
    performedBy: adminUser._id,
    incidentId: incident._id,
    previousValue: previousAssignee ? previousAssignee.name : 'Unassigned',
    newValue: nextAssigneeDoc ? nextAssigneeDoc.name : 'Unassigned',
    summary: nextAssigneeDoc
      ? `Assigned to ${nextAssigneeDoc.name}`
      : 'Incident unassigned'
  });

  return Incident.findById(incident._id).populate(POPULATE_INCIDENT_PATHS);
};

const deleteIncident = async (incidentId) => {
  const incident = await Incident.findById(incidentId);
  if (!incident) {
    throw new ApiError(404, 'Incident not found.');
  }

  await Promise.all([
    Comment.deleteMany({ incidentId: incident._id }),
    AuditLog.deleteMany({ incidentId: incident._id }),
    Incident.deleteOne({ _id: incident._id })
  ]);

  return { id: incident._id };
};

module.exports = {
  assertCanAccessIncident,
  buildIncidentScopeFilter,
  createIncident,
  listIncidents,
  getIncidentById,
  updateIncident,
  updateIncidentStatus,
  assignIncident,
  deleteIncident
};
