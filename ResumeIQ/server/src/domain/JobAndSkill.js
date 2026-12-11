class Job {
  constructor(row, skills = []) {
    this.jobId = row.job_id;
    this.createdBy = row.created_by;
    this.title = row.title;
    this.company = row.company;
    this.category = row.category;
    this.description = row.description;
    this.minExperience = Number(row.min_experience) || 0;
    this.status = row.status || 'OPEN';
    this.skills = skills;
    this.createdAt = row.created_at;
    this.updatedAt = row.updated_at;
  }

  getMandatory() {
    return this.skills.filter((s) => Boolean(s.is_mandatory));
  }

  getOptional() {
    return this.skills.filter((s) => !s.is_mandatory);
  }

  close() {
    this.status = 'CLOSED';
  }
}

class Skill {
  constructor(row) {
    this.skillId = row.skill_id;
    this.name = row.name;
    this.normalizedName = row.normalized_name || Skill.normalize(row.name);
    this.family = row.family || 'OTHER';
  }

  static normalize(name) {
    return String(name || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9+]+/g, '-')
      .replace(/^-|-$/g, '');
  }
}

module.exports = { Job, Skill };
