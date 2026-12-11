const db = require('../db/db');

class JobRepository {
  async attachSkillsToJobs(jobs) {
    if (!jobs || jobs.length === 0) return [];
    if (db.isMySql()) {
      const ids = jobs.map((j) => j.job_id);
      const ph = ids.map(() => '?').join(',');
      const rows = await db.query(
        `SELECT js.job_id, js.skill_id, js.is_mandatory, s.name, s.normalized_name, s.family
         FROM JobSkills js JOIN Skills s ON s.skill_id = js.skill_id WHERE js.job_id IN (${ph})`,
        ids
      );
      const map = new Map();
      for (const r of rows) {
        if (!map.has(r.job_id)) map.set(r.job_id, []);
        map.get(r.job_id).push({
          skill_id: r.skill_id,
          name: r.name,
          normalized_name: r.normalized_name,
          family: r.family,
          is_mandatory: Boolean(r.is_mandatory)
        });
      }
      return jobs.map((j) => ({ ...j, min_experience: Number(j.min_experience), skills: map.get(j.job_id) || [] }));
    }
    const sm = new Map(db.store.Skills.map((s) => [s.skill_id, s]));
    return jobs.map((j) => ({
      ...j,
      min_experience: Number(j.min_experience),
      skills: db.store.JobSkills.filter((js) => js.job_id === j.job_id)
        .map((js) => {
          const sk = sm.get(js.skill_id);
          return sk ? { skill_id: sk.skill_id, name: sk.name, normalized_name: sk.normalized_name, family: sk.family, is_mandatory: Boolean(js.is_mandatory) } : null;
        })
        .filter(Boolean)
    }));
  }

  async list({ status = null, keyword = null, category = null } = {}) {
    let jobs;
    if (db.isMySql()) {
      const conds = [];
      const params = [];
      if (status) { conds.push('status = ?'); params.push(status); }
      if (category && category !== 'ALL') { conds.push('category = ?'); params.push(category); }
      if (keyword) {
        conds.push('(title LIKE ? OR company LIKE ? OR description LIKE ?)');
        const kw = `%${keyword}%`;
        params.push(kw, kw, kw);
      }
      const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
      jobs = await db.query(`SELECT * FROM Jobs ${where} ORDER BY created_at DESC`, params);
    } else {
      jobs = db.store.Jobs.filter((j) => {
        if (status && j.status !== status) return false;
        if (category && category !== 'ALL' && j.category !== category) return false;
        if (keyword) {
          const kw = keyword.toLowerCase();
          if (!j.title.toLowerCase().includes(kw) && !j.company.toLowerCase().includes(kw) && !j.description.toLowerCase().includes(kw)) return false;
        }
        return true;
      }).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }
    return this.attachSkillsToJobs(jobs);
  }

  async findById(jobId) {
    const id = Number(jobId);
    const job = db.isMySql()
      ? (await db.query('SELECT * FROM Jobs WHERE job_id = ? LIMIT 1', [id]))[0] || null
      : db.store.Jobs.find((j) => j.job_id === id) || null;
    if (!job) return null;
    const [res] = await this.attachSkillsToJobs([job]);
    return res;
  }

  async create({ createdBy, title, company, category, description, minExperience, status = 'OPEN', skills = [] }) {
    if (db.isMySql()) {
      const r = await db.query(
        'INSERT INTO Jobs (created_by, title, company, category, description, min_experience, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [Number(createdBy), title.trim(), company.trim(), category || null, description.trim(), Number(minExperience) || 0, status]
      );
      for (const s of skills) {
        await db.query('INSERT IGNORE INTO JobSkills (job_id, skill_id, is_mandatory) VALUES (?, ?, ?)', [r.insertId, Number(s.skill_id), Boolean(s.is_mandatory)]);
      }
      return this.findById(r.insertId);
    }
    const now = new Date().toISOString();
    const jobId = db.nextId('Jobs');
    db.store.Jobs.push({
      job_id: jobId, created_by: Number(createdBy), title: title.trim(), company: company.trim(),
      category: category || null, description: description.trim(), min_experience: Number(minExperience) || 0,
      status, created_at: now, updated_at: now
    });
    for (const s of skills) db.store.JobSkills.push({ job_id: jobId, skill_id: Number(s.skill_id), is_mandatory: Boolean(s.is_mandatory) });
    db.persistLocal();
    return this.findById(jobId);
  }

  async update(jobId, { title, company, category, description, minExperience, status, skills }) {
    const id = Number(jobId);
    if (db.isMySql()) {
      await db.query('UPDATE Jobs SET title=?, company=?, category=?, description=?, min_experience=?, status=? WHERE job_id=?',
        [title.trim(), company.trim(), category || null, description.trim(), Number(minExperience) || 0, status, id]);
      if (Array.isArray(skills)) {
        await db.query('DELETE FROM JobSkills WHERE job_id=?', [id]);
        for (const s of skills) await db.query('INSERT IGNORE INTO JobSkills (job_id, skill_id, is_mandatory) VALUES (?, ?, ?)', [id, Number(s.skill_id), Boolean(s.is_mandatory)]);
      }
      return this.findById(id);
    }
    const j = db.store.Jobs.find((x) => x.job_id === id);
    if (!j) return null;
    Object.assign(j, { title: title.trim(), company: company.trim(), category: category || null, description: description.trim(), min_experience: Number(minExperience) || 0, updated_at: new Date().toISOString() });
    if (status) j.status = status;
    if (Array.isArray(skills)) {
      db.store.JobSkills = db.store.JobSkills.filter((js) => js.job_id !== id);
      for (const s of skills) db.store.JobSkills.push({ job_id: id, skill_id: Number(s.skill_id), is_mandatory: Boolean(s.is_mandatory) });
    }
    db.persistLocal();
    return this.findById(id);
  }

  async updateStatus(jobId, status) {
    const id = Number(jobId);
    if (db.isMySql()) await db.query('UPDATE Jobs SET status = ? WHERE job_id = ?', [status, id]);
    else {
      const j = db.store.Jobs.find((x) => x.job_id === id);
      if (j) { j.status = status; j.updated_at = new Date().toISOString(); db.persistLocal(); }
    }
    return this.findById(id);
  }

  async deleteById(jobId) {
    const id = Number(jobId);
    if (db.isMySql()) { await db.query('DELETE FROM Jobs WHERE job_id = ?', [id]); return; }
    db.store.Jobs = db.store.Jobs.filter((j) => j.job_id !== id);
    db.store.JobSkills = db.store.JobSkills.filter((js) => js.job_id !== id);
    db.store.JobMatches = db.store.JobMatches.filter((m) => m.job_id !== id);
    db.store.Notifications = db.store.Notifications.filter((n) => n.job_id !== id);
    db.persistLocal();
  }
}

module.exports = new JobRepository();
