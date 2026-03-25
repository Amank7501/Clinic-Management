import { useQuery } from '@tanstack/react-query';
import Layout from '../../components/Layout';
import { StatsCard, LoadingSpinner, StatusBadge, formatDate, formatTime } from '../../components/Shared';
import { analyticsAPI, appointmentsAPI } from '../../api/client';
import { FiUsers, FiCalendar, FiDollarSign, FiAlertTriangle, FiActivity, FiUserCheck } from 'react-icons/fi';

export default function AdminDashboard() {
  const { data: overview, isLoading } = useQuery({ queryKey: ['analytics-overview'], queryFn: () => analyticsAPI.getOverview().then(r => r.data) });
  const { data: aptsData } = useQuery({ queryKey: ['recent-appointments'], queryFn: () => appointmentsAPI.getAll({ limit: 8 }).then(r => r.data) });

  if (isLoading) return <Layout title="Dashboard"><LoadingSpinner /></Layout>;

  const stats = overview?.overview || {};
  const appointments = aptsData?.appointments || [];

  return (
    <Layout title="Admin Dashboard" subtitle="Welcome back! Here's your clinic overview.">
      <div className="stats-grid">
        <StatsCard icon={<FiUsers />} label="Total Doctors" value={stats.totalDoctors || 0} color="blue" />
        <StatsCard icon={<FiUserCheck />} label="Total Patients" value={stats.totalPatients || 0} color="teal" />
        <StatsCard icon={<FiCalendar />} label="Today's Appointments" value={stats.todayAppointments || 0} color="green" />
        <StatsCard icon={<FiActivity />} label="This Month" value={stats.monthAppointments || 0} color="yellow" />
        <StatsCard icon={<FiDollarSign />} label="Total Revenue" value={`₹${(stats.totalRevenue || 0).toLocaleString()}`} color="green" />
        <StatsCard icon={<FiAlertTriangle />} label="No Shows" value={stats.noShows || 0} color="red" />
      </div>

      <div className="card">
        <div className="card-header"><h3>Recent Appointments</h3></div>
        <div className="card-body">
          <div className="data-table-wrapper">
            <table className="data-table">
              <thead><tr><th>Patient</th><th>Doctor</th><th>Date</th><th>Time</th><th>Status</th></tr></thead>
              <tbody>
                {appointments.map(apt => (
                  <tr key={apt.id}>
                    <td>{apt.patient?.firstName} {apt.patient?.lastName}</td>
                    <td>Dr. {apt.doctor?.firstName} {apt.doctor?.lastName}</td>
                    <td>{formatDate(apt.slot?.date)}</td>
                    <td>{formatTime(apt.slot?.startTime)}</td>
                    <td><StatusBadge status={apt.status} /></td>
                  </tr>
                ))}
                {appointments.length === 0 && <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No appointments found</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Layout>
  );
}
