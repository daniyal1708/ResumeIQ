const db = require('../db/db');
const { Skill } = require('../domain/JobAndSkill');

class SkillRepository {
  async listAll() {
    if (db.isMySql()) {
      return db.query('SELECT * FROM Skills ORDER BY family ASC, name ASC');
    }
    return [...db.store.Skills].sort((a, b) => a.name.localeCompare(b.name));
  }

  async findById(skillId) {
    const id = Number(skillId);
    if (db.isMySql()) {
      const rows = await db.query('SELECT * FROM Skills WHERE skill_id = ? LIMIT 1', [id]);
      return rows[0] || null;
    }
    return db.store.Skills.find((s) => s.skill_id === id) || null;
  }

  async findByNormalized(normalizedName) {
    const norm = Skill.normalize(normalizedName);
    if (db.isMySql()) {
      const rows = await db.query('SELECT * FROM Skills WHERE normalized_name = ? LIMIT 1', [norm]);
      return rows[0] || null;
    }
    return db.store.Skills.find((s) => s.normalized_name === norm) || null;
  }

  async create({ name, family = 'OTHER' }) {
    const normalizedName = Skill.normalize(name);
    if (db.isMySql()) {
      const res = await db.query(
        'INSERT INTO Skills (name, normalized_name, family) VALUES (?, ?, ?)',
        [name.trim(), normalizedName, family]
      );
      return this.findById(res.insertId);
    }
    const row = {
      skill_id: db.nextId('Skills'),
      name: name.trim(),
      normalized_name: normalizedName,
      family,
      created_at: new Date().toISOString()
    };
    db.store.Skills.push(row);
    db.persistLocal();
    return row;
  }

  async rename(skillId, newName, family) {
    const id = Number(skillId);
    const normalizedName = Skill.normalize(newName);
    if (db.isMySql()) {
      await db.query(
        'UPDATE Skills SET name = ?, normalized_name = ?, family = COALESCE(?, family) WHERE skill_id = ?',
        [newName.trim(), normalizedName, family || null, id]
      );
      return this.findById(id);
    }
    const skill = db.store.Skills.find((s) => s.skill_id === id);
    if (skill) {
      skill.name = newName.trim();
      skill.normalized_name = normalizedName;
      if (family) skill.family = family;
      db.persistLocal();
    }
    return skill;
  }

  async merge(sourceSkillId, targetSkillId) {
    const srcId = Number(sourceSkillId);
    const tgtId = Number(targetSkillId);
    if (db.isMySql()) {
      await db.query('INSERT IGNORE INTO ResumeSkills (resume_id, skill_id, proficiency, evidence) SELECT resume_id, ?, proficiency, evidence FROM ResumeSkills WHERE skill_id = ?', [tgtId, srcId]);
      await db.query('DELETE FROM ResumeSkills WHERE skill_id = ?', [srcId]);
      await db.query('INSERT IGNORE INTO JobSkills (job_id, skill_id, is_mandatory) SELECT job_id, ?, is_mandatory FROM JobSkills WHERE skill_id = ?', [tgtId, srcId]);
      await db.query('DELETE FROM JobSkills WHERE skill_id = ?', [srcId]);
      await db.query('UPDATE Recommendations SET skill_id = ? WHERE skill_id = ?', [tgtId, srcId]);
      await db.query('DELETE FROM Skills WHERE skill_id = ?', [srcId]);
      return this.findById(tgtId);
    }

    // Reassign ResumeSkills without duplicates
    for (const rs of db.store.ResumeSkills.filter((r) => r.skill_id === srcId)) {
      const exists = db.store.ResumeSkills.some((r) => r.resume_id === rs.resume_id && r.skill_id === tgtId);
      if (!exists) {
        db.store.ResumeSkills.push({ ...rs, skill_id: tgtId });
      }
    }
    db.store.ResumeSkills = db.store.ResumeSkills.filter((r) => r.skill_id !== srcId);

    // Reassign JobSkills without duplicates
    for (const js of db.store.JobSkills.filter((j) => j.skill_id === srcId)) {
      const exists = db.store.JobSkills.some((j) => j.job_id === js.job_id && j.skill_id === tgtId);
      if (!exists) {
        db.store.JobSkills.push({ ...js, skill_id: tgtId });
      }
    }
    db.store.JobSkills = db.store.JobSkills.filter((j) => j.skill_id !== srcId);

    // Update Recommendations
    for (const rec of db.store.Recommendations) {
      if (rec.skill_id === srcId) rec.skill_id = tgtId;
    }

    // Remove source skill
    db.store.Skills = db.store.Skills.filter((s) => s.skill_id !== srcId);
    db.persistLocal();
    return this.findById(tgtId);
  }
}

module.exports = new SkillRepository();
