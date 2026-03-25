const prisma = require('../config/db');
const { AppError } = require('../middleware/errorHandler');
const { sendBookingConfirmation, sendCancellationNotification } = require('../services/notificationService');

exports.createAppointment = async (req, res, next) => {
  try {
    const { patientId, doctorId, slotId, reason } = req.body;

    const actualPatientId = req.user.role === 'PATIENT' ? req.user.id : patientId;
    if (!actualPatientId || !doctorId || !slotId) {
      throw new AppError('Patient ID, doctor ID, and slot ID are required.', 400);
    }

    // Double booking prevention with transaction
    const result = await prisma.$transaction(async (tx) => {
      const slot = await tx.timeSlot.findUnique({ where: { id: slotId } });
      if (!slot) throw new AppError('Slot not found.', 404);
      if (slot.status !== 'AVAILABLE') throw new AppError('This slot is no longer available.', 409);

      // Mark slot as booked
      await tx.timeSlot.update({
        where: { id: slotId },
        data: { status: 'BOOKED' },
      });

      // Create appointment
      const appointment = await tx.appointment.create({
        data: {
          patientId: actualPatientId,
          doctorId,
          slotId,
          reason,
          status: 'SCHEDULED',
        },
        include: {
          patient: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
          doctor: { select: { id: true, firstName: true, lastName: true, specialization: true } },
          slot: true,
        },
      });

      return appointment;
    });

    // WebSocket notification
    const io = req.app.get('io');
    if (io) {
      io.emit('appointmentCreated', { appointment: result });
      io.emit('slotUpdated', { slotId, status: 'BOOKED' });
    }

    // Send notifications
    try {
      const notifs = await sendBookingConfirmation(result, result.slot);
      if (io) notifs.forEach(n => io.to(n.userId).emit('newNotification', n));
    } catch (e) {
      console.error('Notification error:', e.message);
    }

    res.status(201).json({ appointment: result });
  } catch (error) {
    next(error);
  }
};

exports.getAppointments = async (req, res, next) => {
  try {
    const { doctorId, patientId, date, status, page = 1, limit = 50 } = req.query;

    const where = {};

    // Role-based filtering
    if (req.user.role === 'DOCTOR') {
      where.doctorId = req.user.id;
    } else if (req.user.role === 'PATIENT') {
      where.patientId = req.user.id;
    } else {
      if (doctorId) where.doctorId = doctorId;
      if (patientId) where.patientId = patientId;
    }

    if (status) where.status = status;
    if (date) {
      const d = new Date(date);
      where.slot = {
        date: new Date(d.getFullYear(), d.getMonth(), d.getDate()),
      };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [appointments, total] = await Promise.all([
      prisma.appointment.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          patient: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
          doctor: { select: { id: true, firstName: true, lastName: true, specialization: true } },
          slot: true,
          prescription: true,
          invoice: true,
        },
      }),
      prisma.appointment.count({ where }),
    ]);

    res.json({ appointments, total, page: parseInt(page), totalPages: Math.ceil(total / parseInt(limit)) });
  } catch (error) {
    next(error);
  }
};

exports.getAppointmentById = async (req, res, next) => {
  try {
    const appointment = await prisma.appointment.findUnique({
      where: { id: req.params.id },
      include: {
        patient: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
        doctor: { select: { id: true, firstName: true, lastName: true, specialization: true } },
        slot: true,
        prescription: true,
        invoice: true,
      },
    });

    if (!appointment) throw new AppError('Appointment not found.', 404);
    res.json({ appointment });
  } catch (error) {
    next(error);
  }
};

exports.getPatientAppointments = async (req, res, next) => {
  try {
    const { patientId } = req.params;
    
    // Ensure patients can only view their own appointments
    if (req.user.role === 'PATIENT' && req.user.id !== patientId) {
      throw new AppError('Unauthorized access to patient records.', 403);
    }

    const appointments = await prisma.appointment.findMany({
      where: { patientId },
      orderBy: { createdAt: 'desc' },
      include: {
        doctor: { select: { id: true, firstName: true, lastName: true, specialization: true } },
        slot: { select: { date: true, startTime: true, endTime: true, status: true } },
      },
    });

    res.json({ appointments });
  } catch (error) {
    next(error);
  }
};

