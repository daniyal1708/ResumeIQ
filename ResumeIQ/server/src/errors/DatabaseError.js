const AppError = require('./AppError');

class DatabaseError extends AppError {
  constructor(message = 'A database error occurred while processing your request.') {
    super(message, 500);
  }
}

module.exports = DatabaseError;
