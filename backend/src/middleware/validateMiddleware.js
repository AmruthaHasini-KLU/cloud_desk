const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

const validateRequest = (req, _res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  const errors = result.array().map((err) => ({
    field: err.path || err.param,
    message: err.msg
  }));

  return next(new ApiError(400, 'Validation failed', errors));
};

module.exports = validateRequest;
