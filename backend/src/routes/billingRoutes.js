const express = require('express');
const router = express.Router();
const { authenticate, requireRole } = require('../middleware/auth');
const { createInvoice, getInvoices, markAsPaid, getInvoiceById } = require('../controllers/billingController');

router.use(authenticate);

router.post('/invoices', requireRole('ADMIN', 'RECEPTIONIST'), createInvoice);
router.get('/invoices', getInvoices);
router.get('/invoices/:id', getInvoiceById);
router.put('/invoices/:id/pay', requireRole('ADMIN', 'RECEPTIONIST'), markAsPaid);

module.exports = router;
