const prisma = require('../config/db');
const { AppError } = require('../middleware/errorHandler');
const { v4: uuidv4 } = require('uuid');

exports.createInvoice = async (req, res, next) => {
  try {
    const { appointmentId, amount, tax = 0, discount = 0, description } = req.body;

    if (!appointmentId || !amount) throw new AppError('Appointment ID and amount are required.', 400);

    const appointment = await prisma.appointment.findUnique({ where: { id: appointmentId } });
    if (!appointment) throw new AppError('Appointment not found.', 404);

    const existing = await prisma.invoice.findUnique({ where: { appointmentId } });
    if (existing) throw new AppError('Invoice already exists for this appointment.', 409);

    const totalAmount = amount + tax - discount;
    const invoiceNumber = `INV-${Date.now()}-${uuidv4().slice(0, 4).toUpperCase()}`;

    const invoice = await prisma.invoice.create({
      data: {
        appointmentId,
        patientId: appointment.patientId,
        amount,
        tax,
        discount,
        totalAmount,
        invoiceNumber,
        description,
      },
      include: {
        patient: { select: { id: true, firstName: true, lastName: true, email: true } },
        appointment: {
          include: {
            doctor: { select: { id: true, firstName: true, lastName: true } },
            slot: true,
          },
        },
      },
    });

    res.status(201).json({ invoice });
  } catch (error) {
    next(error);
  }
};

exports.getInvoices = async (req, res, next) => {
  try {
    const { patientId, status, page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where = {};
    if (req.user.role === 'PATIENT') where.patientId = req.user.id;
    else if (patientId) where.patientId = patientId;
    if (status) where.status = status;

    const [invoices, total] = await Promise.all([
      prisma.invoice.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          patient: { select: { id: true, firstName: true, lastName: true } },
          appointment: {
            include: {
              doctor: { select: { id: true, firstName: true, lastName: true } },
              slot: true,
            },
          },
        },
      }),
      prisma.invoice.count({ where }),
    ]);

    res.json({ invoices, total, page: parseInt(page), totalPages: Math.ceil(total / parseInt(limit)) });
  } catch (error) {
    next(error);
  }
};

exports.markAsPaid = async (req, res, next) => {
  try {
    const invoice = await prisma.invoice.update({
      where: { id: req.params.id },
      data: { status: 'PAID', paidAt: new Date() },
      include: {
        patient: { select: { id: true, firstName: true, lastName: true } },
      },
    });

    const io = req.app.get('io');
    if (io) io.emit('invoicePaid', { invoice });

    res.json({ invoice });
  } catch (error) {
    next(error);
  }
};

exports.getInvoiceById = async (req, res, next) => {
  try {
    const invoice = await prisma.invoice.findUnique({
      where: { id: req.params.id },
      include: {
        patient: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
        appointment: {
          include: {
            doctor: { select: { id: true, firstName: true, lastName: true, specialization: true } },
            slot: true,
          },
        },
      },
    });

    if (!invoice) throw new AppError('Invoice not found.', 404);
    res.json({ invoice });
  } catch (error) {
    next(error);
  }
};
