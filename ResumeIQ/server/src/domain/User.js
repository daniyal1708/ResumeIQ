class User {
  constructor(row) {
    this.userId = row.user_id;
    this.fullName = row.full_name;
    this.email = row.email;
    this.passwordHash = row.password_hash;
    this.role = row.role || 'JOB_SEEKER';
    this.headline = row.headline || null;
    this.education = row.education || null;
    this.isActive = Boolean(row.is_active);
    this.failedLoginAttempts = row.failed_login_attempts || 0;
    this.lockedUntil = row.locked_until || null;
    this.createdAt = row.created_at;
    this.updatedAt = row.updated_at;
  }

  getPermissions() {
    return [];
  }

  isLocked() {
    return Boolean(this.lockedUntil && new Date(this.lockedUntil) > new Date());
  }

  toPublicJSON() {
    return {
      user_id: this.userId,
      full_name: this.fullName,
      email: this.email,
      role: this.role,
      headline: this.headline,
      education: this.education,
      is_active: this.isActive,
      permissions: this.getPermissions(),
      created_at: this.createdAt
    };
  }
}

class JobSeeker extends User {
  constructor(row) {
    super({ ...row, role: 'JOB_SEEKER' });
  }

  getPermissions() {
    return [
      'profile:manage_own',
      'resume:upload',
      'resume:read_own',
      'analysis:read_own',
      'jobs:browse',
      'jobs:match',
      'report:download_own'
    ];
  }
}

class Administrator extends User {
  constructor(row) {
    super({ ...row, role: 'ADMIN' });
  }

  getPermissions() {
    return [
      'jobs:manage',
      'skills:manage',
      'users:manage',
      'activity:view_aggregate'
    ];
  }
}

function createUserDomain(row) {
  if (!row) return null;
  return row.role === 'ADMIN' ? new Administrator(row) : new JobSeeker(row);
}

module.exports = { User, JobSeeker, Administrator, createUserDomain };
