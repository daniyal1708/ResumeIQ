const test = require('node:test');
const assert = require('node:assert/strict');
const ResumeQualityAnalyzer = require('../src/strategies/ResumeQualityAnalyzer');

test('resume wording suggestions never invent outcome metrics', () => {
  const analyzer = new ResumeQualityAnalyzer();
  const result = analyzer.analyze({
    rawText: 'Worked on client onboarding processes.\nCoordinated cross-team project reviews.',
    sections: { detectedSections: [], missingSections: [], estimatedYears: 0 }
  });
  const suggestions = result.weaknesses.map((item) => item.suggested).join('\n');

  assert.match(suggestions, /Add a measurable result only if you can verify it/);
  assert.doesNotMatch(suggestions, /\b25%|\b100\+/);
});
