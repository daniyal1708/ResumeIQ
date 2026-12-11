const AppError = require('./AppError');

class AIServiceError extends AppError {
  constructor(message = 'AI suggestions are unavailable right now.') {
    super(message, 503);
  }
}

module.exports = AIServiceError;
