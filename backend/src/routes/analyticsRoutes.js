const express = require('express');
const router = express.Router();
const { authenticate, requireRole } = require('../middleware/auth');
const {
  getOverview,
  getDoctorUtilization,
  getRevenueOverTime,
  getAppointmentStats,
  exportReport,
} = require('../controllers/analyticsController');

router.use(authenticate);
router.use(requireRole('ADMIN'));

router.get('/overview', getOverview);
router.get('/doctors', getDoctorUtilization);
router.get('/revenue', getRevenueOverTime);
router.get('/appointments', getAppointmentStats);
router.get('/export', exportReport);

module.exports = router;
