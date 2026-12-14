const { body, param } = require('express-validator');

const createCommentValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid incident ID format'),
  body('message')
    .trim()
    .notEmpty()
    .withMessage('Comment message cannot be empty')
    .isLength({ min: 1, max: 2000 })
    .withMessage('Comment cannot exceed 2000 characters')
];

module.exports = { createCommentValidator };
