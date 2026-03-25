const prisma = require('../config/db');

/**
 * Generate time slots for a doctor on a specific date based on availability config
 */
async function generateSlotsForDate(doctorId, date, availability) {
  const slots = [];
  const dateObj = new Date(date);
  const dateOnly = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());

  for (const avail of availability) {
    const [startHour, startMin] = avail.startTime.split(':').map(Number);
    const [endHour, endMin] = avail.endTime.split(':').map(Number);
    const duration = avail.slotDuration;

    let currentMinutes = startHour * 60 + startMin;
    const endMinutes = endHour * 60 + endMin;

    while (currentMinutes + duration <= endMinutes) {
      const slotStart = `${String(Math.floor(currentMinutes / 60)).padStart(2, '0')}:${String(currentMinutes % 60).padStart(2, '0')}`;
      const slotEndMin = currentMinutes + duration;
      const slotEnd = `${String(Math.floor(slotEndMin / 60)).padStart(2, '0')}:${String(slotEndMin % 60).padStart(2, '0')}`;

      slots.push({
        doctorId,
        date: dateOnly,
        startTime: slotStart,
        endTime: slotEnd,
        status: 'AVAILABLE',
      });

      currentMinutes += duration;
    }
  }

  // Upsert slots (skip existing)
  const created = [];
  for (const slot of slots) {
    try {
      const existing = await prisma.timeSlot.findUnique({
        where: {
          doctorId_date_startTime: {
            doctorId: slot.doctorId,
            date: slot.date,
            startTime: slot.startTime,
          },
        },
      });
      if (!existing) {
        const newSlot = await prisma.timeSlot.create({ data: slot });
        created.push(newSlot);
      }
    } catch (e) {
      // Skip duplicates
    }
  }

  return created;
}

/**
 * Generate slots for a date range
 */
async function generateSlotsForRange(doctorId, startDate, endDate) {
  const dayMap = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
  
  const availabilities = await prisma.doctorAvailability.findMany({
    where: { doctorId, isActive: true },
  });

  if (availabilities.length === 0) {
    return [];
  }

  const start = new Date(startDate);
  const end = new Date(endDate);
  const allCreated = [];

  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const dayOfWeek = dayMap[d.getDay()];
    const dayAvailabilities = availabilities.filter(a => a.dayOfWeek === dayOfWeek);
    
    if (dayAvailabilities.length > 0) {
      const created = await generateSlotsForDate(doctorId, new Date(d), dayAvailabilities);
      allCreated.push(...created);
    }
  }

  return allCreated;
}

/**
 * Block a specific slot
 */
async function blockSlot(slotId, reason) {
  const slot = await prisma.timeSlot.findUnique({ where: { id: slotId } });
  if (!slot) throw new Error('Slot not found');
  if (slot.status === 'BOOKED') throw new Error('Cannot block a booked slot');

  return prisma.timeSlot.update({
    where: { id: slotId },
    data: { status: 'BLOCKED', blockReason: reason || 'Blocked by doctor' },
  });
}

/**
 * Unblock a specific slot
 */
async function unblockSlot(slotId) {
  return prisma.timeSlot.update({
    where: { id: slotId },
    data: { status: 'AVAILABLE', blockReason: null },
  });
}

module.exports = {
  generateSlotsForDate,
  generateSlotsForRange,
  blockSlot,
  unblockSlot,
};
