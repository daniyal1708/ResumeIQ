const fs = require('fs');
const express = require('express');
const authenticate = require('../middleware/auth');
const { requireRole } = require('../middleware/roleGuard');
const upload = require('../middleware/upload');
const resumeService = require('../services/ResumeService');
const NotFoundError = require('../errors/NotFoundError');

const router = express.Router();

router.use(authenticate, requireRole('JOB_SEEKER'));

router.post('/format-convert', async (req, res, next) => {
  try {
    const result = await resumeService.exportConvertedDocument(req.body || {});
    res.setHeader('Content-Type', result.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
    res.send(result.buffer);
  } catch (err) {
    next(err);
  }
});

router.post('/convert-document', upload.single('document'), async (req, res, next) => {
  try {
    const result = await resumeService.convertDocument(req.file);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

router.post('/upload', upload.single('resume'), async (req, res, next) => {
  try {
    const result = await resumeService.uploadAndAnalyze(req.user.userId, req.file, req.body?.targetRole);
    res.status(201).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const resumes = await resumeService.listUserResumes(req.user.userId);
    res.json({ success: true, data: { resumes } });
  } catch (err) {
    next(err);
  }
});

router.get('/compare/:id1/:id2', async (req, res, next) => {
  try {
    const comparison = await resumeService.compareResumes(req.params.id1, req.params.id2, req.user.userId);
    res.json({ success: true, data: comparison });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const resume = await resumeService.getOwnedResume(req.params.id, req.user.userId);
    res.json({ success: true, data: { resume } });
  } catch (err) {
    next(err);
  }
});

router.get('/:id/download', async (req, res, next) => {
  try {
    const resume = await resumeService.getOwnedResume(req.params.id, req.user.userId);
    if (!resume.file_path || !fs.existsSync(resume.file_path)) {
      throw new NotFoundError('Resume file could not be located on disk.');
    }
    res.download(resume.file_path, resume.original_filename);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    await resumeService.deleteResume(req.params.id, req.user.userId);
    res.json({ success: true, message: 'Resume deleted successfully.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
