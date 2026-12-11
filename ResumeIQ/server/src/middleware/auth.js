const jwt = require('jsonwebtoken');
const env = require('../config/env');
const userRepository = require('../repositories/UserRepository');
const AuthenticationError = require('../errors/AuthenticationError');
const AuthorizationError = require('../errors/AuthorizationError');

async function authenticate(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (!token) {
      return next(new AuthenticationError('Authentication token is required.'));
    }

    let decoded;
    try {
      decoded = jwt.verify(token, env.JWT_SECRET);
    } catch (_) {
      return next(new AuthenticationError('Your session has expired or is invalid. Please log in again.'));
    }

    const user = await userRepository.findById(decoded.userId);
    if (!user) {
      return next(new AuthenticationError('Account not found.'));
    }
    if (!user.is_active) {
      return next(new AuthorizationError('This account has been deactivated.'));
    }

    req.user = {
      userId: user.user_id,
      email: user.email,
      role: user.role,
      fullName: user.full_name
    };
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = authenticate;
