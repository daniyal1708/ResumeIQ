const AppError = require('./AppError');

class BusinessRuleError extends AppError {
  constructor(message = 'Operation violates business rules.') {
    super(message, 409);
  }
}

module.exports = BusinessRuleError;
