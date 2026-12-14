const { body, param } = require('express-validator');
const { USER_ROLES } = require('../models/User');

const userIdParamValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid user ID format')
];

const updateUserValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid user ID format'),
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('Name must be between 2 and 80 characters'),
  body('role')
    .optional()
    .isIn(USER_ROLES)
    .withMessage(`Role must be one of: ${USER_ROLES.join(', ')}`),
  body('department')
    .optional()
    .trim()
    .isLength({ max: 80 })
    .withMessage('Department cannot exceed 80 characters'),
  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be a boolean')
];

module.exports = {
  userIdParamValidator,
  updateUserValidator
};
