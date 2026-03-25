const prisma = require('../config/db');
const { AppError } = require('../middleware/errorHandler');
const { generateSlots } = require('../services/scheduling.service');

exports.setAvailability = async (req, res, next) => {
  try {
    const doctorId = req.user.role === 'DOCTOR' ? req.user.id : req.body.doctorId;
    const { dayOfWeek, startTime, endTime, slotDuration } = req.body;

    if (!doctorId || !dayOfWeek || !startTime || !endTime) {
      throw new AppError('Doctor ID, day of week, start time, and end time are required.', 400);
    }

    const availability = await prisma.doctorAvailability.upsert({
      where: {
        doctorId_dayOfWeek_startTime: { doctorId, dayOfWeek, startTime },
      },
      update: { endTime, slotDuration: slotDuration || 15, isActive: true },
      create: {
        doctorId,
        dayOfWeek,
        startTime,
        endTime,
        slotDuration: slotDuration || 15,
      },
    });

    res.json({ availability });
  } catch (error) {
    next(error);
  }
};

exports.getAvailability = async (req, res, next) => {
  try {
    const { doctorId } = req.params;

    const availabilities = await prisma.doctorAvailability.findMany({
      where: { doctorId, isActive: true },
      orderBy: { dayOfWeek: 'asc' },
    });

    res.json({ availabilities });
  } catch (error) {
    next(error);
  }
};

exports.deleteAvailability = async (req, res, next) => {
  try {
    const { id } = req.params;
    await prisma.doctorAvailability.update({
      where: { id },
      data: { isActive: false },
    });
    res.json({ message: 'Availability removed.' });
  } catch (error) {
    next(error);
  }
};

exports.addOverride = async (req, res, next) => {
  try {
    const doctorId = req.user.role === 'DOCTOR' ? req.user.id : req.body.doctorId;
    const { date, type, startTime, endTime } = req.body;
    if (!doctorId || !date || !type) throw new AppError('Doctor ID, date, and type are required.', 400);

    const override = await prisma.availabilityOverride.create({
      data: { doctorId, date: new Date(date), type, startTime, endTime }
    });
    res.status(201).json({ override });
  } catch (error) {
    next(error);
  }
};

exports.getOverrides = async (req, res, next) => {
  try {
    const { doctorId } = req.params;
    const { date } = req.query;
    const where = { doctorId };
    if (date) where.date = new Date(date);

    const overrides = await prisma.availabilityOverride.findMany({
      where,
      orderBy: { date: 'asc' }
    });
    res.json({ overrides });
  } catch (error) {
    next(error);
  }
};

exports.deleteOverride = async (req, res, next) => {
  try {
    const { id } = req.params;
    await prisma.availabilityOverride.delete({ where: { id } });
    res.json({ message: 'Override deleted successfully' });
  } catch (error) {
    next(error);
  }
};

exports.generateSlots = async (req, res, next) => {
  try {
    const doctorId = req.user.role === 'DOCTOR' ? req.user.id : req.body.doctorId;
    const { startDate, endDate } = req.body;

    if (!doctorId || !startDate || !endDate) {
      throw new AppError('Doctor ID, start date, and end date are required.', 400);
    }
    
    // Using the legacy interface signature but adapting for the new lazy engine
    const start = new Date(startDate);
    const end = new Date(endDate);
    const allCreated = [];
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const dailySlots = await generateSlots(doctorId, new Date(d).toISOString());
      allCreated.push(...dailySlots);
    }

    res.json({ message: `${allCreated.length} slots verified/generated.`, slots: allCreated });
  } catch (error) {
    next(error);
  }
};

exports.getSlots = async (req, res, next) => {
  try {
    const { doctorId, date, status } = req.query;

    const where = {};
    if (doctorId) where.doctorId = doctorId;
    if (date) {
      const d = new Date(date);
      where.date = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    }
    if (status) where.status = status;

    let slots = await prisma.timeSlot.findMany({
      where,
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
      include: {
        doctor: { select: { id: true, firstName: true, lastName: true, specialization: true } },
        appointment: {
          select: { id: true, status: true, patient: { select: { id: true, firstName: true, lastName: true } } },
        },
      },
    });

    // Lazy load execution
    if (slots.length === 0 && doctorId && date) {
      const newSlots = await generateSlots(doctorId, date);
      // Re-fetch populated slots to grab the joined relational models identical to regular get
      if (newSlots.length > 0) {
        slots = await prisma.timeSlot.findMany({
          where,
          orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
          include: {
            doctor: { select: { id: true, firstName: true, lastName: true, specialization: true } },
            appointment: {
              select: { id: true, status: true, patient: { select: { id: true, firstName: true, lastName: true } } },
            },
          },
        });
      }
    }

    res.json({ slots });
  } catch (error) {
    next(error);
  }
};

exports.blockSlotHandler = async (req, res, next) => {
  try {
    const { slotId, reason } = req.body;
    if (!slotId) throw new AppError('Slot ID is required.', 400);

    const targetSlot = await prisma.timeSlot.findUnique({ where: { id: slotId } });
    if (!targetSlot) throw new AppError('Slot not found', 404);
    if (targetSlot.status === 'BOOKED') throw new AppError('Cannot block a booked slot', 400);

    const slot = await prisma.timeSlot.update({
      where: { id: slotId },
      data: { status: 'BLOCKED', blockReason: reason || 'Blocked by doctor' },
    });
    
    const io = req.app.get('io');
    if (io) io.emit('slotUpdated', { slotId, status: 'BLOCKED' });

    res.json({ slot });
  } catch (error) {
    next(error);
  }
};

exports.unblockSlotHandler = async (req, res, next) => {
  try {
    const { id } = req.params;
    const slot = await prisma.timeSlot.update({
      where: { id },
      data: { status: 'AVAILABLE', blockReason: null },
    });

    const io = req.app.get('io');
    if (io) io.emit('slotUpdated', { slotId: id, status: 'AVAILABLE' });

    res.json({ slot });
  } catch (error) {
    next(error);
  }
};
