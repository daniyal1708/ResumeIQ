const AppError = require('./AppError');

class ValidationError extends AppError {
  constructor(message = 'Invalid input data', fieldErrors = null) {
    super(message, 400, fieldErrors ? { fieldErrors } : null);
    this.fieldErrors = fieldErrors;
  }
}

module.exports = ValidationError;
