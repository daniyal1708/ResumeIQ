class AnalysisStrategy {
  constructor(config = {}) {
    if (new.target === AnalysisStrategy) {
      throw new Error('AnalysisStrategy is an abstract class and cannot be instantiated directly.');
    }
    this.config = config;
    this.reasons = [];
  }

  analyze(_resume, _job = null) {
    throw new Error('analyze() must be implemented by subclass.');
  }

  explain() {
    return this.reasons;
  }
}

module.exports = AnalysisStrategy;
