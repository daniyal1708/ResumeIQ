const AppError = require('./AppError');

class AccountLockedError extends AppError {
  constructor(message = 'Account is temporarily locked due to too many failed login attempts.', lockedUntil = null) {
    super(message, 423, lockedUntil ? { lockedUntil } : null);
  }
}

module.exports = AccountLockedError;
