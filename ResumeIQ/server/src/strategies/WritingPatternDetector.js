const AnalysisStrategy = require('./AnalysisStrategy');

class WritingPatternDetector extends AnalysisStrategy {
  analyze(parsedResume) {
    const text = String(parsedResume.rawText || '');
    const sentences = text.split(/[.!?\n]+/).map((s) => s.trim()).filter((s) => s.split(/\s+/).length >= 5);

    if (sentences.length < 4) {
      return {
        writingPattern: 'LOW',
        disclaimer: 'Experimental. Not proof of AI authorship.',
        reasons: ['Insufficient sentence count for statistical variance check']
      };
    }

    const lengths = sentences.map((s) => s.split(/\s+/).length);
    const avg = lengths.reduce((a, b) => a + b, 0) / lengths.length;
    const variance = lengths.reduce((sum, len) => sum + Math.pow(len - avg, 2), 0) / lengths.length;
    const stdDev = Math.sqrt(variance);

    const clichéBuzzwords = (text.match(/\b(leveraged|synergized|spearheaded|orchestrated|cutting-edge|state-of-the-art|dynamic|passionate|results-driven|detail-oriented)\b/gi) || []).length;

    let indicator = 'LOW';
    if (clichéBuzzwords >= 5 || (stdDev < 3.2 && sentences.length >= 8)) {
      indicator = 'HIGH';
    } else if (clichéBuzzwords >= 2 || stdDev < 5.0) {
      indicator = 'MEDIUM';
    }

    this.reasons = [
      `Sentence length std-dev: ${stdDev.toFixed(1)} words`,
      `Template/buzzword density: ${clichéBuzzwords} occurrences`
    ];

    return {
      writingPattern: indicator,
      disclaimer: 'Experimental. Not proof of AI authorship.',
      reasons: this.reasons
    };
  }
}

module.exports = WritingPatternDetector;
