const prisma = require('../config/db');

exports.getOverview = async (req, res, next) => {
  try {
    const today = new Date();
    const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    const [
      totalDoctors,
      totalPatients,
      totalAppointments,
      todayAppointments,
      monthAppointments,
      noShows,
      revenue,
      pendingInvoices,
    ] = await Promise.all([
      prisma.user.count({ where: { role: 'DOCTOR', isActive: true } }),
      prisma.user.count({ where: { role: 'PATIENT' } }),
      prisma.appointment.count(),
      prisma.appointment.count({
        where: { slot: { date: { gte: startOfDay } }, status: { not: 'CANCELLED' } },
      }),
      prisma.appointment.count({
        where: { createdAt: { gte: startOfMonth }, status: { not: 'CANCELLED' } },
      }),
      prisma.appointment.count({ where: { status: 'NO_SHOW' } }),
      prisma.invoice.aggregate({
        _sum: { totalAmount: true },
        where: { status: 'PAID' },
      }),
      prisma.invoice.count({ where: { status: 'PENDING' } }),
    ]);

    res.json({
      overview: {
        totalDoctors,
        totalPatients,
        totalAppointments,
        todayAppointments,
        monthAppointments,
        noShows,
        totalRevenue: revenue._sum.totalAmount || 0,
        pendingInvoices,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.getDoctorUtilization = async (req, res, next) => {
  try {
    const doctors = await prisma.user.findMany({
      where: { role: 'DOCTOR', isActive: true },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        specialization: true,
        _count: {
          select: {
            doctorAppointments: true,
            doctorSlots: true,
          },
        },
        doctorAppointments: {
          where: { status: 'COMPLETED' },
          select: { id: true },
        },
      },
    });

    const utilization = doctors.map((doc) => ({
      id: doc.id,
      name: `Dr. ${doc.firstName} ${doc.lastName}`,
      specialization: doc.specialization,
      totalSlots: doc._count.doctorSlots,
      totalAppointments: doc._count.doctorAppointments,
      completedAppointments: doc.doctorAppointments.length,
      utilization: doc._count.doctorSlots > 0
        ? Math.round((doc._count.doctorAppointments / doc._count.doctorSlots) * 100)
        : 0,
    }));

    res.json({ utilization });
  } catch (error) {
    next(error);
  }
};

exports.getRevenueOverTime = async (req, res, next) => {
  try {
    const { period = '30' } = req.query;
    const days = parseInt(period);
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const invoices = await prisma.invoice.findMany({
      where: { status: 'PAID', paidAt: { gte: startDate } },
      orderBy: { paidAt: 'asc' },
      select: { totalAmount: true, paidAt: true },
    });

    // Group by date
    const revenueByDate = {};
    invoices.forEach((inv) => {
      const dateKey = inv.paidAt.toISOString().split('T')[0];
      revenueByDate[dateKey] = (revenueByDate[dateKey] || 0) + inv.totalAmount;
    });

    const revenueData = Object.entries(revenueByDate).map(([date, amount]) => ({
      date,
      amount,
    }));

    res.json({ revenue: revenueData });
  } catch (error) {
    next(error);
  }
};

exports.getAppointmentStats = async (req, res, next) => {
  try {
    const { period = '7' } = req.query;
    const days = parseInt(period);
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const appointments = await prisma.appointment.findMany({
      where: { createdAt: { gte: startDate } },
      select: { status: true, createdAt: true },
    });

    // Group by date
    const statsByDate = {};
    appointments.forEach((apt) => {
      const dateKey = apt.createdAt.toISOString().split('T')[0];
      if (!statsByDate[dateKey]) {
        statsByDate[dateKey] = { date: dateKey, total: 0, completed: 0, cancelled: 0, noShow: 0 };
      }
      statsByDate[dateKey].total++;
      if (apt.status === 'COMPLETED') statsByDate[dateKey].completed++;
      if (apt.status === 'CANCELLED') statsByDate[dateKey].cancelled++;
      if (apt.status === 'NO_SHOW') statsByDate[dateKey].noShow++;
    });

    res.json({ stats: Object.values(statsByDate) });
  } catch (error) {
    next(error);
  }
};

exports.exportReport = async (req, res, next) => {
  try {
    const { type = 'appointments', startDate, endDate } = req.query;
    const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate) : new Date();

    let data = [];
    let headers = [];

    if (type === 'appointments') {
      headers = ['Date', 'Time', 'Patient', 'Doctor', 'Status', 'Reason'];
      const appointments = await prisma.appointment.findMany({
        where: { createdAt: { gte: start, lte: end } },
        include: {
          patient: { select: { firstName: true, lastName: true } },
          doctor: { select: { firstName: true, lastName: true } },
          slot: true,
        },
        orderBy: { createdAt: 'desc' },
      });
      data = appointments.map((a) => [
        a.slot.date.toISOString().split('T')[0],
        a.slot.startTime,
        `${a.patient.firstName} ${a.patient.lastName}`,
        `Dr. ${a.doctor.firstName} ${a.doctor.lastName}`,
        a.status,
        a.reason || '',
      ]);
    } else if (type === 'revenue') {
      headers = ['Invoice#', 'Date', 'Patient', 'Amount', 'Tax', 'Discount', 'Total', 'Status'];
      const invoices = await prisma.invoice.findMany({
        where: { createdAt: { gte: start, lte: end } },
        include: { patient: { select: { firstName: true, lastName: true } } },
        orderBy: { createdAt: 'desc' },
      });
      data = invoices.map((i) => [
        i.invoiceNumber,
        i.createdAt.toISOString().split('T')[0],
        `${i.patient.firstName} ${i.patient.lastName}`,
        i.amount,
        i.tax,
        i.discount,
        i.totalAmount,
        i.status,
      ]);
    }

    // Generate CSV
    const csv = [headers.join(','), ...data.map((row) => row.join(','))].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=${type}_report_${Date.now()}.csv`);
    res.send(csv);
  } catch (error) {
    next(error);
  }
};
