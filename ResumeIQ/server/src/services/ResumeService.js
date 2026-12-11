const fs = require('fs');
const path = require('path');
const env = require('../config/env');
const resumeRepository = require('../repositories/ResumeRepository');
const skillRepository = require('../repositories/SkillRepository');
const analysisRepository = require('../repositories/AnalysisRepository');
const userRepository = require('../repositories/UserRepository');
const PdfResumeParser = require('../parsers/PdfResumeParser');
const DocxResumeParser = require('../parsers/DocxResumeParser');
const ResumeQualityAnalyzer = require('../strategies/ResumeQualityAnalyzer');
const ATSChecklistAnalyzer = require('../strategies/ATSChecklistAnalyzer');
const WritingPatternDetector = require('../strategies/WritingPatternDetector');
const AIService = require('./AIService');
const atsDocumentService = require('./AtsDocumentService');
const reportGenerator = require('./ReportGenerator');
const FileError = require('../errors/FileError');
const NotFoundError = require('../errors/NotFoundError');
const AuthorizationError = require('../errors/AuthorizationError');
const ValidationError = require('../errors/ValidationError');

class ResumeService {
  constructor() {
    this.qualityAnalyzer = new ResumeQualityAnalyzer();
    this.atsAnalyzer = new ATSChecklistAnalyzer();
    this.writingDetector = new WritingPatternDetector();
    this.careerRecommendationCache = new Map();
  }

  async convertDocument(file) {
    if (!file) throw new FileError('Please select a PDF or DOCX document.', 400);
    const parser = this.getParser(file.mimetype, file.originalname);
    const catalogSkills = await skillRepository.listAll();
    const parsed = await parser.parse(file.buffer, catalogSkills);
    return { text: String(parsed.rawText || '').trim(), originalFilename: file.originalname };
  }

  async exportConvertedDocument({ text, format, outputFormat } = {}) {
    if (typeof text !== 'string' || !text.trim()) {
      throw new ValidationError('Add document text before exporting.');
    }
    if (text.length > 30000) throw new ValidationError('Document text must be 30,000 characters or fewer.');
    const normalizedFormat = String(format || '').toLowerCase();
    const normalizedOutput = String(outputFormat || '').toLowerCase();
    if (!['resume', 'cv'].includes(normalizedFormat)) {
      throw new ValidationError('Choose Resume or CV as the document format.');
    }
    if (!['docx', 'pdf'].includes(normalizedOutput)) {
      throw new ValidationError('Choose DOCX or PDF as the export file type.');
    }

    const title = normalizedFormat === 'cv' ? 'CURRICULUM VITAE' : 'RESUME';
    const buffer = normalizedOutput === 'docx'
      ? await atsDocumentService.toPlainTextDocx({ text, title })
      : await atsDocumentService.toPlainTextPdf({ text, title });
    return {
      buffer,
      filename: `ResumeIQ_${normalizedFormat === 'cv' ? 'CV' : 'Resume'}.${normalizedOutput}`,
      mimeType: normalizedOutput === 'docx'
        ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        : 'application/pdf'
    };
  }

