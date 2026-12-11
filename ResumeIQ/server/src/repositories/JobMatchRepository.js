const db = require('../db/db');

function parseJson(val, fallback) {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'string') {
    try { return JSON.parse(val); } catch (_) { return fallback; }
  }
  return val;
}

class JobMatchRepository {
  hydrate(row) {
    if (!row) return null;
    return {
      ...row,
      compatibility_score: Number(row.compatibility_score),
      matched_skills: parseJson(row.matched_skills, []),
      partial_skills: parseJson(row.partial_skills, []),
      missing_skills: parseJson(row.missing_skills, [])
    };
  }

  async upsert({ resumeId, jobId, compatibilityScore, matchedSkills, partialSkills, missingSkills, explanation }) {
    const rid = Number(resumeId);
    const jid = Number(jobId);

    if (db.isMySql()) {
      await db.query(
        `INSERT INTO JobMatches (resume_id, job_id, compatibility_score, matched_skills, partial_skills, missing_skills, explanation, calculated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
         ON DUPLICATE KEY UPDATE
           compatibility_score = VALUES(compatibility_score),
           matched_skills = VALUES(matched_skills),
           partial_skills = VALUES(partial_skills),
           missing_skills = VALUES(missing_skills),
           explanation = VALUES(explanation),
           calculated_at = CURRENT_TIMESTAMP`,
        [
          rid,
          jid,
          compatibilityScore,
          JSON.stringify(matchedSkills || []),
          JSON.stringify(partialSkills || []),
          JSON.stringify(missingSkills || []),
          explanation || null
        ]
      );
      const rows = await db.query('SELECT * FROM JobMatches WHERE resume_id = ? AND job_id = ? LIMIT 1', [rid, jid]);
      return this.hydrate(rows[0]);
    }

    const now = new Date().toISOString();
    let existing = db.store.JobMatches.find((m) => m.resume_id === rid && m.job_id === jid);
    if (existing) {
      Object.assign(existing, {
        compatibility_score: Number(compatibilityScore),
        matched_skills: matchedSkills || [],
        partial_skills: partialSkills || [],
        missing_skills: missingSkills || [],
        explanation: explanation || null,
        calculated_at: now
      });
    } else {
      existing = {
        match_id: db.nextId('JobMatches'),
        resume_id: rid,
        job_id: jid,
        compatibility_score: Number(compatibilityScore),
        matched_skills: matchedSkills || [],
        partial_skills: partialSkills || [],
        missing_skills: missingSkills || [],
        explanation: explanation || null,
        calculated_at: now
      };
      db.store.JobMatches.push(existing);
    }
    db.persistLocal();
    return this.hydrate(existing);
  }

  async listByResume(resumeId) {
    const rid = Number(resumeId);
    if (db.isMySql()) {
      const rows = await db.query(
        `SELECT jm.*, j.title, j.company, j.category, j.description, j.min_experience, j.status
         FROM JobMatches jm
         JOIN Jobs j ON j.job_id = jm.job_id
         WHERE jm.resume_id = ? AND j.status = 'OPEN'
         ORDER BY jm.compatibility_score DESC`,
        [rid]
      );
      return rows.map((r) => this.hydrate(r));
    }

    const jobMap = new Map(db.store.Jobs.map((j) => [j.job_id, j]));
    return db.store.JobMatches
      .filter((m) => m.resume_id === rid)
      .map((m) => {
        const job = jobMap.get(m.job_id);
        if (!job || job.status !== 'OPEN') return null;
        return this.hydrate({
          ...m,
          title: job.title,
          company: job.company,
          category: job.category,
          description: job.description,
          min_experience: Number(job.min_experience),
          status: job.status
        });
      })
      .filter(Boolean)
      .sort((a, b) => b.compatibility_score - a.compatibility_score);
  }
}

module.exports = new JobMatchRepository();
