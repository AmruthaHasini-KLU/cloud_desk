const mongoose = require('mongoose');
const crypto = require('crypto');

const INCIDENT_CATEGORIES = [
  'Infrastructure',
  'Application',
  'Database',
  'Network',
  'Security',
  'Deployment',
  'Other'
];

const INCIDENT_PRIORITIES = ['Critical', 'High', 'Medium', 'Low'];
const INCIDENT_STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed'];
const INCIDENT_ENVIRONMENTS = ['Production', 'Staging', 'Development', 'QA'];

const PRIORITY_WEIGHT_MAP = {
  Critical: 4,
  High: 3,
  Medium: 2,
  Low: 1
};

const generateIncidentCode = () => {
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `INC-${randomPart}`;
};

const incidentSchema = new mongoose.Schema(
  {
    incidentCode: {
      type: String,
      unique: true,
      default: generateIncidentCode
    },
    title: {
      type: String,
      required: [true, 'Incident title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [160, 'Title cannot exceed 160 characters']
    },
    description: {
      type: String,
      required: [true, 'Incident description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [5000, 'Description cannot exceed 5000 characters']
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: INCIDENT_CATEGORIES,
        message: 'Invalid incident category'
      }
    },
    priority: {
      type: String,
      required: [true, 'Priority is required'],
      enum: {
        values: INCIDENT_PRIORITIES,
        message: 'Priority must be Critical, High, Medium, or Low'
      },
      default: 'Medium'
    },
    priorityWeight: {
      type: Number,
      default: 2
    },
    status: {
      type: String,
      enum: {
        values: INCIDENT_STATUSES,
        message: 'Status must be Open, In Progress, Resolved, or Closed'
      },
      default: 'Open'
    },
    affectedService: {
      type: String,
      required: [true, 'Affected service is required'],
      trim: true,
      maxlength: [120, 'Affected service cannot exceed 120 characters']
    },
    environment: {
      type: String,
      required: [true, 'Environment is required'],
      enum: {
        values: INCIDENT_ENVIRONMENTS,
        message: 'Environment must be Production, Staging, Development, or QA'
      },
      default: 'Production'
    },
    resolutionNotes: {
      type: String,
      trim: true,
      maxlength: [2000, 'Resolution notes cannot exceed 2000 characters'],
      default: ''
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Reporter is required']
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    resolvedAt: {
      type: Date,
      default: null
    },
    closedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      }
    }
  }
);

incidentSchema.index({ status: 1, priorityWeight: -1, createdAt: -1 });
incidentSchema.index({ assignedTo: 1, status: 1 });
incidentSchema.index({ reportedBy: 1 });
incidentSchema.index({ category: 1 });
incidentSchema.index({ createdAt: -1 });
incidentSchema.index({ title: 'text', description: 'text', affectedService: 'text', incidentCode: 'text' });

incidentSchema.pre('save', function syncPriorityWeight(next) {
  if (this.isModified('priority') || this.isNew) {
    this.priorityWeight = PRIORITY_WEIGHT_MAP[this.priority] || 2;
  }
  next();
});

const Incident = mongoose.model('Incident', incidentSchema);

module.exports = {
  Incident,
  INCIDENT_CATEGORIES,
  INCIDENT_PRIORITIES,
  INCIDENT_STATUSES,
  INCIDENT_ENVIRONMENTS,
  PRIORITY_WEIGHT_MAP
};
