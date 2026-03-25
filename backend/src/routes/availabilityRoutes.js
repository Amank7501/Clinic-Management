const express = require('express');
const router = express.Router();
const { authenticate, requireRole } = require('../middleware/auth');
const {
  setAvailability,
  getAvailability,
  deleteAvailability,
  generateSlots,
  getSlots,
  blockSlotHandler,
  unblockSlotHandler,
  addOverride,
  getOverrides,
  deleteOverride
} = require('../controllers/availabilityController');

router.use(authenticate);

router.post('/override', requireRole('DOCTOR', 'ADMIN'), addOverride);
router.get('/override/:doctorId', getOverrides);
router.delete('/override/:id', requireRole('DOCTOR', 'ADMIN'), deleteOverride);

router.post('/', requireRole('DOCTOR', 'ADMIN'), setAvailability);
router.get('/:doctorId', getAvailability);
router.delete('/:id', requireRole('DOCTOR', 'ADMIN'), deleteAvailability);
router.post('/generate-slots', requireRole('DOCTOR', 'ADMIN'), generateSlots);
router.get('/slots/list', getSlots);
router.post('/block-slot', requireRole('DOCTOR', 'ADMIN'), blockSlotHandler);
router.delete('/unblock-slot/:id', requireRole('DOCTOR', 'ADMIN'), unblockSlotHandler);

module.exports = router;
