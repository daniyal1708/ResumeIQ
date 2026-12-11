const AuthorizationError = require('../errors/AuthorizationError');

function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new AuthorizationError('You do not have permission to perform this action.'));
    }
    return next();
  };
}

module.exports = { requireRole };
