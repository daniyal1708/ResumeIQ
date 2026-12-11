const jobRepository = require('../repositories/JobRepository');
const jobMatchRepository = require('../repositories/JobMatchRepository');
const resumeRepository = require('../repositories/ResumeRepository');
const userRepository = require('../repositories/UserRepository');
const notificationRepository = require('../repositories/NotificationRepository');
const JobMatchAnalyzer = require('../strategies/JobMatchAnalyzer');
const SkillGapAnalyzer = require('../strategies/SkillGapAnalyzer');
const { detectSections } = require('../parsers/SectionDetector');
const AIService = require('./AIService');
const NotFoundError = require('../errors/NotFoundError');
const BusinessRuleError = require('../errors/BusinessRuleError');

class MatchingService {
  constructor() {
    this.matchAnalyzer = new JobMatchAnalyzer();
    this.skillGapAnalyzer = new SkillGapAnalyzer();
  }

  async computeMatchesForResume(resumeRow, resumeSkills = null) {
    const skills = resumeSkills || (await resumeRepository.getResumeSkills(resumeRow.resume_id));
    const sections = detectSections(resumeRow.raw_text);
    const openJobs = await jobRepository.list({ status: 'OPEN' });

    const results = [];
    for (const job of openJobs) {
      const match = this.matchAnalyzer.analyze({ skills, estimatedYears: sections.estimatedYears }, job);
      const saved = await jobMatchRepository.upsert({
        resumeId: resumeRow.resume_id,
        jobId: job.job_id,
        compatibilityScore: match.compatibilityScore,
        matchedSkills: match.matchedSkills,
        partialSkills: match.partialSkills,
        missingSkills: match.missingSkills,
        explanation: match.explanation
      });
      results.push({ ...saved, title: job.title, company: job.company, category: job.category, min_experience: job.min_experience });
    }

    return results.sort((a, b) => b.compatibility_score - a.compatibility_score);
  }

  async recomputeForJobAndNotify(job, isNewOrUpdated = true) {
    if (job.status !== 'OPEN') return;

    const seekers = await userRepository.listActiveJobSeekers();
    for (const seeker of seekers) {
      const latestResume = await resumeRepository.findLatestByUser(seeker.user_id);
      if (!latestResume) continue;

      const skills = await resumeRepository.getResumeSkills(latestResume.resume_id);
      const sections = detectSections(latestResume.raw_text);
      const match = this.matchAnalyzer.analyze({ skills, estimatedYears: sections.estimatedYears }, job);

      await jobMatchRepository.upsert({
        resumeId: latestResume.resume_id,
        jobId: job.job_id,
        compatibilityScore: match.compatibilityScore,
        matchedSkills: match.matchedSkills,
        partialSkills: match.partialSkills,
        missingSkills: match.missingSkills,
        explanation: match.explanation
      });

      // FR-24: notify if match >= 70%
      if (isNewOrUpdated && match.compatibilityScore >= 70) {
        await notificationRepository.create({
          userId: seeker.user_id,
          jobId: job.job_id,
          message: `New job: ${job.title} at ${job.company} (match ${Math.round(match.compatibilityScore)}%)`
        });
      }
    }
  }

  async getTopMatchesForUser(userId, limit = 5) {
    const latestResume = await resumeRepository.findLatestByUser(userId);
    if (!latestResume) {
      return { resume: null, matches: [], totalOpenJobs: (await jobRepository.list({ status: 'OPEN' })).length };
    }

    let matches = await jobMatchRepository.listByResume(latestResume.resume_id);
    if (matches.length === 0) {
      matches = await this.computeMatchesForResume(latestResume);
    }

    return {
      resume: { resume_id: latestResume.resume_id, version_no: latestResume.version_no, original_filename: latestResume.original_filename },
      matches: matches.slice(0, limit),
      allMatches: matches
    };
  }

  async compareResumeWithJob(userId, jobId) {
    const job = await jobRepository.findById(jobId);
    if (!job) throw new NotFoundError('Job listing not found.');
    if (job.status !== 'OPEN') throw new BusinessRuleError('Cannot compare against a closed or draft job listing.');

    const latestResume = await resumeRepository.findLatestByUser(userId);
    if (!latestResume) throw new BusinessRuleError('Please upload a resume first to compare against jobs.');

    const skills = await resumeRepository.getResumeSkills(latestResume.resume_id);
    const sections = detectSections(latestResume.raw_text);
    const match = this.matchAnalyzer.analyze({ skills, estimatedYears: sections.estimatedYears }, job);

    const saved = await jobMatchRepository.upsert({
      resumeId: latestResume.resume_id,
      jobId: job.job_id,
      compatibilityScore: match.compatibilityScore,
      matchedSkills: match.matchedSkills,
      partialSkills: match.partialSkills,
      missingSkills: match.missingSkills,
      explanation: match.explanation
    });

    const aiAdvice = await AIService.generateMatchAdvice({
      jobTitle: job.title,
      company: job.company,
      matchedSkills: match.matchedSkills.map((s) => s.name),
      missingSkills: match.missingSkills.map((s) => s.name),
      compatibilityScore: match.compatibilityScore
    });

    return {
      ...saved,
      job,
      breakdown: match.breakdown,
      aiAdvice
    };
  }

  async getSkillGapReport(userId) {
    const latestResume = await resumeRepository.findLatestByUser(userId);
    const openJobs = await jobRepository.list({ status: 'OPEN' });

    if (!latestResume) {
      const gap = this.skillGapAnalyzer.analyze([], openJobs);
      return { hasResume: false, ...gap };
    }

    const resumeSkills = await resumeRepository.getResumeSkills(latestResume.resume_id);
    const gap = this.skillGapAnalyzer.analyze(resumeSkills, openJobs);
    return {
      hasResume: true,
      resumeVersion: latestResume.version_no,
      ...gap
    };
  }
}

module.exports = new MatchingService();
