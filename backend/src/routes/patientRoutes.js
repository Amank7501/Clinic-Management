const express = require('express');
const router = express.Router();
const { authenticate, requireRole } = require('../middleware/auth');
const {
  getPatients,
  getPatientById,
  createPatient,
  getPatientPrescriptions,
  getDoctors,
} = require('../controllers/patientController');

router.use(authenticate);

router.get('/doctors', getDoctors);
router.get('/', requireRole('ADMIN', 'RECEPTIONIST', 'DOCTOR'), getPatients);
router.post('/', requireRole('ADMIN', 'RECEPTIONIST'), createPatient);
router.get('/:id', getPatientById);
router.get('/:id/prescriptions', getPatientPrescriptions);

module.exports = router;
