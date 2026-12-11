const skillRepository = require('../repositories/SkillRepository');
const userRepository = require('../repositories/UserRepository');
const resumeRepository = require('../repositories/ResumeRepository');
const analysisRepository = require('../repositories/AnalysisRepository');
const jobRepository = require('../repositories/JobRepository');
const matchingService = require('./MatchingService');
const NotFoundError = require('../errors/NotFoundError');
const BusinessRuleError = require('../errors/BusinessRuleError');
const ValidationError = require('../errors/ValidationError');

class AdminService {
  async listJobs() {
    return jobRepository.list();
  }

  async saveJob(jobId, adminId, payload = {}) {
    const fieldErrors = {};
    const title = String(payload.title || '').trim();
    const company = String(payload.company || '').trim();
    const description = String(payload.description || '').trim();
    const skills = Array.isArray(payload.skills) ? payload.skills : [];
    const minExperience = Number(payload.minExperience);
    const status = payload.status || 'OPEN';

    if (!title) fieldErrors.title = 'Job title is required.';
    if (!company) fieldErrors.company = 'Company is required.';
    if (!description) fieldErrors.description = 'Job description is required.';
    if (!skills.length) fieldErrors.skills = 'Add at least one required or optional skill.';
    if (!Number.isFinite(minExperience) || minExperience < 0) fieldErrors.minExperience = 'Experience must be zero or more years.';
    if (!['OPEN', 'CLOSED'].includes(status)) fieldErrors.status = 'Choose Open or Closed.';
    if (Object.keys(fieldErrors).length) throw new ValidationError('Please fix the highlighted job errors.', fieldErrors);

    const skillCatalog = new Map((await skillRepository.listAll()).map((skill) => [Number(skill.skill_id), skill]));
    const normalizedSkills = skills.map((skill) => ({
      skill_id: Number(skill.skill_id),
      is_mandatory: Boolean(skill.is_mandatory)
    }));
    if (normalizedSkills.some((skill) => !skillCatalog.has(skill.skill_id))) {
      throw new ValidationError('One or more selected skills are no longer available.', {
        skills: 'Refresh the skill catalogue and choose valid skills.'
      });
    }

    let existing = null;
    if (jobId) {
      existing = await jobRepository.findById(jobId);
      if (!existing) throw new NotFoundError('Job listing not found.');
    }

    const job = jobId
      ? await jobRepository.update(jobId, { title, company, category: payload.category, description, minExperience, status, skills: normalizedSkills })
      : await jobRepository.create({ createdBy: adminId, title, company, category: payload.category, description, minExperience, status, skills: normalizedSkills });

    if (!job) throw new NotFoundError('Job listing not found.');
    if (job.status === 'OPEN') await matchingService.recomputeForJobAndNotify(job, !existing);
    return job;
  }

  async deleteJob(jobId) {
    const job = await jobRepository.findById(jobId);
    if (!job) throw new NotFoundError('Job listing not found.');
    await jobRepository.deleteById(jobId);
  }

  async listUsers() {
    return userRepository.listAll();
  }

  async setUserActiveStatus(userId, adminId, isActive) {
    if (Number(userId) === Number(adminId)) throw new BusinessRuleError('Administrators cannot deactivate their own account.');
    const user = await userRepository.findById(userId);
    if (!user) throw new NotFoundError('User not found.');
    const updated = await userRepository.setActiveStatus(userId, isActive);
    const { password_hash, ...safe } = updated;
    return safe;
  }

  async unlockUser(userId) {
    const user = await userRepository.findById(userId);
    if (!user) throw new NotFoundError('User not found.');
    await userRepository.updateLoginAttempt(userId, 0, null);
    const updated = await userRepository.findById(userId);
    const { password_hash, ...safe } = updated;
    return safe;
  }

  async getActivityMetrics() {
    const [totalUsers, totalResumes, totalAnalyses, skills] = await Promise.all([
      userRepository.countAll(), resumeRepository.countAll(), analysisRepository.countAll(), skillRepository.listAll()
    ]);
    return {
      totalUsers, totalResumes, totalAnalyses,
      totalSkillsCount: skills.length
    };
  }
}

module.exports = new AdminService();
