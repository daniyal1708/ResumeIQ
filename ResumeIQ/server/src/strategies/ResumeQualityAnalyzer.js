const AnalysisStrategy = require('./AnalysisStrategy');
const { STANDARD_SECTIONS } = require('../parsers/SectionDetector');

const STRONG_VERBS = [
  'built', 'developed', 'engineered', 'designed', 'implemented', 'architected', 'created',
  'launched', 'optimized', 'reduced', 'increased', 'improved', 'automated', 'deployed',
  'led', 'spearheaded', 'integrated', 'refactored', 'tested', 'analyzed', 'delivered',
  'streamlined', 'managed', 'collaborated', 'resolved', 'accelerated'
];

const WEAK_PHRASES = [
  { pattern: /\bworked\s+on\b/i, reason: 'No action verb / weak ownership ("worked on")', prefix: 'Engineered and delivered' },
  { pattern: /\bhelped\s+(?:with|in|to)\b/i, reason: 'Vague contribution ("helped with")', prefix: 'Collaborated to build and ship' },
  { pattern: /\bresponsible\s+for\b/i, reason: 'Passive duty phrasing ("responsible for")', prefix: 'Owned and executed' },
  { pattern: /\bhandled\b/i, reason: 'Generic verb ("handled")', prefix: 'Managed and streamlined' },
  { pattern: /\bduties\s+included\b/i, reason: 'Duty list without measurable outcomes', prefix: 'Executed and improved' },
  { pattern: /\bassisted\b/i, reason: 'Weak action verb; specify deliverables', prefix: 'Contributed directly to' },
  { pattern: /\bmade\b/i, reason: 'Informal verb ("made")', prefix: 'Built' }
];

class ResumeQualityAnalyzer extends AnalysisStrategy {
  constructor() {
    super({ weights: { sections: 35, bullets: 25, metrics: 25, readability: 15 } });
  }

  analyze(parsedResume) {
    const { rawText, sections } = parsedResume;
    const lines = String(rawText || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const words = rawText.split(/\s+/).filter(Boolean);

    const detectedCount = sections.detectedSections.length;
    const sectionScore = Math.round((detectedCount / STANDARD_SECTIONS.length) * 35);

    const bulletLines = lines.filter((l) => l.length > 15 && l.length < 240);
    const strongHits = bulletLines.filter((l) => STRONG_VERBS.some((v) => new RegExp(`\\b${v}\\b`, 'i').test(l)));
    const strongRatio = bulletLines.length > 0 ? Math.min(1, strongHits.length / Math.max(4, bulletLines.length * 0.45)) : 0;
    const bulletScore = Math.round(strongRatio * 25);

    const metricLines = bulletLines.filter((l) => /(\d+%|\$\d+|\b\d+\+?\s*(?:users|students|clients|requests|ms|hrs|hours|days|projects|pages|tests|endpoints|records|times|x)\b)/i.test(l));
    const metricScore = Math.round(Math.min(1, metricLines.length / 4) * 25);

    let readabilityScore = 15;
    if (words.length < 120) readabilityScore = 6;
    else if (words.length < 220 || words.length > 1400) readabilityScore = 10;

    const qualityScore = Math.min(100, Math.max(0, sectionScore + bulletScore + metricScore + readabilityScore));

    const strengths = [];
    if (sections.detectedSections.includes('Skills')) strengths.push('Clear skills section detected');
    if (sections.detectedSections.includes('Projects')) strengths.push('Projects listed with technical context');
    if (sections.detectedSections.includes('Experience')) strengths.push('Work or internship experience included');
    if (sections.detectedSections.includes('Education')) strengths.push('Academic background clearly structured');
    if (metricLines.length >= 2) strengths.push(`Quantified impact in ${metricLines.length} bullet points`);
    if (strongHits.length >= 3) strengths.push('Uses strong action verbs across descriptions');
    if (/\b(20\d{2})\b/.test(rawText)) strengths.push('Consistent date formatting present');

    const weaknesses = [];
    for (const line of bulletLines) {
      if (weaknesses.length >= 4) break;
      const clean = line.replace(/^[•\-*▪]\s*/, '');
      if (clean.length < 12) continue;

      const matchedWeak = WEAK_PHRASES.find((wp) => wp.pattern.test(clean));
      const hasMetric = /\d+/.test(clean);
      const hasStrongVerb = STRONG_VERBS.some((v) => new RegExp(`^${v}\\b`, 'i').test(clean));

      if (matchedWeak) {
        const rewritten = clean.replace(matchedWeak.pattern, matchedWeak.prefix);
        const suggested = hasMetric
          ? rewritten
          : `${rewritten.replace(/\.$/, '')}. Add a measurable result only if you can verify it.`;
        weaknesses.push({
          original: clean,
          suggested,
          reason: hasMetric ? matchedWeak.reason : `${matchedWeak.reason} / no measurable result`
        });
      } else if (!hasStrongVerb && !hasMetric && clean.split(/\s+/).length <= 12 && !/^(email|phone|github|linkedin|http)/i.test(clean)) {
        weaknesses.push({
          original: clean,
          suggested: `Clarify the action and add a verified outcome if available: ${clean}`,
          reason: 'No action verb / no measurable result'
        });
      }
    }

    this.reasons = [
      `Section completeness: ${sectionScore}/35 (${detectedCount}/${STANDARD_SECTIONS.length} standard sections)`,
      `Bullet clarity & action verbs: ${bulletScore}/25 (${strongHits.length} action-driven lines)`,
      `Measurable achievements: ${metricScore}/25 (${metricLines.length} quantified statements)`,
      `Readability & conciseness: ${readabilityScore}/15 (${words.length} words)`
    ];

    return {
      qualityScore,
      strengths,
      weaknesses,
      missingSections: sections.missingSections,
      breakdown: {
        sections: { score: sectionScore, max: 35 },
        bullets: { score: bulletScore, max: 25 },
        metrics: { score: metricScore, max: 25 },
        readability: { score: readabilityScore, max: 15 }
      },
      reasons: this.reasons
    };
  }
}

module.exports = ResumeQualityAnalyzer;
