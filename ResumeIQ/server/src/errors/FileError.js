const AppError = require('./AppError');

class FileError extends AppError {
  constructor(message = 'Invalid file upload.', httpStatus = 415) {
    super(message, httpStatus);
  }
}

module.exports = FileError;
