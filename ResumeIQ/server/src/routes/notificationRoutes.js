const express = require('express');
const authenticate = require('../middleware/auth');
const notificationRepository = require('../repositories/NotificationRepository');

const router = express.Router();

router.use(authenticate);

router.get('/', async (req, res, next) => {
  try {
    const notifications = await notificationRepository.listByUser(req.user.userId);
    const unreadCount = notifications.filter((n) => !n.is_read).length;
    res.json({ success: true, data: { notifications, unreadCount } });
  } catch (err) {
    next(err);
  }
});

router.put('/read-all', async (req, res, next) => {
  try {
    await notificationRepository.markAllRead(req.user.userId);
    res.json({ success: true, message: 'All notifications marked as read.' });
  } catch (err) {
    next(err);
  }
});

router.put('/:id/read', async (req, res, next) => {
  try {
    await notificationRepository.markRead(req.params.id, req.user.userId);
    res.json({ success: true, message: 'Notification marked as read.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
