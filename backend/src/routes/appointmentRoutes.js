const express = require('express');
const router = express.Router();
const { authenticate, requireRole } = require('../middleware/auth');
const {
  createAppointment,
  getAppointments,
  getAppointmentById,
  getPatientAppointments,
  rescheduleAppointment,
  cancelAppointment,
  updateAppointmentStatus,
  checkIn,
} = require('../controllers/appointmentController');

router.use(authenticate);

router.post('/', requireRole('RECEPTIONIST', 'ADMIN'), createAppointment);
router.get('/', getAppointments);
router.get('/patient/:patientId', requireRole('PATIENT', 'RECEPTIONIST', 'ADMIN', 'DOCTOR'), getPatientAppointments);
router.get('/:id', getAppointmentById);
router.put('/:id/reschedule', requireRole('PATIENT', 'RECEPTIONIST', 'ADMIN'), rescheduleAppointment);
router.put('/:id/cancel', requireRole('PATIENT', 'RECEPTIONIST', 'ADMIN', 'DOCTOR'), cancelAppointment);
router.put('/:id/status', requireRole('DOCTOR', 'RECEPTIONIST', 'ADMIN'), updateAppointmentStatus);
router.put('/:id/check-in', requireRole('RECEPTIONIST', 'ADMIN'), checkIn);

module.exports = router;
