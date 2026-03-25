const express = require('express');
const router = express.Router();
const { authenticate, requireRole } = require('../middleware/auth');
const {
  getNotifications,
  markAsRead,
  markAllAsRead,
  sendManualNotification,
} = require('../controllers/notificationController');

router.use(authenticate);

router.get('/', getNotifications);
router.put('/:id/read', markAsRead);
router.put('/read-all', markAllAsRead);
router.post('/send', requireRole('ADMIN', 'RECEPTIONIST'), sendManualNotification);

module.exports = router;
