const { body, param, query } = require('express-validator');
const {
  INCIDENT_CATEGORIES,
  INCIDENT_PRIORITIES,
  INCIDENT_STATUSES,
  INCIDENT_ENVIRONMENTS
} = require('../models/Incident');

const incidentIdParamValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid incident ID format')
];

const createIncidentValidator = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ min: 3, max: 160 })
    .withMessage('Title must be between 3 and 160 characters'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Description is required')
    .isLength({ min: 10, max: 5000 })
    .withMessage('Description must be between 10 and 5000 characters'),
  body('category')
    .notEmpty()
    .withMessage('Category is required')
    .isIn(INCIDENT_CATEGORIES)
    .withMessage(`Category must be one of: ${INCIDENT_CATEGORIES.join(', ')}`),
  body('priority')
    .optional()
    .isIn(INCIDENT_PRIORITIES)
    .withMessage(`Priority must be one of: ${INCIDENT_PRIORITIES.join(', ')}`),
  body('affectedService')
    .trim()
    .notEmpty()
    .withMessage('Affected service is required')
    .isLength({ max: 120 })
    .withMessage('Affected service cannot exceed 120 characters'),
  body('environment')
    .optional()
    .isIn(INCIDENT_ENVIRONMENTS)
    .withMessage(`Environment must be one of: ${INCIDENT_ENVIRONMENTS.join(', ')}`),
  body('assignedTo')
    .optional({ nullable: true, values: 'falsy' })
    .isMongoId()
    .withMessage('assignedTo must be a valid user ID')
];

const updateIncidentValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid incident ID format'),
  body('title')
    .optional()
    .trim()
    .isLength({ min: 3, max: 160 })
    .withMessage('Title must be between 3 and 160 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ min: 10, max: 5000 })
    .withMessage('Description must be between 10 and 5000 characters'),
  body('category')
    .optional()
    .isIn(INCIDENT_CATEGORIES)
    .withMessage(`Category must be one of: ${INCIDENT_CATEGORIES.join(', ')}`),
  body('priority')
    .optional()
    .isIn(INCIDENT_PRIORITIES)
    .withMessage(`Priority must be one of: ${INCIDENT_PRIORITIES.join(', ')}`),
  body('affectedService')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Affected service cannot be empty')
    .isLength({ max: 120 })
    .withMessage('Affected service cannot exceed 120 characters'),
  body('environment')
    .optional()
    .isIn(INCIDENT_ENVIRONMENTS)
    .withMessage(`Environment must be one of: ${INCIDENT_ENVIRONMENTS.join(', ')}`),
  body('resolutionNotes')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Resolution notes cannot exceed 2000 characters')
];

const updateStatusValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid incident ID format'),
  body('status')
    .notEmpty()
    .withMessage('Status is required')
    .isIn(INCIDENT_STATUSES)
    .withMessage(`Status must be one of: ${INCIDENT_STATUSES.join(', ')}`),
  body('resolutionNotes')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Resolution notes cannot exceed 2000 characters')
];

const assignIncidentValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid incident ID format'),
  body('assignedTo')
    .optional({ nullable: true })
    .custom((value) => {
      if (value === null || value === '') return true;
      return /^[0-9a-fA-F]{24}$/.test(String(value));
    })
    .withMessage('assignedTo must be a valid user ID or null')
];

const listIncidentsValidator = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('status')
    .optional({ values: 'falsy' })
    .isIn(INCIDENT_STATUSES)
    .withMessage(`Status filter must be one of: ${INCIDENT_STATUSES.join(', ')}`),
  query('priority')
    .optional({ values: 'falsy' })
    .isIn(INCIDENT_PRIORITIES)
    .withMessage(`Priority filter must be one of: ${INCIDENT_PRIORITIES.join(', ')}`),
  query('category')
    .optional({ values: 'falsy' })
    .isIn(INCIDENT_CATEGORIES)
    .withMessage(`Category filter must be one of: ${INCIDENT_CATEGORIES.join(', ')}`),
  query('assignedTo')
    .optional({ values: 'falsy' })
    .custom((value) => value === 'unassigned' || /^[0-9a-fA-F]{24}$/.test(String(value)))
    .withMessage('assignedTo filter must be a valid user ID or unassigned'),
  query('sortBy')
    .optional({ values: 'falsy' })
    .isIn(['createdAt', 'priority'])
    .withMessage('sortBy must be createdAt or priority'),
  query('sortOrder')
    .optional({ values: 'falsy' })
    .isIn(['asc', 'desc'])
    .withMessage('sortOrder must be asc or desc')
];

module.exports = {
  incidentIdParamValidator,
  createIncidentValidator,
  updateIncidentValidator,
  updateStatusValidator,
  assignIncidentValidator,
  listIncidentsValidator
};
