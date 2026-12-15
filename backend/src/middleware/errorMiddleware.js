const mongoose = require('mongoose');
const config = require('../config/env');
const ApiError = require('../utils/ApiError');

const notFoundHandler = (req, _res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

const errorHandler = (err, _req, res, _next) => {
  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || 'Internal server error';
  let errors = Array.isArray(err.errors) ? err.errors : [];

  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Invalid JSON payload';
    errors = [];
  } else if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = `Invalid identifier format for ${err.path}`;
    errors = [{ field: err.path, message }];
  } else if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    message = 'Validation failed';
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message
    }));
  } else if (err.code === 11000) {
    statusCode = 409;
    const duplicateField = Object.keys(err.keyValue || {})[0] || 'field';
    message = `${duplicateField.charAt(0).toUpperCase() + duplicateField.slice(1)} already exists`;
    errors = [{ field: duplicateField, message }];
  } else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token.';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Authentication token has expired.';
  } else if (err.name === 'MongoServerSelectionError' || err.name === 'MongoNetworkError') {
    statusCode = 503;
    message = 'Database service is temporarily unavailable.';
  }

  if (statusCode >= 500 && config.nodeEnv !== 'test') {
    console.error('[ErrorHandler]', err);
  }

  const responseBody = {
    success: false,
    message,
    errors
  };

  if (config.nodeEnv === 'development' && statusCode >= 500) {
    responseBody.stack = err.stack;
  }

  return res.status(statusCode).json(responseBody);
};

module.exports = { notFoundHandler, errorHandler };
