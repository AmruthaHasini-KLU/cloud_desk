const { AuditLog } = require('../models/AuditLog');
const { Incident } = require('../models/Incident');
const ApiError = require('../utils/ApiError');

const recordAudit = async ({
  action,
  performedBy,
  incidentId,
  previousValue = null,
  newValue = null,
  summary = ''
}) => {
  return AuditLog.create({
    action,
    performedBy,
    incidentId,
    previousValue,
    newValue,
    summary
  });
};

const getIncidentAuditLogs = async (incidentId) => {
  const incidentExists = await Incident.exists({ _id: incidentId });
  if (!incidentExists) {
    throw new ApiError(404, 'Incident not found');
  }

  return AuditLog.find({ incidentId })
    .populate('performedBy', 'name email role')
    .sort({ timestamp: -1 });
};

module.exports = {
  recordAudit,
  getIncidentAuditLogs
};
