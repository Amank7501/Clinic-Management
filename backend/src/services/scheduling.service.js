const prisma = require('../config/db');

function timeToMins(timeStr) {
  if (!timeStr) return 0;
  const [h, m] = timeStr.split(':').map(Number);
  return parseInt(h, 10) * 60 + parseInt(m, 10);
}

function minsToTime(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Core Slot Generation Engine (Lazy Generation)
 */
async function generateSlots(doctorId, dateString) {
  const dateObj = new Date(dateString);
  const dateOnly = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
  
  // 1. Check if slots already exist
  const existingSlots = await prisma.timeSlot.findMany({
    where: { doctorId, date: dateOnly },
    orderBy: { startTime: 'asc' }
  });
  
  if (existingSlots.length > 0) {
    return existingSlots;
  }
  
  // 2. Get dayOfWeek
  const dayMap = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
  const dayOfWeek = dayMap[dateObj.getDay()];
  
  // 3. Fetch AvailabilityTemplate
  const templates = await prisma.doctorAvailability.findMany({
    where: { doctorId, dayOfWeek, isActive: true }
  });
  
  // 4. If no template
  if (templates.length === 0) {
    return [];
  }
  
  // 5. Fetch overrides for that date
  const overrides = await prisma.availabilityOverride.findMany({
    where: { doctorId, date: dateOnly }
  });
  
  // 6. Apply rules
  // FULL_DAY_OFF
  const isFullDayOff = overrides.some(o => o.type === 'FULL_DAY_OFF');
  if (isFullDayOff) {
    return [];
  }
  
  let generatedSlots = [];
  
  // Generate base slots
  templates.forEach(template => {
    let startMin = timeToMins(template.startTime);
    let endMin = timeToMins(template.endTime);
    const duration = template.slotDuration;
    
    // PARTIAL restrict time range
    const partialOptions = overrides.filter(o => o.type === 'PARTIAL');
    if (partialOptions.length > 0) {
      // Assuming a single partial override dictates the new bounds
      const partialStart = timeToMins(partialOptions[0].startTime);
      const partialEnd = timeToMins(partialOptions[0].endTime);
      
      // Restrict boundaries
      if (partialStart > startMin) startMin = partialStart;
      if (partialEnd < endMin) endMin = partialEnd;
    }
    
    let current = startMin;
    while (current + duration <= endMin) {
      generatedSlots.push({
        doctorId,
        date: dateOnly,
        startTime: minsToTime(current),
        endTime: minsToTime(current + duration),
        status: 'AVAILABLE'
      });
      current += duration;
    }
  });
  
  // SLOT_BLOCK mark specific slots as BLOCKED
  const blockedOverrides = overrides.filter(o => o.type === 'SLOT_BLOCK');
  generatedSlots.forEach(slot => {
    blockedOverrides.forEach(block => {
      const bStart = timeToMins(block.startTime);
      const bEnd = timeToMins(block.endTime);
      const sStart = timeToMins(slot.startTime);
      const sEnd = timeToMins(slot.endTime);
      
      // If overlap exists
      if (sStart < bEnd && sEnd > bStart) {
        slot.status = 'BLOCKED';
        slot.blockReason = 'Override Blocked';
      }
    });
  });
  
  // 9. Bulk insert
  if (generatedSlots.length > 0) {
    await prisma.timeSlot.createMany({
      data: generatedSlots,
      skipDuplicates: true
    });
  }
  
  // 10. Return freshly generated slots
  return await prisma.timeSlot.findMany({
    where: { doctorId, date: dateOnly },
    orderBy: { startTime: 'asc' }
  });
}

module.exports = {
  generateSlots,
  timeToMins,
  minsToTime
};
