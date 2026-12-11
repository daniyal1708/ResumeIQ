const db = require('../db/db');

class UserRepository {
  async findByEmail(email) {
    const normalized = String(email).trim().toLowerCase();
    if (db.isMySql()) {
      const rows = await db.query('SELECT * FROM Users WHERE LOWER(email) = ? LIMIT 1', [normalized]);
      return rows[0] || null;
    }
    return db.store.Users.find((u) => u.email.toLowerCase() === normalized) || null;
  }

  async findById(userId) {
    const id = Number(userId);
    if (db.isMySql()) {
      const rows = await db.query('SELECT * FROM Users WHERE user_id = ? LIMIT 1', [id]);
      return rows[0] || null;
    }
    return db.store.Users.find((u) => u.user_id === id) || null;
  }

  async create({ fullName, email, passwordHash, role = 'JOB_SEEKER', headline = null, education = null }) {
    const cleanEmail = String(email).trim().toLowerCase();
    if (db.isMySql()) {
      const res = await db.query(
        'INSERT INTO Users (full_name, email, password_hash, role, headline, education, is_active) VALUES (?, ?, ?, ?, ?, ?, TRUE)',
        [fullName.trim(), cleanEmail, passwordHash, role, headline, education]
      );
      return this.findById(res.insertId);
    }
    const now = new Date().toISOString();
    const user = {
      user_id: db.nextId('Users'),
      full_name: fullName.trim(),
      email: cleanEmail,
      password_hash: passwordHash,
      role,
      headline,
      education,
      is_active: true,
      failed_login_attempts: 0,
      locked_until: null,
      created_at: now,
      updated_at: now
    };
    db.store.Users.push(user);
    db.persistLocal();
    return user;
  }

  async updateLoginAttempt(userId, failedAttempts, lockedUntil) {
    const id = Number(userId);
    if (db.isMySql()) {
      await db.query(
        'UPDATE Users SET failed_login_attempts = ?, locked_until = ? WHERE user_id = ?',
        [failedAttempts, lockedUntil, id]
      );
      return;
    }
    const user = db.store.Users.find((u) => u.user_id === id);
    if (user) {
      user.failed_login_attempts = failedAttempts;
      user.locked_until = lockedUntil ? new Date(lockedUntil).toISOString() : null;
      user.updated_at = new Date().toISOString();
      db.persistLocal();
    }
  }

  async updateProfile(userId, { fullName, headline, education }) {
    const id = Number(userId);
    if (db.isMySql()) {
      await db.query(
        'UPDATE Users SET full_name = ?, headline = ?, education = ? WHERE user_id = ?',
        [fullName.trim(), headline || null, education || null, id]
      );
      return this.findById(id);
    }
    const user = db.store.Users.find((u) => u.user_id === id);
    if (user) {
      user.full_name = fullName.trim();
      user.headline = headline || null;
      user.education = education || null;
      user.updated_at = new Date().toISOString();
      db.persistLocal();
    }
    return user;
  }

  async listAll() {
    if (db.isMySql()) {
      return db.query(
        'SELECT user_id, full_name, email, role, headline, education, is_active, failed_login_attempts, locked_until, created_at FROM Users ORDER BY created_at DESC'
      );
    }
    return [...db.store.Users]
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .map(({ password_hash, ...safe }) => safe);
  }

  async listActiveJobSeekers() {
    if (db.isMySql()) {
      return db.query("SELECT user_id, full_name, email FROM Users WHERE role = 'JOB_SEEKER' AND is_active = TRUE");
    }
    return db.store.Users.filter((u) => u.role === 'JOB_SEEKER' && u.is_active);
  }

  async setActiveStatus(userId, isActive) {
    const id = Number(userId);
    if (db.isMySql()) {
      await db.query('UPDATE Users SET is_active = ? WHERE user_id = ?', [Boolean(isActive), id]);
      return this.findById(id);
    }
    const user = db.store.Users.find((u) => u.user_id === id);
    if (user) {
      user.is_active = Boolean(isActive);
      user.updated_at = new Date().toISOString();
      db.persistLocal();
    }
    return user;
  }

  async countAll() {
    if (db.isMySql()) {
      const rows = await db.query('SELECT COUNT(*) AS cnt FROM Users');
      return rows[0].cnt;
    }
    return db.store.Users.length;
  }
}

module.exports = new UserRepository();
