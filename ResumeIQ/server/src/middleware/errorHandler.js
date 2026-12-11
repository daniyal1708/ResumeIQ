const multer = require('multer');
const AppError = require('../errors/AppError');
const FileError = require('../errors/FileError');
const ValidationError = require('../errors/ValidationError');
const env = require('../config/env');

function errorHandler(err, _req, res, _next) {
  if (err.type === 'entity.parse.failed' && err.status === 400) {
    const validationError = new ValidationError('Request body must be valid JSON.');
    return res.status(validationError.httpStatus).json(validationError.toResponse());
  }

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      const fileErr = new FileError(`File exceeds the ${env.MAX_UPLOAD_MB} MB limit. Only PDF and DOCX up to ${env.MAX_UPLOAD_MB} MB are allowed.`, 413);
      return res.status(fileErr.httpStatus).json(fileErr.toResponse());
    }
    const fileErr = new FileError(err.message, 400);
    return res.status(fileErr.httpStatus).json(fileErr.toResponse());
  }

  if (err instanceof AppError) {
    return res.status(err.httpStatus).json(err.toResponse());
  }

  console.error('[Unhandled Server Error]', err);
  return res.status(500).json({
    success: false,
    error: {
      type: 'InternalServerError',
      message: 'An internal server error occurred. Please try again later.',
      status: 500
    }
  });
}

module.exports = errorHandler;
