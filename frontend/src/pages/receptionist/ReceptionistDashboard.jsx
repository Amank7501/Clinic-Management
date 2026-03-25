import { useQuery } from '@tanstack/react-query';
import Layout from '../../components/Layout';
import { StatsCard, LoadingSpinner, StatusBadge, formatDate, formatTime } from '../../components/Shared';
import { appointmentsAPI, patientsAPI } from '../../api/client';
import { FiCalendar, FiUsers, FiClock, FiCheckCircle } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';

export default function ReceptionistDashboard() {
  const navigate = useNavigate();
  const today = new Date().toISOString().split('T')[0];
  const { data: aptsData, isLoading } = useQuery({ queryKey: ['reception-today', today], queryFn: () => appointmentsAPI.getAll({ date: today, limit: 20 }).then(r => r.data) });

  const apts = aptsData?.appointments || [];
  const scheduled = apts.filter(a => a.status === 'SCHEDULED').length;
  const checkedIn = apts.filter(a => a.status === 'CHECKED_IN').length;
  const completed = apts.filter(a => a.status === 'COMPLETED').length;

  if (isLoading) return <Layout title="Dashboard"><LoadingSpinner /></Layout>;

  return (
    <Layout title="Receptionist Dashboard" subtitle="Today's overview" actions={<button className="btn btn-primary" onClick={() => navigate('/receptionist/book')}><FiCalendar /> Book Appointment</button>}>
      <div className="stats-grid">
        <StatsCard icon={<FiCalendar />} label="Today's Appointments" value={apts.length} color="blue" />
        <StatsCard icon={<FiClock />} label="Scheduled" value={scheduled} color="yellow" />
        <StatsCard icon={<FiUsers />} label="Checked In" value={checkedIn} color="teal" />
        <StatsCard icon={<FiCheckCircle />} label="Completed" value={completed} color="green" />
      </div>

      <div className="card">
        <div className="card-header"><h3>Today's Appointment List</h3></div>
        <div className="card-body">
          <div className="data-table-wrapper">
            <table className="data-table">
              <thead><tr><th>Time</th><th>Patient</th><th>Doctor</th><th>Reason</th><th>Status</th></tr></thead>
              <tbody>{apts.map(apt => (
                <tr key={apt.id}>
                  <td style={{ fontWeight: 600 }}>{formatTime(apt.slot?.startTime)} - {formatTime(apt.slot?.endTime)}</td>
                  <td>{apt.patient?.firstName} {apt.patient?.lastName}</td>
                  <td>Dr. {apt.doctor?.firstName} {apt.doctor?.lastName}</td>
                  <td>{apt.reason || '-'}</td>
                  <td><StatusBadge status={apt.status} /></td>
                </tr>
              ))}{apts.length === 0 && <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No appointments today</td></tr>}</tbody>
            </table>
          </div>
        </div>
      </div>
    </Layout>
  );
}