  getParser(mimeType, originalName) {
    const ext = path.extname(originalName || '').toLowerCase();
    if (mimeType === 'application/pdf' || ext === '.pdf') return new PdfResumeParser();
    if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || ext === '.docx') {
      return new DocxResumeParser();
    }
    throw new FileError('Only PDF and DOCX files up to 5 MB are allowed.', 415);
  }

  async uploadAndAnalyze(userId, file, targetRole = '') {
    if (!file) throw new FileError('Please select a PDF or DOCX resume file to upload.', 400);

    const parser = this.getParser(file.mimetype, file.originalname);
    const catalogSkills = await skillRepository.listAll();
    const parsed = await parser.parse(file.buffer, catalogSkills);

    if (!fs.existsSync(env.UPLOAD_DIR)) fs.mkdirSync(env.UPLOAD_DIR, { recursive: true });

    const versionNo = await resumeRepository.getNextVersionNo(userId);
    const safeName = `${userId}_v${versionNo}_${Date.now()}_${file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const filePath = path.join(env.UPLOAD_DIR, safeName);
    fs.writeFileSync(filePath, file.buffer);

    const resume = await resumeRepository.create({
      userId, versionNo, originalFilename: file.originalname, mimeType: file.mimetype, filePath, rawText: parsed.rawText
    });

    await resumeRepository.saveResumeSkills(resume.resume_id, parsed.skills);

    const quality = this.qualityAnalyzer.analyze(parsed);
    const ats = this.atsAnalyzer.analyze(parsed);
    const writing = this.writingDetector.analyze(parsed);

    const scoreBreakdown = {
      quality: quality.breakdown, qualityReasons: quality.reasons,
      atsChecklist: ats.checklist, atsReasons: ats.reasons,
      writingReasons: writing.reasons, detectedSections: parsed.sections.detectedSections,
      estimatedYears: parsed.sections.estimatedYears, targetRole: String(targetRole || '').trim().slice(0, 100)
    };

    const analysis = await analysisRepository.create({
      resumeId: resume.resume_id, qualityScore: quality.qualityScore, atsScore: ats.atsScore,
      strengths: quality.strengths, weaknesses: quality.weaknesses, missingSections: quality.missingSections,
      writingPattern: writing.writingPattern, scoreBreakdown, aiStatus: 'NOT_REQUESTED'
    });

    const aiResult = await AIService.generateResumeSuggestions({
      rawText: parsed.rawText,
      analysis,
      skills: parsed.skills,
      targetRole: scoreBreakdown.targetRole
    });
    await analysisRepository.updateAiStatus(analysis.analysis_id, aiResult.aiStatus);
    const recommendations = await analysisRepository.saveRecommendations(analysis.analysis_id, aiResult.suggestions);

    const updatedAnalysis = await analysisRepository.findById(analysis.analysis_id);
    return {
      resume: { resume_id: resume.resume_id, version_no: resume.version_no, original_filename: resume.original_filename, uploaded_at: resume.uploaded_at },
      analysis: updatedAnalysis, skills: parsed.skills, recommendations, aiMessage: aiResult.message
    };
  }

  async listUserResumes(userId) {
    return resumeRepository.listByUser(userId);
  }

  async getOwnedResume(resumeId, requesterId) {
    const resume = await resumeRepository.findById(resumeId);
    if (!resume) throw new NotFoundError('Resume not found.');
    if (Number(resume.user_id) !== Number(requesterId)) {
      throw new AuthorizationError('You do not have permission to access another user\'s resume.');
    }
    return resume;
  }

  async getAnalysisDetails(analysisId, requesterId) {
    const analysis = await analysisRepository.findById(analysisId);
    if (!analysis) throw new NotFoundError('Analysis not found.');
    const resume = await this.getOwnedResume(analysis.resume_id, requesterId);
    const skills = await resumeRepository.getResumeSkills(resume.resume_id);
    const recommendations = await analysisRepository.getRecommendations(analysis.analysis_id);
    return {
      analysis,
      resume: { resume_id: resume.resume_id, version_no: resume.version_no, original_filename: resume.original_filename, uploaded_at: resume.uploaded_at },
      skills, recommendations, resumeText: String(resume.raw_text || '').slice(0, 24000),
      aiMessage: analysis.ai_status === 'UNAVAILABLE'
        ? 'AI providers are not configured or could not be reached; these are general resume tips.'
        : null
    };
  }

  async getLatestAnalysisForUser(userId) {
    const latest = await resumeRepository.findLatestByUser(userId);
    if (!latest) return null;
    const analysis = await analysisRepository.findByResumeId(latest.resume_id);
    if (!analysis) return null;
    return this.getAnalysisDetails(analysis.analysis_id, userId);
  }

  async getCareerRecommendations(userId) {
    const resume = await resumeRepository.findLatestByUser(userId);
    if (!resume) {
      return {
        hasResume: false,
        aiStatus: 'NOT_AVAILABLE',
        source: null,
        message: 'Upload a resume to get role recommendations based on your experience.',
        recommendations: []
      };
    }

    const cacheEntry = this.careerRecommendationCache.get(resume.resume_id);
    if (cacheEntry && Date.now() - cacheEntry.createdAt < 30 * 60 * 1000) {
      return {
        hasResume: true,
        resumeVersion: resume.version_no,
        ...cacheEntry.result
      };
    }

    const skills = await resumeRepository.getResumeSkills(resume.resume_id);
    const latestAnalysis = await analysisRepository.findByResumeId(resume.resume_id);
    const targetRole = latestAnalysis?.score_breakdown?.targetRole || '';
    const result = await AIService.generateCareerRecommendations({ rawText: resume.raw_text, skills, targetRole });
    if (this.careerRecommendationCache.size >= 200) {
      this.careerRecommendationCache.delete(this.careerRecommendationCache.keys().next().value);
    }
    this.careerRecommendationCache.set(resume.resume_id, { createdAt: Date.now(), result });
    return {
      hasResume: true,
      resumeVersion: resume.version_no,
      ...result
    };
  }

  async tailorForJobDescription(userId, { jobDescription, targetRole = '' } = {}) {
    const description = String(jobDescription || '').trim();
    if (description.length < 20) {
      throw new ValidationError('Paste a job description with at least 20 characters.');
    }
    if (description.length > 20000) {
      throw new ValidationError('Job descriptions must be 20,000 characters or fewer.');
    }

    const resume = await resumeRepository.findLatestByUser(userId);
    if (!resume) throw new ValidationError('Upload a resume before tailoring it to a job description.');

    const skills = await resumeRepository.getResumeSkills(resume.resume_id);
    const catalog = await skillRepository.listAll();
    const normalized = (value) => String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const includesTerm = (text, term) => {
      const content = ` ${normalized(text)} `;
      const keyword = normalized(term);
      return keyword && content.includes(` ${keyword} `);
    };
    const requiredSkills = catalog.filter((skill) =>
      includesTerm(description, skill.name) || includesTerm(description, skill.normalized_name)
    );
    const tailoring = await AIService.generateJobTailoring({
      rawText: resume.raw_text,
      jobDescription: description,
      skills,
      targetRole
    });

    let tailoredText = String(resume.raw_text || '');
    for (const suggestion of tailoring.suggestions) {
      const sourceIndex = tailoredText.toLowerCase().indexOf(suggestion.sourceText.toLowerCase());
      if (sourceIndex >= 0) {
        tailoredText = `${tailoredText.slice(0, sourceIndex)}${suggestion.rewrite}${tailoredText.slice(sourceIndex + suggestion.sourceText.length)}`;
      }
    }

    const resumeSkillNames = new Set(skills.map((skill) => String(skill.normalized_name || skill.name).toLowerCase()));
    const matchedKeywords = (text, useDetectedSkills) => requiredSkills
      .filter((skill) => (useDetectedSkills && resumeSkillNames.has(String(skill.normalized_name || skill.name).toLowerCase()))
        || includesTerm(text, skill.name)
        || includesTerm(text, skill.normalized_name))
      .map((skill) => skill.name);
    const beforeMatched = matchedKeywords(resume.raw_text, true);
    const afterMatched = matchedKeywords(tailoredText, true);
    const alignment = (matches) => requiredSkills.length
      ? Math.round((matches.length / requiredSkills.length) * 100)
      : null;

    return {
      resumeVersion: resume.version_no,
      targetRole: String(targetRole || '').trim().slice(0, 120),
      requiredKeywords: requiredSkills.map((skill) => skill.name),
      before: { alignmentScore: alignment(beforeMatched), matchedKeywords: beforeMatched },
      after: { alignmentScore: alignment(afterMatched), matchedKeywords: afterMatched },
      missingKeywords: requiredSkills.filter((skill) => !afterMatched.includes(skill.name)).map((skill) => skill.name),
      suggestions: tailoring.suggestions,
      aiStatus: 'COMPLETED',
      source: tailoring.source,
      disclaimer: 'Keyword alignment is an estimate based on detected skills and proposed wording, not a hiring or selection probability.'
    };
  }

  async regenerateAiSuggestions(analysisId, requesterId) {
    const details = await this.getAnalysisDetails(analysisId, requesterId);
    const resume = await resumeRepository.findById(details.resume.resume_id);
    const aiResult = await AIService.generateResumeSuggestions({
      rawText: resume.raw_text,
      analysis: details.analysis,
      skills: details.skills,
      targetRole: details.analysis?.score_breakdown?.targetRole || ''
    });
    await analysisRepository.updateAiStatus(analysisId, aiResult.aiStatus);
    const recommendations = await analysisRepository.saveRecommendations(analysisId, aiResult.suggestions);
    return { aiStatus: aiResult.aiStatus, aiMessage: aiResult.message, recommendations };
  }

  async generateAtsRebuild(analysisId, requesterId) {
    const details = await this.getAnalysisDetails(analysisId, requesterId);
    const resume = await resumeRepository.findById(details.resume.resume_id);
    if (!resume) throw new NotFoundError('Resume not found.');
    return AIService.generateAtsRebuild({
      rawText: resume.raw_text,
      skills: details.skills,
      targetRole: details.analysis?.score_breakdown?.targetRole || ''
    });
  }

  async exportAtsResume(analysisId, requesterId, format, atsResume) {
    const details = await this.getAnalysisDetails(analysisId, requesterId);
    const normalizedFormat = String(format || '').toLowerCase();
    if (!['docx', 'pdf'].includes(normalizedFormat)) {
      throw new ValidationError('Choose DOCX or PDF for the ATS resume export.');
    }
    const buffer = normalizedFormat === 'docx'
      ? await atsDocumentService.toDocx(atsResume)
      : await atsDocumentService.toPdf(atsResume);
    const extension = normalizedFormat;
    const mimeType = normalizedFormat === 'docx'
      ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      : 'application/pdf';
    return {
      buffer,
      filename: `ResumeIQ_ATS_Resume_v${details.resume.version_no}.${extension}`,
      mimeType
    };
  }

  async deleteResume(resumeId, requesterId) {
    const resume = await this.getOwnedResume(resumeId, requesterId);
    if (resume.file_path && fs.existsSync(resume.file_path)) {
      try { fs.unlinkSync(resume.file_path); } catch (_) {}
    }
    await resumeRepository.deleteById(resumeId);
  }

  async compareResumes(resumeId1, resumeId2, requesterId) {
    const r1 = await this.getOwnedResume(resumeId1, requesterId);
    const r2 = await this.getOwnedResume(resumeId2, requesterId);
    const a1 = await analysisRepository.findByResumeId(r1.resume_id);
    const a2 = await analysisRepository.findByResumeId(r2.resume_id);
    if (!a1 || !a2) throw new ValidationError('Both resume versions must have completed analyses to compare.');
    const s1 = await resumeRepository.getResumeSkills(r1.resume_id);
    const s2 = await resumeRepository.getResumeSkills(r2.resume_id);
    const s1Names = new Set(s1.map((s) => s.name));
    const s2Names = new Set(s2.map((s) => s.name));
    return {
      base: { version_no: r1.version_no, original_filename: r1.original_filename, quality_score: a1.quality_score, ats_score: a1.ats_score, missing_sections: a1.missing_sections, skillsCount: s1.length },
      target: { version_no: r2.version_no, original_filename: r2.original_filename, quality_score: a2.quality_score, ats_score: a2.ats_score, missing_sections: a2.missing_sections, skillsCount: s2.length },
      delta: {
        quality_score: Math.round((a2.quality_score - a1.quality_score) * 10) / 10,
        ats_score: Math.round((a2.ats_score - a1.ats_score) * 10) / 10,
        addedSkills: [...s2Names].filter((n) => !s1Names.has(n)),
        removedSkills: [...s1Names].filter((n) => !s2Names.has(n))
      }
    };
  }

  async generatePdfReport(analysisId, requesterId) {
    const details = await this.getAnalysisDetails(analysisId, requesterId);
    const user = await userRepository.findById(requesterId);
    const careerGuidance = await this.getCareerRecommendations(requesterId);
    const buffer = await reportGenerator.toPdf({
      user, resume: details.resume, analysis: details.analysis,
      recommendations: details.recommendations,
      careerRecommendations: careerGuidance.recommendations || []
    });
    return { filename: `ResumeIQ_Report_v${details.resume.version_no}.pdf`, buffer };
  }
}

module.exports = new ResumeService();
