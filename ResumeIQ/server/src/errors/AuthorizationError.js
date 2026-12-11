const AppError = require('./AppError');

class AuthorizationError extends AppError {
  constructor(message = 'You do not have permission to access this resource.') {
    super(message, 403);
  }
}

module.exports = AuthorizationError;
