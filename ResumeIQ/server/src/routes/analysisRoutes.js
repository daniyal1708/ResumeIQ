const express = require('express');
const authenticate = require('../middleware/auth');
const { requireRole } = require('../middleware/roleGuard');
const resumeService = require('../services/ResumeService');

const router = express.Router();

router.use(authenticate, requireRole('JOB_SEEKER'));

router.get('/latest', async (req, res, next) => {
  try {
    const details = await resumeService.getLatestAnalysisForUser(req.user.userId);
    res.json({ success: true, data: details });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const details = await resumeService.getAnalysisDetails(req.params.id, req.user.userId);
    res.json({ success: true, data: details });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/ai-suggest', async (req, res, next) => {
  try {
    const result = await resumeService.regenerateAiSuggestions(req.params.id, req.user.userId);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/ats-rebuild', async (req, res, next) => {
  try {
    const result = await resumeService.generateAtsRebuild(req.params.id, req.user.userId);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/ats-export', async (req, res, next) => {
  try {
    const { format, atsResume } = req.body || {};
    const result = await resumeService.exportAtsResume(req.params.id, req.user.userId, format, atsResume);
    res.setHeader('Content-Type', result.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
    res.send(result.buffer);
  } catch (err) {
    next(err);
  }
});

router.get('/:id/report.pdf', async (req, res, next) => {
  try {
    const { filename, buffer } = await resumeService.generatePdfReport(req.params.id, req.user.userId);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buffer);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
