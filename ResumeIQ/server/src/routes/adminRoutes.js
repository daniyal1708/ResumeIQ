const express = require('express');
const authenticate = require('../middleware/auth');
const { requireRole } = require('../middleware/roleGuard');
const adminService = require('../services/AdminService');
const skillRepository = require('../repositories/SkillRepository');

const router = express.Router();

// Strictly restricted to ADMIN (FR-05 returns HTTP 403 for Job Seekers)
router.use(authenticate, requireRole('ADMIN'));

router.get('/skills', async (_req, res, next) => {
  try {
    const skills = await skillRepository.listAll();
    res.json({ success: true, data: { skills } });
  } catch (err) {
    next(err);
  }
});

router.get('/jobs', async (_req, res, next) => {
  try {
    const jobs = await adminService.listJobs();
    res.json({ success: true, data: { jobs } });
  } catch (err) {
    next(err);
  }
});

router.post('/jobs', async (req, res, next) => {
  try {
    const job = await adminService.saveJob(null, req.user.userId, req.body || {});
    res.status(201).json({ success: true, data: { job } });
  } catch (err) {
    next(err);
  }
});

router.put('/jobs/:id', async (req, res, next) => {
  try {
    const job = await adminService.saveJob(req.params.id, req.user.userId, req.body || {});
    res.json({ success: true, data: { job } });
  } catch (err) {
    next(err);
  }
});

router.delete('/jobs/:id', async (req, res, next) => {
  try {
    await adminService.deleteJob(req.params.id);
    res.json({ success: true, message: 'Job listing deleted.' });
  } catch (err) {
    next(err);
  }
});

// User account state management (FR-33)
router.get('/users', async (_req, res, next) => {
  try {
    const users = await adminService.listUsers();
    res.json({ success: true, data: { users } });
  } catch (err) {
    next(err);
  }
});

router.patch('/users/:id/status', async (req, res, next) => {
  try {
    const user = await adminService.setUserActiveStatus(req.params.id, req.user.userId, req.body?.isActive);
    res.json({ success: true, data: { user } });
  } catch (err) {
    next(err);
  }
});

router.post('/users/:id/unlock', async (req, res, next) => {
  try {
    const user = await adminService.unlockUser(req.params.id);
    res.json({ success: true, data: { user } });
  } catch (err) {
    next(err);
  }
});

// Aggregate activity metrics (FR-34)
router.get('/activity', async (_req, res, next) => {
  try {
    const metrics = await adminService.getActivityMetrics();
    res.json({ success: true, data: metrics });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
