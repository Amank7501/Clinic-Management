import { Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import { io } from 'socket.io-client';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from './contexts/AuthContext';
import { ToastProvider, useToast } from './components/Toast';
import { LoadingSpinner } from './components/Shared';

// Auth
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

// Admin
import AdminDashboard from './pages/admin/AdminDashboard';
import ManageDoctors from './pages/admin/ManageDoctors';
import ManageStaff from './pages/admin/ManageStaff';
import AdminPatients from './pages/admin/AdminPatients';
import AdminAppointments from './pages/admin/AdminAppointments';
import Analytics from './pages/admin/Analytics';
import AdminBilling from './pages/admin/AdminBilling';

// Receptionist
import ReceptionistDashboard from './pages/receptionist/ReceptionistDashboard';
import BookAppointment from './pages/receptionist/BookAppointment';
import DailyAppointments from './pages/receptionist/DailyAppointments';
import ReceptionistPatients from './pages/receptionist/ReceptionistPatients';
import ReceptionistBilling from './pages/receptionist/ReceptionistBilling';

// Doctor
import DoctorDashboard from './pages/doctor/DoctorDashboard';
import DoctorSchedule from './pages/doctor/DoctorSchedule';
import DoctorAppointments from './pages/doctor/DoctorAppointments';
import DoctorAvailability from './pages/doctor/DoctorAvailability';

// Patient
import PatientDashboard from './pages/patient/PatientDashboard';
import PatientAppointments from './pages/patient/PatientAppointments';
import PatientPrescriptions from './pages/patient/PatientPrescriptions';

// Shared
import NotificationsPage from './pages/shared/NotificationsPage';

function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner />;
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const roleRoutes = { ADMIN: '/admin', RECEPTIONIST: '/receptionist', DOCTOR: '/doctor', PATIENT: '/patient' };
    return <Navigate to={roleRoutes[user.role] || '/login'} replace />;
  }
  return children;
}

function GlobalSocket() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const toast = useToast();

  useEffect(() => {
    if (!user) return;
    
    // Connect to backend websocket
    const socket = io('http://localhost:5001');

    socket.on('connect', () => {
      socket.emit('joinRoom', user.id);
      if (user.clinicId) socket.emit('joinClinic', user.clinicId);
    });

    socket.on('newNotification', (notif) => {
      qc.invalidateQueries({ queryKey: ['notifications'] });
      // Only toast if it's not IN_APP spam, or we can just toast everything here
      toast.info(notif.title || 'New Notification');
    });

    socket.on('appointmentCreated', () => qc.invalidateQueries({ queryKey: ['appointments'] }));
    socket.on('appointmentRescheduled', () => qc.invalidateQueries({ queryKey: ['appointments'] }));
    socket.on('appointmentCancelled', () => qc.invalidateQueries({ queryKey: ['appointments'] }));
    socket.on('appointmentStatusUpdated', () => qc.invalidateQueries({ queryKey: ['appointments'] }));
    socket.on('slotUpdated', () => qc.invalidateQueries({ queryKey: ['slots'] }));

    return () => socket.disconnect();
  }, [user, qc, toast]);

  return null;
}

export default function App() {
  const { user, loading } = useAuth();

  if (loading) return <LoadingSpinner />;

  return (
    <ToastProvider>
      <GlobalSocket />
      <Routes>
        {/* Public */}
        <Route path="/login" element={user ? <Navigate to={`/${user.role.toLowerCase()}`} replace /> : <LoginPage />} />
        <Route path="/register" element={user ? <Navigate to={`/${user.role.toLowerCase()}`} replace /> : <RegisterPage />} />

        {/* Admin */}
        <Route path="/admin" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminDashboard /></ProtectedRoute>} />
        <Route path="/admin/doctors" element={<ProtectedRoute allowedRoles={['ADMIN']}><ManageDoctors /></ProtectedRoute>} />
        <Route path="/admin/staff" element={<ProtectedRoute allowedRoles={['ADMIN']}><ManageStaff /></ProtectedRoute>} />
        <Route path="/admin/patients" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminPatients /></ProtectedRoute>} />
        <Route path="/admin/appointments" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminAppointments /></ProtectedRoute>} />
        <Route path="/admin/analytics" element={<ProtectedRoute allowedRoles={['ADMIN']}><Analytics /></ProtectedRoute>} />
        <Route path="/admin/billing" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminBilling /></ProtectedRoute>} />
        <Route path="/admin/notifications" element={<ProtectedRoute allowedRoles={['ADMIN']}><NotificationsPage /></ProtectedRoute>} />

        {/* Receptionist */}
        <Route path="/receptionist" element={<ProtectedRoute allowedRoles={['RECEPTIONIST']}><ReceptionistDashboard /></ProtectedRoute>} />
        <Route path="/receptionist/book" element={<ProtectedRoute allowedRoles={['RECEPTIONIST']}><BookAppointment /></ProtectedRoute>} />
        <Route path="/receptionist/appointments" element={<ProtectedRoute allowedRoles={['RECEPTIONIST']}><DailyAppointments /></ProtectedRoute>} />
        <Route path="/receptionist/patients" element={<ProtectedRoute allowedRoles={['RECEPTIONIST']}><ReceptionistPatients /></ProtectedRoute>} />
        <Route path="/receptionist/billing" element={<ProtectedRoute allowedRoles={['RECEPTIONIST']}><ReceptionistBilling /></ProtectedRoute>} />
        <Route path="/receptionist/notifications" element={<ProtectedRoute allowedRoles={['RECEPTIONIST']}><NotificationsPage /></ProtectedRoute>} />

        {/* Doctor */}
        <Route path="/doctor" element={<ProtectedRoute allowedRoles={['DOCTOR']}><DoctorDashboard /></ProtectedRoute>} />
        <Route path="/doctor/schedule" element={<ProtectedRoute allowedRoles={['DOCTOR']}><DoctorSchedule /></ProtectedRoute>} />
        <Route path="/doctor/appointments" element={<ProtectedRoute allowedRoles={['DOCTOR']}><DoctorAppointments /></ProtectedRoute>} />
        <Route path="/doctor/availability" element={<ProtectedRoute allowedRoles={['DOCTOR']}><DoctorAvailability /></ProtectedRoute>} />
        <Route path="/doctor/notifications" element={<ProtectedRoute allowedRoles={['DOCTOR']}><NotificationsPage /></ProtectedRoute>} />

        {/* Patient */}
        <Route path="/patient" element={<ProtectedRoute allowedRoles={['PATIENT']}><PatientDashboard /></ProtectedRoute>} />
        <Route path="/patient/appointments" element={<ProtectedRoute allowedRoles={['PATIENT']}><PatientAppointments /></ProtectedRoute>} />
        <Route path="/patient/prescriptions" element={<ProtectedRoute allowedRoles={['PATIENT']}><PatientPrescriptions /></ProtectedRoute>} />
        <Route path="/patient/notifications" element={<ProtectedRoute allowedRoles={['PATIENT']}><NotificationsPage /></ProtectedRoute>} />

        {/* Default */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </ToastProvider>
  );
}
