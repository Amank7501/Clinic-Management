const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');

  // Clean existing data
  await prisma.notification.deleteMany();
  await prisma.invoice.deleteMany();
  await prisma.prescription.deleteMany();
  await prisma.appointment.deleteMany();
  await prisma.timeSlot.deleteMany();
  await prisma.doctorAvailability.deleteMany();
  await prisma.user.deleteMany();
  await prisma.clinic.deleteMany();

  // Create clinic
  const clinic = await prisma.clinic.create({
    data: {
      name: 'HealthCare Plus Clinic',
      address: '123 Medical Street, Healthcare City, HC 10001',
      phone: '+91-9876543210',
      email: 'info@healthcareplus.com',
    },
  });
  console.log('✅ Clinic created:', clinic.name);

  const password = await bcrypt.hash('Password@123', 12);

  // Create Admin
  const admin = await prisma.user.create({
    data: {
      email: 'admin@clinic.com',
      password,
      firstName: 'Rajesh',
      lastName: 'Kumar',
      phone: '+91-9876543001',
      role: 'ADMIN',
      clinicId: clinic.id,
    },
  });
  console.log('✅ Admin created:', admin.email);

  // Create Receptionist
  const receptionist = await prisma.user.create({
    data: {
      email: 'receptionist@clinic.com',
      password,
      firstName: 'Priya',
      lastName: 'Sharma',
      phone: '+91-9876543002',
      role: 'RECEPTIONIST',
      clinicId: clinic.id,
    },
  });
  console.log('✅ Receptionist created:', receptionist.email);

  // Create Doctors
  const doctor1 = await prisma.user.create({
    data: {
      email: 'dr.mehta@clinic.com',
      password,
      firstName: 'Anil',
      lastName: 'Mehta',
      phone: '+91-9876543003',
      role: 'DOCTOR',
      specialization: 'General Medicine',
      clinicId: clinic.id,
    },
  });

  const doctor2 = await prisma.user.create({
    data: {
      email: 'dr.gupta@clinic.com',
      password,
      firstName: 'Sunita',
      lastName: 'Gupta',
      phone: '+91-9876543004',
      role: 'DOCTOR',
      specialization: 'Dermatology',
      clinicId: clinic.id,
    },
  });

  const doctor3 = await prisma.user.create({
    data: {
      email: 'dr.patel@clinic.com',
      password,
      firstName: 'Vikram',
      lastName: 'Patel',
      phone: '+91-9876543005',
      role: 'DOCTOR',
      specialization: 'Orthopedics',
      clinicId: clinic.id,
    },
  });
  console.log('✅ 3 Doctors created');

  // Create Patients
  const patient1 = await prisma.user.create({
    data: {
      email: 'patient1@gmail.com',
      password,
      firstName: 'Amit',
      lastName: 'Singh',
      phone: '+91-9876543010',
      role: 'PATIENT',
      clinicId: clinic.id,
    },
  });

  const patient2 = await prisma.user.create({
    data: {
      email: 'patient2@gmail.com',
      password,
      firstName: 'Neha',
      lastName: 'Verma',
      phone: '+91-9876543011',
      role: 'PATIENT',
      clinicId: clinic.id,
    },
  });

  const patient3 = await prisma.user.create({
    data: {
      email: 'patient3@gmail.com',
      password,
      firstName: 'Rahul',
      lastName: 'Joshi',
      phone: '+91-9876543012',
      role: 'PATIENT',
      clinicId: clinic.id,
    },
  });
  console.log('✅ 3 Patients created');

  // Doctor Availability SETUP
  const days = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
  
  for (const day of days) {
    // Doctor 1 - Morning & Evening
    await prisma.doctorAvailability.create({
      data: { doctorId: doctor1.id, dayOfWeek: day, startTime: '09:00', endTime: '13:00', slotDuration: 15 },
    });
    await prisma.doctorAvailability.create({
      data: { doctorId: doctor1.id, dayOfWeek: day, startTime: '17:00', endTime: '21:00', slotDuration: 15 },
    });

    // Doctor 2 - Morning only
    await prisma.doctorAvailability.create({
      data: { doctorId: doctor2.id, dayOfWeek: day, startTime: '10:00', endTime: '14:00', slotDuration: 20 },
    });

    // Doctor 3 - Afternoon & Evening
    await prisma.doctorAvailability.create({
      data: { doctorId: doctor3.id, dayOfWeek: day, startTime: '14:00', endTime: '18:00', slotDuration: 15 },
    });
  }
  console.log('✅ Doctor availabilities set');

  // Generate time slots for next 7 days
  const today = new Date();
  const dayMap = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

  for (let i = 0; i < 7; i++) {
    const date = new Date(today);
    date.setDate(today.getDate() + i);
    const dayOfWeek = dayMap[date.getDay()];
    const dateOnly = new Date(date.getFullYear(), date.getMonth(), date.getDate());

    if (dayOfWeek === 'SUNDAY') continue;

    const doctorAvails = [
      { doctor: doctor1, avails: [
        { startTime: '09:00', endTime: '13:00', slotDuration: 15 },
        { startTime: '17:00', endTime: '21:00', slotDuration: 15 },
      ]},
      { doctor: doctor2, avails: [
        { startTime: '10:00', endTime: '14:00', slotDuration: 20 },
      ]},
      { doctor: doctor3, avails: [
        { startTime: '14:00', endTime: '18:00', slotDuration: 15 },
      ]},
    ];

    for (const { doctor, avails } of doctorAvails) {
      for (const avail of avails) {
        const [startH, startM] = avail.startTime.split(':').map(Number);
        const [endH, endM] = avail.endTime.split(':').map(Number);
        let currentMin = startH * 60 + startM;
        const endMin = endH * 60 + endM;

        while (currentMin + avail.slotDuration <= endMin) {
          const slotStart = `${String(Math.floor(currentMin / 60)).padStart(2, '0')}:${String(currentMin % 60).padStart(2, '0')}`;
          const slotEndMin = currentMin + avail.slotDuration;
          const slotEnd = `${String(Math.floor(slotEndMin / 60)).padStart(2, '0')}:${String(slotEndMin % 60).padStart(2, '0')}`;

          try {
            await prisma.timeSlot.create({
              data: {
                doctorId: doctor.id,
                date: dateOnly,
                startTime: slotStart,
                endTime: slotEnd,
                status: 'AVAILABLE',
              },
            });
          } catch (e) {
            // Skip duplicates
          }

          currentMin += avail.slotDuration;
        }
      }
    }
  }
  console.log('✅ Time slots generated for next 7 days');

  // Create some sample appointments for today
  const todayDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const todaySlots = await prisma.timeSlot.findMany({
    where: { date: todayDate, status: 'AVAILABLE' },
    take: 6,
    orderBy: { startTime: 'asc' },
  });

  if (todaySlots.length >= 6) {
    // Book appointments
    const appointments = [
      { patientId: patient1.id, doctorId: todaySlots[0].doctorId, slotId: todaySlots[0].id, reason: 'Regular checkup', status: 'SCHEDULED' },
      { patientId: patient2.id, doctorId: todaySlots[1].doctorId, slotId: todaySlots[1].id, reason: 'Fever and cold', status: 'CHECKED_IN' },
      { patientId: patient3.id, doctorId: todaySlots[2].doctorId, slotId: todaySlots[2].id, reason: 'Follow-up visit', status: 'COMPLETED' },
      { patientId: patient1.id, doctorId: todaySlots[3].doctorId, slotId: todaySlots[3].id, reason: 'Skin rash', status: 'SCHEDULED' },
      { patientId: patient2.id, doctorId: todaySlots[4].doctorId, slotId: todaySlots[4].id, reason: 'Joint pain', status: 'NO_SHOW' },
      { patientId: patient3.id, doctorId: todaySlots[5].doctorId, slotId: todaySlots[5].id, reason: 'Headache', status: 'SCHEDULED' },
    ];

    for (const apt of appointments) {
      await prisma.timeSlot.update({
        where: { id: apt.slotId },
        data: { status: 'BOOKED' },
      });

      const appointment = await prisma.appointment.create({
        data: {
          patientId: apt.patientId,
          doctorId: apt.doctorId,
          slotId: apt.slotId,
          reason: apt.reason,
          status: apt.status,
          checkInTime: apt.status === 'CHECKED_IN' ? new Date() : null,
        },
      });

      // Add prescription for completed appointment
      if (apt.status === 'COMPLETED') {
        await prisma.prescription.create({
          data: {
            appointmentId: appointment.id,
            doctorId: apt.doctorId,
            patientId: apt.patientId,
            diagnosis: 'General wellness - all vitals normal',
            medications: JSON.stringify([
              { name: 'Paracetamol 500mg', dosage: 'Twice daily after meals', duration: '3 days' },
              { name: 'Vitamin D3', dosage: 'Once daily', duration: '30 days' },
            ]),
            notes: 'Patient is in good health. Advised regular exercise and hydration.',
          },
        });
      }

      // Add invoice
      await prisma.invoice.create({
        data: {
          appointmentId: appointment.id,
          patientId: apt.patientId,
          amount: 500,
          tax: 90,
          discount: apt.status === 'NO_SHOW' ? 0 : 50,
          totalAmount: apt.status === 'NO_SHOW' ? 590 : 540,
          invoiceNumber: `INV-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
          description: `Consultation fee - ${apt.reason}`,
          status: apt.status === 'COMPLETED' ? 'PAID' : 'PENDING',
          paidAt: apt.status === 'COMPLETED' ? new Date() : null,
        },
      });
    }
    console.log('✅ 6 Sample appointments created with invoices');
  }

  // Block a couple of slots
  const slotsToBlock = await prisma.timeSlot.findMany({
    where: { status: 'AVAILABLE', date: todayDate },
    take: 2,
  });
  for (const slot of slotsToBlock) {
    await prisma.timeSlot.update({
      where: { id: slot.id },
      data: { status: 'BLOCKED', blockReason: 'Lunch break' },
    });
  }
  console.log('✅ 2 Slots blocked');

  // Sample notifications
  await prisma.notification.createMany({
    data: [
      { userId: patient1.id, title: 'Welcome!', message: 'Welcome to HealthCare Plus Clinic. You can now book appointments online.', channel: 'IN_APP' },
      { userId: patient1.id, title: 'Appointment Reminder', message: 'Your appointment is scheduled for today. Please arrive 10 minutes early.', channel: 'IN_APP' },
      { userId: doctor1.id, title: 'New Appointment', message: 'You have a new appointment scheduled for today.', channel: 'IN_APP' },
      { userId: admin.id, title: 'Daily Summary', message: 'You have 6 appointments scheduled for today.', channel: 'IN_APP' },
    ],
  });
  console.log('✅ Sample notifications created');

  console.log('\n🎉 Seed completed successfully!');
  console.log('\n📋 Login Credentials (Password: Password@123 for all):');
  console.log('   Admin:        admin@clinic.com');
  console.log('   Receptionist: receptionist@clinic.com');
  console.log('   Doctor 1:     dr.mehta@clinic.com');
  console.log('   Doctor 2:     dr.gupta@clinic.com');
  console.log('   Doctor 3:     dr.patel@clinic.com');
  console.log('   Patient 1:    patient1@gmail.com');
  console.log('   Patient 2:    patient2@gmail.com');
  console.log('   Patient 3:    patient3@gmail.com');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
