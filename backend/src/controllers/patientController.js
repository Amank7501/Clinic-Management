const prisma = require('../config/db');
const { AppError } = require('../middleware/errorHandler');

exports.getPatients = async (req, res, next) => {
  try {
    const { search, page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where = { role: 'PATIENT' };
    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [patients, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: parseInt(limit),
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          phone: true,
          createdAt: true,
          isActive: true,
          _count: { select: { patientAppointments: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count({ where }),
    ]);

    res.json({ patients, total, page: parseInt(page), totalPages: Math.ceil(total / parseInt(limit)) });
  } catch (error) {
    next(error);
  }
};

exports.getPatientById = async (req, res, next) => {
  try {
    const patient = await prisma.user.findUnique({
      where: { id: req.params.id },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        createdAt: true,
        isActive: true,
        patientAppointments: {
          orderBy: { createdAt: 'desc' },
          take: 20,
          include: {
            doctor: { select: { id: true, firstName: true, lastName: true, specialization: true } },
            slot: true,
            prescription: true,
            invoice: true,
          },
        },
      },
    });

    if (!patient) throw new AppError('Patient not found.', 404);
    res.json({ patient });
  } catch (error) {
    next(error);
  }
};

exports.createPatient = async (req, res, next) => {
  try {
    const bcrypt = require('bcryptjs');
    const { email, firstName, lastName, phone, password } = req.body;

    if (!email || !firstName || !lastName) {
      throw new AppError('Email, first name, and last name are required.', 400);
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) throw new AppError('A user with this email already exists.', 409);

    const clinic = await prisma.clinic.findFirst();
    const hashedPassword = await bcrypt.hash(password || 'Patient@123', 12);

    const patient = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        firstName,
        lastName,
        phone,
        role: 'PATIENT',
        clinicId: clinic.id,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        createdAt: true,
      },
    });

    res.status(201).json({ patient });
  } catch (error) {
    next(error);
  }
};

exports.getPatientPrescriptions = async (req, res, next) => {
  try {
    const { id } = req.params;
    const actualId = req.user.role === 'PATIENT' ? req.user.id : id;

    const prescriptions = await prisma.prescription.findMany({
      where: { patientId: actualId },
      orderBy: { createdAt: 'desc' },
      include: {
        doctor: { select: { id: true, firstName: true, lastName: true, specialization: true } },
        appointment: { include: { slot: true } },
      },
    });

    res.json({ prescriptions });
  } catch (error) {
    next(error);
  }
};

exports.getDoctors = async (req, res, next) => {
  try {
    const doctors = await prisma.user.findMany({
      where: { role: 'DOCTOR', isActive: true },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        specialization: true,
        email: true,
        phone: true,
        _count: { select: { doctorAppointments: true } },
      },
      orderBy: { firstName: 'asc' },
    });

    res.json({ doctors });
  } catch (error) {
    next(error);
  }
};
