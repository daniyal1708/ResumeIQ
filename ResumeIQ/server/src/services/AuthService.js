const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const userRepository = require('../repositories/UserRepository');
const { createUserDomain } = require('../domain/User');
const ValidationError = require('../errors/ValidationError');
const AuthenticationError = require('../errors/AuthenticationError');
const AuthorizationError = require('../errors/AuthorizationError');
const AccountLockedError = require('../errors/AccountLockedError');

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MINUTES = 15;

class AuthService {
  validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
  }

  validatePassword(password) {
    const pw = String(password || '');
    return pw.length >= 8 && /[a-zA-Z]/.test(pw) && /\d/.test(pw);
  }

  signToken(user) {
    return jwt.sign(
      { userId: user.user_id, email: user.email, role: user.role },
      env.JWT_SECRET,
      { expiresIn: env.JWT_EXPIRES_IN }
    );
  }

  async register({ fullName, email, password }) {
    const fieldErrors = {};
    if (!fullName || String(fullName).trim().length < 2) {
      fieldErrors.fullName = 'Full name must be at least 2 characters.';
    }
    if (!this.validateEmail(email)) {
      fieldErrors.email = 'Please enter a valid email address.';
    }
    if (!this.validatePassword(password)) {
      fieldErrors.password = 'Password must be at least 8 characters and contain at least one letter and one digit.';
    }
    if (Object.keys(fieldErrors).length > 0) {
      throw new ValidationError('Please fix the highlighted registration errors.', fieldErrors);
    }

    const existing = await userRepository.findByEmail(email);
    if (existing) {
      throw new ValidationError('Email already registered', { email: 'Email already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    // Role-free sign-up: public registration always creates JOB_SEEKER
    const created = await userRepository.create({
      fullName,
      email,
      passwordHash,
      role: 'JOB_SEEKER'
    });

    const domainUser = createUserDomain(created);
    const token = this.signToken(created);

    return { token, user: domainUser.toPublicJSON() };
  }

  async login({ email, password }) {
    if (!email || !password) {
      throw new ValidationError('Email and password are required.', {
        email: !email ? 'Email is required.' : undefined,
        password: !password ? 'Password is required.' : undefined
      });
    }

    const userRow = await userRepository.findByEmail(email);
    if (!userRow) {
      throw new AuthenticationError('Invalid email or password.');
    }

    if (!userRow.is_active) {
      throw new AuthorizationError('This account has been deactivated. Contact an administrator.');
    }

    const domainUser = createUserDomain(userRow);
    if (domainUser.isLocked()) {
      const minsLeft = Math.max(1, Math.ceil((new Date(userRow.locked_until) - new Date()) / 60000));
      throw new AccountLockedError(
        `Account is locked due to multiple failed login attempts. Try again in ${minsLeft} minute(s).`,
        userRow.locked_until
      );
    }

    const passwordMatches = await bcrypt.compare(password, userRow.password_hash);
    if (!passwordMatches) {
      const nextAttempts = (userRow.failed_login_attempts || 0) + 1;
      if (nextAttempts >= MAX_FAILED_ATTEMPTS) {
        const lockedUntil = new Date(Date.now() + LOCK_DURATION_MINUTES * 60000);
        await userRepository.updateLoginAttempt(userRow.user_id, nextAttempts, lockedUntil);
        throw new AccountLockedError(
          `Account locked for ${LOCK_DURATION_MINUTES} minutes after ${MAX_FAILED_ATTEMPTS} consecutive failed login attempts.`,
          lockedUntil.toISOString()
        );
      } else {
        await userRepository.updateLoginAttempt(userRow.user_id, nextAttempts, null);
      }
      throw new AuthenticationError('Invalid email or password.');
    }

    // Successful login resets counters
    if (userRow.failed_login_attempts > 0 || userRow.locked_until) {
      await userRepository.updateLoginAttempt(userRow.user_id, 0, null);
    }

    const token = this.signToken(userRow);
    return { token, user: domainUser.toPublicJSON() };
  }

  async getProfile(userId) {
    const userRow = await userRepository.findById(userId);
    if (!userRow) throw new AuthenticationError('User session not found.');
    return createUserDomain(userRow).toPublicJSON();
  }

  async updateProfile(userId, { fullName, headline, education }) {
    if (!fullName || String(fullName).trim().length < 2) {
      throw new ValidationError('Full name must be at least 2 characters.', {
        fullName: 'Full name must be at least 2 characters.'
      });
    }
    const updated = await userRepository.updateProfile(userId, { fullName, headline, education });
    return createUserDomain(updated).toPublicJSON();
  }
}

module.exports = new AuthService();
