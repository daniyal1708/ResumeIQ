const db = require('../db/db');

function parseJson(val, fallback) {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'string') {
    try { return JSON.parse(val); } catch (_) { return fallback; }
  }
  return val;
}

class AnalysisRepository {
  hydrate(row) {
    if (!row) return null;
    return {
      ...row,
      quality_score: Number(row.quality_score),
      ats_score: Number(row.ats_score),
      strengths: parseJson(row.strengths, []),
      weaknesses: parseJson(row.weaknesses, []),
      missing_sections: parseJson(row.missing_sections, []),
      score_breakdown: parseJson(row.score_breakdown, {})
    };
  }

  async create({ resumeId, qualityScore, atsScore, strengths, weaknesses, missingSections, writingPattern, scoreBreakdown, aiStatus = 'NOT_REQUESTED' }) {
    if (db.isMySql()) {
      const res = await db.query(
        `INSERT INTO Analyses (resume_id, quality_score, ats_score, strengths, weaknesses, missing_sections, writing_pattern, score_breakdown, ai_status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          Number(resumeId),
          qualityScore,
          atsScore,
          JSON.stringify(strengths || []),
          JSON.stringify(weaknesses || []),
          JSON.stringify(missingSections || []),
          writingPattern || 'LOW',
          JSON.stringify(scoreBreakdown || {}),
          aiStatus
        ]
      );
      return this.findById(res.insertId);
    }

    const row = {
      analysis_id: db.nextId('Analyses'),
      resume_id: Number(resumeId),
      quality_score: Number(qualityScore),
      ats_score: Number(atsScore),
      strengths: strengths || [],
      weaknesses: weaknesses || [],
      missing_sections: missingSections || [],
      writing_pattern: writingPattern || 'LOW',
      score_breakdown: scoreBreakdown || {},
      ai_status: aiStatus,
      created_at: new Date().toISOString()
    };
    db.store.Analyses.push(row);
    db.persistLocal();
    return this.hydrate(row);
  }

  async findById(analysisId) {
    const id = Number(analysisId);
    if (db.isMySql()) {
      const rows = await db.query('SELECT * FROM Analyses WHERE analysis_id = ? LIMIT 1', [id]);
      return this.hydrate(rows[0] || null);
    }
    return this.hydrate(db.store.Analyses.find((a) => a.analysis_id === id) || null);
  }

  async findByResumeId(resumeId) {
    const rid = Number(resumeId);
    if (db.isMySql()) {
      const rows = await db.query('SELECT * FROM Analyses WHERE resume_id = ? ORDER BY created_at DESC LIMIT 1', [rid]);
      return this.hydrate(rows[0] || null);
    }
    const list = db.store.Analyses.filter((a) => a.resume_id === rid).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    return this.hydrate(list[0] || null);
  }

  async updateAiStatus(analysisId, aiStatus) {
    const id = Number(analysisId);
    if (db.isMySql()) {
      await db.query('UPDATE Analyses SET ai_status = ? WHERE analysis_id = ?', [aiStatus, id]);
      return this.findById(id);
    }
    const row = db.store.Analyses.find((a) => a.analysis_id === id);
    if (row) {
      row.ai_status = aiStatus;
      db.persistLocal();
    }
    return this.hydrate(row);
  }

  async saveRecommendations(analysisId, recs) {
    const aid = Number(analysisId);
    if (db.isMySql()) {
      await db.query('DELETE FROM Recommendations WHERE analysis_id = ?', [aid]);
      for (const r of recs) {
        await db.query(
          'INSERT INTO Recommendations (analysis_id, skill_id, kind, content, priority) VALUES (?, ?, ?, ?, ?)',
          [aid, r.skill_id || null, r.kind || 'WORDING', r.content, r.priority || 3]
        );
      }
      return this.getRecommendations(aid);
    }
    db.store.Recommendations = db.store.Recommendations.filter((r) => r.analysis_id !== aid);
    const now = new Date().toISOString();
    for (const r of recs) {
      db.store.Recommendations.push({
        recommendation_id: db.nextId('Recommendations'),
        analysis_id: aid,
        skill_id: r.skill_id ? Number(r.skill_id) : null,
        kind: r.kind || 'WORDING',
        content: r.content,
        priority: r.priority || 3,
        created_at: now
      });
    }
    db.persistLocal();
    return this.getRecommendations(aid);
  }

  async getRecommendations(analysisId) {
    const aid = Number(analysisId);
    if (db.isMySql()) {
      return db.query('SELECT * FROM Recommendations WHERE analysis_id = ? ORDER BY priority ASC', [aid]);
    }
    return db.store.Recommendations.filter((r) => r.analysis_id === aid).sort((a, b) => a.priority - b.priority);
  }

  async countAll() {
    if (db.isMySql()) {
      const rows = await db.query('SELECT COUNT(*) AS cnt FROM Analyses');
      return rows[0].cnt;
    }
    return db.store.Analyses.length;
  }
}

module.exports = new AnalysisRepository();
