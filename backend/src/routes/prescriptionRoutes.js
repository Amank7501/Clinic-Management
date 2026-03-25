const express = require('express');
const router = express.Router();
const { authenticate, requireRole } = require('../middleware/auth');
const { addPrescription, getPrescription } = require('../controllers/prescriptionController');

router.use(authenticate);

router.post('/', requireRole('DOCTOR'), addPrescription);
router.get('/:id', getPrescription);

module.exports = router;
