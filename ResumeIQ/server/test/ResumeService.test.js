const test = require('node:test');
const assert = require('node:assert/strict');
const AuthorizationError = require('../src/errors/AuthorizationError');
const resumeService = require('../src/services/ResumeService');

test('ATS rebuild and exports require analysis ownership before processing', async () => {
  const originalGetAnalysisDetails = resumeService.getAnalysisDetails;
  let ownershipChecks = 0;
  resumeService.getAnalysisDetails = async () => {
    ownershipChecks += 1;
    throw new AuthorizationError('You do not have permission to access another user\'s resume.');
  };

  try {
    await assert.rejects(resumeService.generateAtsRebuild(5, 12), AuthorizationError);
    await assert.rejects(
      resumeService.exportAtsResume(5, 12, 'pdf', { contact: { name: 'Test' } }),
      AuthorizationError
    );
    assert.equal(ownershipChecks, 2);
  } finally {
    resumeService.getAnalysisDetails = originalGetAnalysisDetails;
  }
});
