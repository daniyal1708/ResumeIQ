const AnalysisStrategy = require('./AnalysisStrategy');

class ATSChecklistAnalyzer extends AnalysisStrategy {
  analyze(parsedResume) {
    const { rawText, sections, pageCount } = parsedResume;
    const contact = sections.contact || {};

    const hasStandardHeadings = sections.detectedSections.length >= 3;
    const hasContact = Boolean(contact.hasEmail && (contact.hasPhone || contact.hasLinks));
    // Heuristic: excessive tab/pipe characters often indicate multi-column tables that confuse legacy ATS parsers
    const pipeOrTabCount = (rawText.match(/[|\t]/g) || []).length;
    const hasNoComplexTables = pipeOrTabCount < 15;
    const hasReadableLength = rawText.trim().length >= 300 && (pageCount || 1) <= 3;

    let score = 0;
    const reasons = [];

    if (hasStandardHeadings) {
      score += 35;
      reasons.push('Standard section headings detected');
    } else {
      score += Math.round((sections.detectedSections.length / 3) * 20);
      reasons.push('Missing several standard ATS headings');
    }

    if (contact.hasEmail && contact.hasPhone) {
      score += 25;
      reasons.push('Email and phone contact info found');
    } else if (contact.hasEmail || contact.hasPhone) {
      score += 15;
      reasons.push('Partial contact info (add both email and phone)');
    } else {
      reasons.push('Missing clear email/phone contact header');
    }

    if (hasNoComplexTables) {
      score += 20;
      reasons.push('Clean single-stream text (no complex table markers)');
    } else {
      score += 5;
      reasons.push('Detected table/column delimiters that may scramble ATS parsing');
    }

    if (hasReadableLength) {
      score += 20;
      reasons.push('File readability and page length within ATS sweet spot');
    } else {
      score += 10;
      reasons.push('Resume length outside ideal 1-2 page ATS range');
    }

    this.reasons = reasons;

    return {
      atsScore: Math.min(100, Math.max(0, score)),
      checklist: {
        headings: hasStandardHeadings,
        contact: hasContact,
        noTables: hasNoComplexTables,
        readable: hasReadableLength
      },
      reasons
    };
  }
}

module.exports = ATSChecklistAnalyzer;
