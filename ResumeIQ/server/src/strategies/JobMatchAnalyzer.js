const AnalysisStrategy = require('./AnalysisStrategy');

class JobMatchAnalyzer extends AnalysisStrategy {
  constructor() {
    super({ weights: { mandatory: 0.6, optional: 0.2, experience: 0.2 } });
  }

  /**
   * Compatibility = 60% mandatory-skill coverage + 20% optional-skill coverage + 20% experience fit (FR-20)
   */
  analyze(resumeContext, job) {
    const resumeSkills = resumeContext.skills || [];
    const estimatedYears = Number(resumeContext.estimatedYears) || 0;
    const resumeSkillMap = new Map(resumeSkills.map((s) => [s.normalized_name, s]));

    const jobSkills = job.skills || [];
    const mandatory = jobSkills.filter((s) => Boolean(s.is_mandatory));
    const optional = jobSkills.filter((s) => !s.is_mandatory);

    const matchedSkills = [];
    const partialSkills = [];
    const missingSkills = [];

    const scoreSkillList = (list) => {
      if (list.length === 0) return 1.0;
      let points = 0;
      for (const req of list) {
        const hit = resumeSkillMap.get(req.normalized_name);
        if (hit) {
          if (hit.proficiency === 'EXISTING') {
            points += 1.0;
            matchedSkills.push({ skill_id: req.skill_id, name: req.name, normalized_name: req.normalized_name, is_mandatory: Boolean(req.is_mandatory) });
          } else {
            // PARTIAL or UNVERIFIED counts 0.5
            points += 0.5;
            partialSkills.push({ skill_id: req.skill_id, name: req.name, normalized_name: req.normalized_name, is_mandatory: Boolean(req.is_mandatory) });
          }
        } else {
          missingSkills.push({ skill_id: req.skill_id, name: req.name, normalized_name: req.normalized_name, is_mandatory: Boolean(req.is_mandatory) });
        }
      }
      return points / list.length;
    };

    const mandatoryCoverage = scoreSkillList(mandatory);
    const optionalCoverage = scoreSkillList(optional);

    // Experience fit (0..1)
    const minExp = Number(job.min_experience) || 0;
    let experienceFit = 1.0;
    if (minExp > 0) {
      experienceFit = Math.min(1.0, estimatedYears / minExp);
    }

    const rawScore =
      0.6 * mandatoryCoverage +
      0.2 * optionalCoverage +
      0.2 * experienceFit;

    const compatibilityScore = Math.round(rawScore * 1000) / 10; // 0.0 to 100.0

    const explanation =
      `Mandatory skills: ${Math.round(mandatoryCoverage * 100)}% (${mandatory.length} required) • ` +
      `Optional skills: ${Math.round(optionalCoverage * 100)}% (${optional.length} preferred) • ` +
      `Experience fit: ${Math.round(experienceFit * 100)}% (est. ${estimatedYears} yrs vs ${minExp} yrs min).`;

    this.reasons = [explanation];

    return {
      compatibilityScore,
      matchedSkills,
      partialSkills,
      missingSkills,
      explanation,
      breakdown: {
        mandatoryCoverage: Math.round(mandatoryCoverage * 100),
        optionalCoverage: Math.round(optionalCoverage * 100),
        experienceFit: Math.round(experienceFit * 100)
      }
    };
  }
}

module.exports = JobMatchAnalyzer;
