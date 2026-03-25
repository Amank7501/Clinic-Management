const prisma = require('../config/db');

/**
 * Create and send a notification (mock implementation)
 */
async function sendNotification({ userId, title, message, type = 'APPOINTMENT_CREATED', channel = 'IN_APP' }) {
  const notification = await prisma.notification.create({
    data: { userId, title, message, type, channel, sentAt: new Date() },
  });

  // Mock SMS/WhatsApp sending
  if (channel === 'SMS') {
    console.log(`[MOCK SMS] To user ${userId}: ${message}`);
  } else if (channel === 'WHATSAPP') {
    console.log(`[MOCK WHATSAPP] To user ${userId}: ${message}`);
  } else if (channel === 'EMAIL') {
    console.log(`[MOCK EMAIL] To user ${userId}: ${title} - ${message}`);
  }

  return notification;
}

/**
 * Send appointment booking confirmation
 */
async function sendBookingConfirmation(appointment, slot) {
  const patient = await prisma.user.findUnique({ where: { id: appointment.patientId } });
  const doctor = await prisma.user.findUnique({ where: { id: appointment.doctorId } });

  const message = `Appointment confirmed with Dr. ${doctor.firstName} ${doctor.lastName} on ${new Date(slot.date).toLocaleDateString()} at ${slot.startTime}. Reason: ${appointment.reason || 'General checkup'}`;

  // Send to patient via all channels
  const n1 = await sendNotification({ userId: patient.id, title: 'Appointment Confirmed', message, type: 'APPOINTMENT_CREATED', channel: 'IN_APP' });
  const n2 = await sendNotification({ userId: patient.id, title: 'Appointment Confirmed', message, type: 'APPOINTMENT_CREATED', channel: 'SMS' });

  // Send to doctor
  const n3 = await sendNotification({
    userId: doctor.id,
    title: 'New Appointment',
    message: `New appointment with ${patient.firstName} ${patient.lastName} on ${new Date(slot.date).toLocaleDateString()} at ${slot.startTime}`,
    type: 'APPOINTMENT_CREATED',
    channel: 'IN_APP',
  });
  return [n1, n2, n3];
}

/**
 * Send appointment reminder (called by a cron/scheduler in production)
 */
async function sendAppointmentReminder(appointment) {
  const slot = await prisma.timeSlot.findUnique({ where: { id: appointment.slotId } });
  const doctor = await prisma.user.findUnique({ where: { id: appointment.doctorId } });

  const message = `Reminder: Your appointment with Dr. ${doctor.firstName} ${doctor.lastName} is scheduled for ${new Date(slot.date).toLocaleDateString()} at ${slot.startTime}. Please arrive 10 minutes early.`;

  const n1 = await sendNotification({ userId: appointment.patientId, title: 'Appointment Reminder', message, type: 'REMINDER', channel: 'IN_APP' });
  const n2 = await sendNotification({ userId: appointment.patientId, title: 'Appointment Reminder', message, type: 'REMINDER', channel: 'WHATSAPP' });
  return [n1, n2];
}

/**
 * Send cancellation notification
 */
async function sendCancellationNotification(appointment) {
  const slot = await prisma.timeSlot.findUnique({ where: { id: appointment.slotId } });
  const doctor = await prisma.user.findUnique({ where: { id: appointment.doctorId } });
  const patient = await prisma.user.findUnique({ where: { id: appointment.patientId } });

  const patientMsg = `Your appointment with Dr. ${doctor.firstName} ${doctor.lastName} on ${new Date(slot.date).toLocaleDateString()} at ${slot.startTime} has been cancelled.`;
  const doctorMsg = `Appointment with ${patient.firstName} ${patient.lastName} on ${new Date(slot.date).toLocaleDateString()} at ${slot.startTime} has been cancelled.`;

  const n1 = await sendNotification({ userId: patient.id, title: 'Appointment Cancelled', message: patientMsg, type: 'CANCELLED', channel: 'IN_APP' });
  const n2 = await sendNotification({ userId: doctor.id, title: 'Appointment Cancelled', message: doctorMsg, type: 'CANCELLED', channel: 'IN_APP' });
  return [n1, n2];
}

module.exports = {
  sendNotification,
  sendBookingConfirmation,
  sendAppointmentReminder,
  sendCancellationNotification,
};
