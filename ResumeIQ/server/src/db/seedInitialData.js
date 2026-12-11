const bcrypt = require('bcryptjs');
const db = require('./db');
const env = require('../config/env');
const { CANONICAL_SKILLS, DEMO_JOBS } = require('./seedConstants');

const DEMO_ADMIN_EMAIL = 'admin@resumeiq.com';
const DEMO_SEEKER_EMAIL = 'daniyal@resumeiq.com';
const LEGACY_DEMO_SEEKER_EMAIL = 'aisha@resumeiq.com';
const DEMO_NAME = 'Daniyal Ahmed';

async function seedProductionAdmin() {
  const email = env.INITIAL_ADMIN_EMAIL.trim().toLowerCase();
  const password = env.INITIAL_ADMIN_PASSWORD;

  if (!email && !password) return;
  if (!email || !password) {
    throw new Error('Set both INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD to bootstrap the production administrator.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 12) {
    throw new Error('The initial administrator email is invalid or the password is shorter than 12 characters.');
  }

  const existingAdmin = await db.query('SELECT user_id FROM Users WHERE email = ?', [email]);
  if (existingAdmin.length) return;

  const hash = await bcrypt.hash(password, 12);
  await db.query(
    'INSERT INTO Users (full_name, email, password_hash, role, headline, is_active) VALUES (?, ?, ?, ?, ?, ?)',
    [env.INITIAL_ADMIN_NAME, email, hash, 'ADMIN', 'ResumeIQ Administrator', true]
  );
}

async function seedInitialData() {
  await db.init();

  if (db.isMySql()) {
    for (const [name, normalizedName, family] of CANONICAL_SKILLS) {
      await db.query(
        'INSERT IGNORE INTO Skills (name, normalized_name, family) VALUES (?, ?, ?)',
        [name, normalizedName, family]
      );
    }

    if (env.NODE_ENV === 'production') {
      await seedProductionAdmin();
      return;
    }

    const existingAdmin = await db.query('SELECT user_id FROM Users WHERE email = ?', [DEMO_ADMIN_EMAIL]);
    let adminId;
    if (existingAdmin.length === 0) {
      const hash = await bcrypt.hash('Admin123!', 10);
      const res = await db.query(
        'INSERT INTO Users (full_name, email, password_hash, role, headline, is_active) VALUES (?, ?, ?, ?, ?, ?)',
        [DEMO_NAME, DEMO_ADMIN_EMAIL, hash, 'ADMIN', 'Career Advisor & Platform Admin', true]
      );
      adminId = res.insertId;
    } else {
      adminId = existingAdmin[0].user_id;
      await db.query('UPDATE Users SET full_name = ? WHERE user_id = ?', [DEMO_NAME, adminId]);
    }

    const demoSeekers = await db.query(
      'SELECT user_id, email FROM Users WHERE email IN (?, ?)',
      [DEMO_SEEKER_EMAIL, LEGACY_DEMO_SEEKER_EMAIL]
    );
    const existingSeeker = demoSeekers.find((user) => user.email === DEMO_SEEKER_EMAIL);
    const legacySeeker = demoSeekers.find((user) => user.email === LEGACY_DEMO_SEEKER_EMAIL);
    if (existingSeeker && legacySeeker && existingSeeker.user_id !== legacySeeker.user_id) {
      throw new Error(`Cannot migrate demo seeker: both ${DEMO_SEEKER_EMAIL} and ${LEGACY_DEMO_SEEKER_EMAIL} already exist.`);
    }
    if (legacySeeker) {
      await db.query('UPDATE Users SET full_name = ?, email = ? WHERE user_id = ?', [DEMO_NAME, DEMO_SEEKER_EMAIL, legacySeeker.user_id]);
    } else if (existingSeeker) {
      await db.query('UPDATE Users SET full_name = ? WHERE user_id = ?', [DEMO_NAME, existingSeeker.user_id]);
    } else {
      const hash = await bcrypt.hash('Password123', 10);
      await db.query(
        'INSERT INTO Users (full_name, email, password_hash, role, headline, education, is_active) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [
          DEMO_NAME,
          DEMO_SEEKER_EMAIL,
          hash,
          'JOB_SEEKER',
          'Full-Stack Developer | React & Node.js',
          'BS Software Engineering, Bahria University',
          true
        ]
      );
    }

    const existingJobs = await db.query('SELECT COUNT(*) AS cnt FROM Jobs');
    if (existingJobs[0].cnt === 0) {
      const allSkills = await db.query('SELECT skill_id, normalized_name FROM Skills');
      const skillMap = new Map(allSkills.map((s) => [s.normalized_name, s.skill_id]));

      for (const job of DEMO_JOBS) {
        const res = await db.query(
          'INSERT INTO Jobs (created_by, title, company, category, description, min_experience, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [adminId, job.title, job.company, job.category, job.description, job.min_experience, job.status]
        );
        const jobId = res.insertId;
        for (const norm of job.mandatorySkills) {
          const sid = skillMap.get(norm);
          if (sid) await db.query('INSERT IGNORE INTO JobSkills (job_id, skill_id, is_mandatory) VALUES (?, ?, TRUE)', [jobId, sid]);
        }
        for (const norm of job.optionalSkills) {
          const sid = skillMap.get(norm);
          if (sid) await db.query('INSERT IGNORE INTO JobSkills (job_id, skill_id, is_mandatory) VALUES (?, ?, FALSE)', [jobId, sid]);
        }
      }
    }
  } else {
    const now = new Date().toISOString();
    const existingNorms = new Set(db.store.Skills.map((s) => s.normalized_name));
    for (const [name, normalizedName, family] of CANONICAL_SKILLS) {
      if (!existingNorms.has(normalizedName)) {
        db.store.Skills.push({
          skill_id: db.nextId('Skills'),
          name,
          normalized_name: normalizedName,
          family,
          created_at: now
        });
        existingNorms.add(normalizedName);
      }
    }

    let admin = db.store.Users.find((u) => u.email === DEMO_ADMIN_EMAIL);
    if (!admin) {
      const hash = await bcrypt.hash('Admin123!', 10);
      admin = {
        user_id: db.nextId('Users'),
        full_name: DEMO_NAME,
        email: DEMO_ADMIN_EMAIL,
        password_hash: hash,
        role: 'ADMIN',
        headline: 'Career Advisor & Platform Admin',
        education: null,
        is_active: true,
        failed_login_attempts: 0,
        locked_until: null,
        created_at: now,
        updated_at: now
      };
      db.store.Users.push(admin);
    } else {
      admin.full_name = DEMO_NAME;
    }

    const existingSeeker = db.store.Users.find((u) => u.email === DEMO_SEEKER_EMAIL);
    const legacySeeker = db.store.Users.find((u) => u.email === LEGACY_DEMO_SEEKER_EMAIL);
    if (existingSeeker && legacySeeker && existingSeeker.user_id !== legacySeeker.user_id) {
      throw new Error(`Cannot migrate demo seeker: both ${DEMO_SEEKER_EMAIL} and ${LEGACY_DEMO_SEEKER_EMAIL} already exist.`);
    }
    if (legacySeeker) {
      legacySeeker.full_name = DEMO_NAME;
      legacySeeker.email = DEMO_SEEKER_EMAIL;
    } else if (existingSeeker) {
      existingSeeker.full_name = DEMO_NAME;
    } else {
      const hash = await bcrypt.hash('Password123', 10);
      db.store.Users.push({
        user_id: db.nextId('Users'),
        full_name: DEMO_NAME,
        email: DEMO_SEEKER_EMAIL,
        password_hash: hash,
        role: 'JOB_SEEKER',
        headline: 'Full-Stack Developer | React & Node.js',
        education: 'BS Software Engineering, Bahria University',
        is_active: true,
        failed_login_attempts: 0,
        locked_until: null,
        created_at: now,
        updated_at: now
      });
    }

    if (db.store.Jobs.length === 0) {
      const skillMap = new Map(db.store.Skills.map((s) => [s.normalized_name, s.skill_id]));
      for (const job of DEMO_JOBS) {
        const jobId = db.nextId('Jobs');
        db.store.Jobs.push({
          job_id: jobId,
          created_by: admin.user_id,
          title: job.title,
          company: job.company,
          category: job.category,
          description: job.description,
          min_experience: job.min_experience,
          status: job.status,
          created_at: now,
          updated_at: now
        });

        for (const norm of job.mandatorySkills) {
          const sid = skillMap.get(norm);
          if (sid) db.store.JobSkills.push({ job_id: jobId, skill_id: sid, is_mandatory: true });
        }
        for (const norm of job.optionalSkills) {
          const sid = skillMap.get(norm);
          if (sid) db.store.JobSkills.push({ job_id: jobId, skill_id: sid, is_mandatory: false });
        }
      }
    }

    db.persistLocal();
  }
}

module.exports = { seedInitialData };
