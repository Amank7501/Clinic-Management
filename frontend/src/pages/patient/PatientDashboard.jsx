import { useQuery } from '@tanstack/react-query';
import Layout from '../../components/Layout';
import { StatsCard, LoadingSpinner, StatusBadge, formatDate, formatTime } from '../../components/Shared';
import { appointmentsAPI } from '../../api/client';
import { FiCalendar, FiClock, FiFileText } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';

export default function PatientDashboard() {
  const navigate = useNavigate();
  const { data, isLoading } = useQuery({ queryKey: ['patient-appointments'], queryFn: () => appointmentsAPI.getAll({ limit: 10 }).then(r => r.data) });

  const apts = data?.appointments || [];
  const upcoming = apts.filter(a => a.status === 'SCHEDULED' || a.status === 'CHECKED_IN');
  const completed = apts.filter(a => a.status === 'COMPLETED');

  if (isLoading) return <Layout title="Dashboard"><LoadingSpinner /></Layout>;

  return (
    <Layout title="Patient Dashboard" subtitle="Your health appointments at a glance">
      <div className="stats-grid">
        <StatsCard icon={<FiClock />} label="Upcoming" value={upcoming.length} color="blue" />
        <StatsCard icon={<FiCalendar />} label="Total Visits" value={apts.length} color="teal" />
        <StatsCard icon={<FiFileText />} label="Prescriptions" value={completed.length} color="green" />
      </div>

      {upcoming.length > 0 && (
        <div className="card mb-4">
          <div className="card-header"><h3>Upcoming Appointments</h3></div>
          <div className="card-body">
            {upcoming.map(a => (
              <div key={a.id} style={{ padding: 16, border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', marginBottom: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <p style={{ fontWeight: 600 }}>Dr. {a.doctor?.firstName} {a.doctor?.lastName}</p>
                  <p style={{ fontSize: '0.8rem', color: 'var(--primary-600)' }}>{a.doctor?.specialization}</p>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>{formatDate(a.slot?.date)} at {formatTime(a.slot?.startTime)}</p>
                </div>
                <StatusBadge status={a.status} />
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-header"><h3>Recent Visits</h3></div>
        <div className="card-body">
          <div className="data-table-wrapper">
            <table className="data-table">
              <thead><tr><th>Date</th><th>Doctor</th><th>Reason</th><th>Status</th></tr></thead>
              <tbody>{apts.map(a => (
                <tr key={a.id}><td>{formatDate(a.slot?.date)}</td><td>Dr. {a.doctor?.firstName} {a.doctor?.lastName}</td><td>{a.reason || '-'}</td><td><StatusBadge status={a.status} /></td></tr>
              ))}{apts.length === 0 && <tr><td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No appointments yet</td></tr>}</tbody>
            </table>
          </div>
        </div>
      </div>
    </Layout>
  );
}
