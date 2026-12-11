const express = require('express');
const authenticate = require('../middleware/auth');
const { requireRole } = require('../middleware/roleGuard');
const resumeService = require('../services/ResumeService');
const matchingService = require('../services/MatchingService');

const router = express.Router();

router.use(authenticate, requireRole('JOB_SEEKER'));

router.post('/tailor', async (req, res, next) => {
  try {
    const result = await resumeService.tailorForJobDescription(req.user.userId, req.body || {});
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

router.get('/recommendations', async (req, res, next) => {
  try {
    const result = await resumeService.getCareerRecommendations(req.user.userId);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

router.get('/matches', async (req, res, next) => {
  try {
    const result = await matchingService.getTopMatchesForUser(req.user.userId);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

router.get('/skill-gaps', async (req, res, next) => {
  try {
    const result = await matchingService.getSkillGapReport(req.user.userId);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
