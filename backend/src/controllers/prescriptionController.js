const prisma = require('../config/db');
const { AppError } = require('../middleware/errorHandler');

exports.addPrescription = async (req, res, next) => {
  try {
    const { appointmentId, diagnosis, medications, notes } = req.body;

    if (!appointmentId) throw new AppError('Appointment ID is required.', 400);

    const appointment = await prisma.appointment.findUnique({ where: { id: appointmentId } });
    if (!appointment) throw new AppError('Appointment not found.', 404);

    const prescription = await prisma.prescription.upsert({
      where: { appointmentId },
      update: { diagnosis, medications, notes },
      create: {
        appointmentId,
        doctorId: req.user.id,
        patientId: appointment.patientId,
        diagnosis,
        medications,
        notes,
      },
      include: {
        doctor: { select: { id: true, firstName: true, lastName: true } },
        patient: { select: { id: true, firstName: true, lastName: true } },
      },
    });

    const io = req.app.get('io');
    if (io) io.emit('prescriptionAdded', { prescription });

    res.json({ prescription });
  } catch (error) {
    next(error);
  }
};

exports.getPrescription = async (req, res, next) => {
  try {
    const prescription = await prisma.prescription.findUnique({
      where: { id: req.params.id },
      include: {
        doctor: { select: { id: true, firstName: true, lastName: true, specialization: true } },
        patient: { select: { id: true, firstName: true, lastName: true } },
        appointment: { include: { slot: true } },
      },
    });

    if (!prescription) throw new AppError('Prescription not found.', 404);
    res.json({ prescription });
  } catch (error) {
    next(error);
  }
};
