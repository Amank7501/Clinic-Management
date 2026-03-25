import { useAuth } from '../contexts/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  FiHome, FiCalendar, FiUsers, FiUserPlus, FiSettings, FiBarChart2,
  FiClock, FiFileText, FiDollarSign, FiBell, FiLogOut, FiActivity, FiClipboard
} from 'react-icons/fi';

const navConfig = {
  ADMIN: [
    { to: '/admin', label: 'Dashboard', icon: FiHome, section: 'Main' },
    { to: '/admin/doctors', label: 'Manage Doctors', icon: FiUserPlus, section: 'Management' },
    { to: '/admin/staff', label: 'Manage Staff', icon: FiUsers, section: 'Management' },
    { to: '/admin/patients', label: 'Patients', icon: FiClipboard, section: 'Management' },
    { to: '/admin/appointments', label: 'Appointments', icon: FiCalendar, section: 'Operations' },
    { to: '/admin/analytics', label: 'Analytics', icon: FiBarChart2, section: 'Operations' },
    { to: '/admin/billing', label: 'Billing', icon: FiDollarSign, section: 'Operations' },
    { to: '/admin/notifications', label: 'Notifications', icon: FiBell, section: 'Settings' },
  ],
  RECEPTIONIST: [
    { to: '/receptionist', label: 'Dashboard', icon: FiHome, section: 'Main' },
    { to: '/receptionist/book', label: 'Book Appointment', icon: FiCalendar, section: 'Appointments' },
    { to: '/receptionist/appointments', label: 'Daily List', icon: FiClock, section: 'Appointments' },
    { to: '/receptionist/patients', label: 'Patients', icon: FiUsers, section: 'Management' },
    { to: '/receptionist/billing', label: 'Billing', icon: FiDollarSign, section: 'Billing' },
    { to: '/receptionist/notifications', label: 'Notifications', icon: FiBell, section: 'Settings' },
  ],
  DOCTOR: [
    { to: '/doctor', label: 'Dashboard', icon: FiHome, section: 'Main' },
    { to: '/doctor/schedule', label: 'My Schedule', icon: FiCalendar, section: 'Schedule' },
    { to: '/doctor/appointments', label: 'Appointments', icon: FiClock, section: 'Schedule' },
    { to: '/doctor/availability', label: 'Availability', icon: FiSettings, section: 'Settings' },
    { to: '/doctor/notifications', label: 'Notifications', icon: FiBell, section: 'Settings' },
  ],
  PATIENT: [
    { to: '/patient', label: 'Dashboard', icon: FiHome, section: 'Main' },
    { to: '/patient/appointments', label: 'My Appointments', icon: FiClock, section: 'Appointments' },
    { to: '/patient/prescriptions', label: 'Prescriptions', icon: FiFileText, section: 'Records' },
    { to: '/patient/notifications', label: 'Notifications', icon: FiBell, section: 'Settings' },
  ],
};

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  if (!user) return null;
  const links = navConfig[user.role] || [];
  const sections = [...new Set(links.map((l) => l.section))];

  const initials = `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`.toUpperCase();
  const roleLabel = { ADMIN: 'Clinic Owner', RECEPTIONIST: 'Receptionist', DOCTOR: 'Doctor', PATIENT: 'Patient' };

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-brand-icon">H+</div>
        <div className="sidebar-brand-text">
          <h2>HealthCare Plus</h2>
          <span>Clinic Management</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        {sections.map((section) => (
          <div key={section}>
            <div className="sidebar-section-title">{section}</div>
            {links
              .filter((l) => l.section === section)
              .map((link) => (
                <button
                  key={link.to}
                  className={`sidebar-link ${location.pathname === link.to ? 'active' : ''}`}
                  onClick={() => navigate(link.to)}
                >
                  <link.icon />
                  {link.label}
                </button>
              ))}
          </div>
        ))}
      </nav>

      <div className="sidebar-user">
        <div className="sidebar-avatar">{initials}</div>
        <div className="sidebar-user-info">
          <p>{user.firstName} {user.lastName}</p>
          <span>{roleLabel[user.role]}</span>
        </div>
        <button className="btn-ghost btn-icon" onClick={handleLogout} title="Logout">
          <FiLogOut />
        </button>
      </div>
    </aside>
  );
}
