const db = require('../db/db');

class ResumeRepository {
  async getNextVersionNo(userId) {
    const id = Number(userId);
    if (db.isMySql()) {
      const rows = await db.query(
        'SELECT COALESCE(MAX(version_no), 0) AS max_ver FROM Resumes WHERE user_id = ?',
        [id]
      );
      return Number(rows[0].max_ver) + 1;
    }
    const maxVer = db.store.Resumes
      .filter((r) => r.user_id === id)
      .reduce((max, r) => Math.max(max, r.version_no), 0);
    return maxVer + 1;
  }

  async create({ userId, versionNo, originalFilename, mimeType, filePath, rawText }) {
    const uid = Number(userId);
    if (db.isMySql()) {
      const res = await db.query(
        'INSERT INTO Resumes (user_id, version_no, original_filename, mime_type, file_path, raw_text) VALUES (?, ?, ?, ?, ?, ?)',
        [uid, versionNo, originalFilename, mimeType, filePath, rawText]
      );
      return this.findById(res.insertId);
    }
    const row = {
      resume_id: db.nextId('Resumes'),
      user_id: uid,
      version_no: versionNo,
      original_filename: originalFilename,
      mime_type: mimeType,
      file_path: filePath,
      raw_text: rawText,
      uploaded_at: new Date().toISOString()
    };
    db.store.Resumes.push(row);
    db.persistLocal();
    return row;
  }

  async findById(resumeId) {
    const id = Number(resumeId);
    if (db.isMySql()) {
      const rows = await db.query('SELECT * FROM Resumes WHERE resume_id = ? LIMIT 1', [id]);
      return rows[0] || null;
    }
    return db.store.Resumes.find((r) => r.resume_id === id) || null;
  }

  async findLatestByUser(userId) {
    const uid = Number(userId);
    if (db.isMySql()) {
      const rows = await db.query(
        'SELECT * FROM Resumes WHERE user_id = ? ORDER BY version_no DESC LIMIT 1',
        [uid]
      );
      return rows[0] || null;
    }
    const list = db.store.Resumes
      .filter((r) => r.user_id === uid)
      .sort((a, b) => b.version_no - a.version_no);
    return list[0] || null;
  }

  async listByUser(userId) {
    const uid = Number(userId);
    if (db.isMySql()) {
      return db.query(
        `SELECT r.resume_id, r.user_id, r.version_no, r.original_filename, r.mime_type, r.uploaded_at,
                a.analysis_id, a.quality_score, a.ats_score, a.writing_pattern, a.ai_status
         FROM Resumes r
         LEFT JOIN Analyses a ON a.resume_id = r.resume_id
         WHERE r.user_id = ?
         ORDER BY r.version_no DESC`,
        [uid]
      );
    }
    return db.store.Resumes
      .filter((r) => r.user_id === uid)
      .sort((a, b) => b.version_no - a.version_no)
      .map((r) => {
        const analysis = db.store.Analyses.find((a) => a.resume_id === r.resume_id);
        return {
          resume_id: r.resume_id,
          user_id: r.user_id,
          version_no: r.version_no,
          original_filename: r.original_filename,
          mime_type: r.mime_type,
          uploaded_at: r.uploaded_at,
          analysis_id: analysis ? analysis.analysis_id : null,
          quality_score: analysis ? analysis.quality_score : null,
          ats_score: analysis ? analysis.ats_score : null,
          writing_pattern: analysis ? analysis.writing_pattern : null,
          ai_status: analysis ? analysis.ai_status : null
        };
      });
  }

  async deleteById(resumeId) {
    const id = Number(resumeId);
    if (db.isMySql()) {
      await db.query('DELETE FROM Resumes WHERE resume_id = ?', [id]);
      return;
    }
    const analysisIds = new Set(db.store.Analyses.filter((a) => a.resume_id === id).map((a) => a.analysis_id));
    db.store.Resumes = db.store.Resumes.filter((r) => r.resume_id !== id);
    db.store.ResumeSkills = db.store.ResumeSkills.filter((rs) => rs.resume_id !== id);
    db.store.Analyses = db.store.Analyses.filter((a) => a.resume_id !== id);
    db.store.JobMatches = db.store.JobMatches.filter((m) => m.resume_id !== id);
    db.store.Recommendations = db.store.Recommendations.filter((rec) => !analysisIds.has(rec.analysis_id));
    db.persistLocal();
  }

  async saveResumeSkills(resumeId, skillsList) {
    const rid = Number(resumeId);
    if (db.isMySql()) {
      await db.query('DELETE FROM ResumeSkills WHERE resume_id = ?', [rid]);
      for (const s of skillsList) {
        await db.query(
          'INSERT INTO ResumeSkills (resume_id, skill_id, proficiency, evidence) VALUES (?, ?, ?, ?)',
          [rid, s.skill_id, s.proficiency || 'EXISTING', s.evidence || null]
        );
      }
      return;
    }
    db.store.ResumeSkills = db.store.ResumeSkills.filter((rs) => rs.resume_id !== rid);
    for (const s of skillsList) {
      db.store.ResumeSkills.push({
        resume_id: rid,
        skill_id: Number(s.skill_id),
        proficiency: s.proficiency || 'EXISTING',
        evidence: s.evidence || null
      });
    }
    db.persistLocal();
  }

  async getResumeSkills(resumeId) {
    const rid = Number(resumeId);
    if (db.isMySql()) {
      return db.query(
        `SELECT rs.resume_id, rs.skill_id, rs.proficiency, rs.evidence, s.name, s.normalized_name, s.family
         FROM ResumeSkills rs
         JOIN Skills s ON s.skill_id = rs.skill_id
         WHERE rs.resume_id = ?`,
        [rid]
      );
    }
    const skillMap = new Map(db.store.Skills.map((s) => [s.skill_id, s]));
    return db.store.ResumeSkills
      .filter((rs) => rs.resume_id === rid)
      .map((rs) => {
        const sk = skillMap.get(rs.skill_id);
        return sk ? { ...rs, name: sk.name, normalized_name: sk.normalized_name, family: sk.family } : null;
      })
      .filter(Boolean);
  }

  async countAll() {
    if (db.isMySql()) {
      const rows = await db.query('SELECT COUNT(*) AS cnt FROM Resumes');
      return rows[0].cnt;
    }
    return db.store.Resumes.length;
  }
}

module.exports = new ResumeRepository();
