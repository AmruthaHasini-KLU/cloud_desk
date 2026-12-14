const mongoose = require('mongoose');

const AUDIT_ACTIONS = [
  'INCIDENT_CREATED',
  'INCIDENT_UPDATED',
  'INCIDENT_ASSIGNED',
  'PRIORITY_CHANGED',
  'STATUS_CHANGED',
  'INCIDENT_RESOLVED',
  'INCIDENT_CLOSED'
];

const auditLogSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: true,
      enum: AUDIT_ACTIONS
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    incidentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Incident',
      required: true,
      index: true
    },
    previousValue: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    },
    newValue: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    },
    summary: {
      type: String,
      trim: true,
      default: ''
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true
    }
  },
  {
    versionKey: false
  }
);

auditLogSchema.index({ incidentId: 1, timestamp: -1 });
auditLogSchema.index({ performedBy: 1, timestamp: -1 });

const AuditLog = mongoose.model('AuditLog', auditLogSchema);

module.exports = { AuditLog, AUDIT_ACTIONS };
