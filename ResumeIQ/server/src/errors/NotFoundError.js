const AppError = require('./AppError');

class NotFoundError extends AppError {
  constructor(message = 'Requested resource was not found.') {
    super(message, 404);
  }
}

module.exports = NotFoundError;