exports.rescheduleAppointment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { newSlotId } = req.body;

    if (!newSlotId) throw new AppError('New slot ID is required.', 400);

    const result = await prisma.$transaction(async (tx) => {
      const appointment = await tx.appointment.findUnique({
        where: { id },
        include: { slot: true },
      });
      if (!appointment) throw new AppError('Appointment not found.', 404);
      if (['COMPLETED', 'CANCELLED'].includes(appointment.status)) {
        throw new AppError('Cannot reschedule a completed or cancelled appointment.', 400);
      }

      // Check new slot availability
      const newSlot = await tx.timeSlot.findUnique({ where: { id: newSlotId } });
      if (!newSlot) throw new AppError('New slot not found.', 404);
      if (newSlot.status !== 'AVAILABLE') throw new AppError('New slot is not available.', 409);

      // Free old slot
      await tx.timeSlot.update({
        where: { id: appointment.slotId },
        data: { status: 'AVAILABLE' },
      });

      // Book new slot
      await tx.timeSlot.update({
        where: { id: newSlotId },
        data: { status: 'BOOKED' },
      });

      // Update appointment
      const updated = await tx.appointment.update({
        where: { id },
        data: { slotId: newSlotId, status: 'SCHEDULED' },
        include: {
          patient: { select: { id: true, firstName: true, lastName: true } },
          doctor: { select: { id: true, firstName: true, lastName: true } },
          slot: true,
        },
      });

      return updated;
    });

    const io = req.app.get('io');
    if (io) {
      io.emit('appointmentRescheduled', { appointment: result });
      io.emit('slotUpdated', { slotId: result.slotId, status: 'BOOKED' });
    }

    res.json({ appointment: result });
  } catch (error) {
    next(error);
  }
};

exports.cancelAppointment = async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await prisma.$transaction(async (tx) => {
      const appointment = await tx.appointment.findUnique({
        where: { id },
        include: { slot: true },
      });
      if (!appointment) throw new AppError('Appointment not found.', 404);
      if (appointment.status === 'CANCELLED') throw new AppError('Appointment already cancelled.', 400);

      // Free slot
      await tx.timeSlot.update({
        where: { id: appointment.slotId },
        data: { status: 'AVAILABLE' },
      });

      // Cancel appointment
      const updated = await tx.appointment.update({
        where: { id },
        data: { status: 'CANCELLED' },
        include: {
          patient: { select: { id: true, firstName: true, lastName: true } },
          doctor: { select: { id: true, firstName: true, lastName: true } },
          slot: true,
        },
      });

      return updated;
    });

    const io = req.app.get('io');
    if (io) {
      io.emit('appointmentCancelled', { appointmentId: id });
      io.emit('slotUpdated', { slotId: result.slotId, status: 'AVAILABLE' });
    }

    // Notifications
    try {
      const notifs = await sendCancellationNotification(result);
      if (io) notifs.forEach(n => io.to(n.userId).emit('newNotification', n));
    } catch (e) {
      console.error('Notification error:', e.message);
    }

    res.json({ appointment: result });
  } catch (error) {
    next(error);
  }
};

exports.updateAppointmentStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;

    const validStatuses = ['CHECKED_IN', 'IN_PROGRESS', 'COMPLETED', 'NO_SHOW'];
    if (!validStatuses.includes(status)) {
      throw new AppError(`Invalid status. Must be one of: ${validStatuses.join(', ')}`, 400);
    }

    const data = { status };
    if (notes) data.notes = notes;
    if (status === 'CHECKED_IN') data.checkInTime = new Date();

    const appointment = await prisma.appointment.update({
      where: { id },
      data,
      include: {
        patient: { select: { id: true, firstName: true, lastName: true } },
        doctor: { select: { id: true, firstName: true, lastName: true } },
        slot: true,
      },
    });

    const io = req.app.get('io');
    if (io) io.emit('appointmentStatusUpdated', { appointment });

    res.json({ appointment });
  } catch (error) {
    next(error);
  }
};

exports.checkIn = async (req, res, next) => {
  try {
    const { id } = req.params;

    const appointment = await prisma.appointment.update({
      where: { id },
      data: { status: 'CHECKED_IN', checkInTime: new Date() },
      include: {
        patient: { select: { id: true, firstName: true, lastName: true } },
        doctor: { select: { id: true, firstName: true, lastName: true } },
        slot: true,
      },
    });

    const io = req.app.get('io');
    if (io) io.emit('patientCheckedIn', { appointment });

    res.json({ appointment });
  } catch (error) {
    next(error);
  }
};
