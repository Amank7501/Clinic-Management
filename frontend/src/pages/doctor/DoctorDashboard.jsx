import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Layout from '../../components/Layout';
import { StatsCard, LoadingSpinner, StatusBadge, formatDate, formatTime } from '../../components/Shared';
import { useToast } from '../../components/Toast';
import { useAuth } from '../../contexts/AuthContext';
import { appointmentsAPI } from '../../api/client';
import { FiCalendar, FiClock, FiCheckCircle, FiAlertTriangle } from 'react-icons/fi';

export default function DoctorDashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const today = new Date().toISOString().split('T')[0];

  const { data, isLoading } = useQuery({ queryKey: ['doctor-today', today], queryFn: () => appointmentsAPI.getAll({ date: today }).then(r => r.data) });
  const statusMut = useMutation({ mutationFn: ({ id, status, notes }) => appointmentsAPI.updateStatus(id, { status, notes }), onSuccess: () => { toast.success('Updated'); qc.invalidateQueries(); } });

  const apts = data?.appointments || [];
  const scheduled = apts.filter(a => a.status === 'SCHEDULED').length;
  const completed = apts.filter(a => a.status === 'COMPLETED').length;
  const noShows = apts.filter(a => a.status === 'NO_SHOW').length;

  if (isLoading) return <Layout title="Dashboard"><LoadingSpinner /></Layout>;

  return (
    <Layout title={`Welcome, Dr. ${user?.firstName}`} subtitle="Today's schedule overview">
      <div className="stats-grid">
        <StatsCard icon={<FiCalendar />} label="Total Today" value={apts.length} color="blue" />
        <StatsCard icon={<FiClock />} label="Remaining" value={scheduled} color="yellow" />
        <StatsCard icon={<FiCheckCircle />} label="Completed" value={completed} color="green" />
        <StatsCard icon={<FiAlertTriangle />} label="No Shows" value={noShows} color="red" />
      </div>
      <div className="card">
        <div className="card-header"><h3>Today's Patients</h3></div>
        <div className="card-body">
          <div className="data-table-wrapper">
            <table className="data-table">
              <thead><tr><th>Time</th><th>Patient</th><th>Reason</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>{apts.map(a => (
                <tr key={a.id}>
                  <td style={{ fontWeight: 600 }}>{formatTime(a.slot?.startTime)}</td>
                  <td>{a.patient?.firstName} {a.patient?.lastName}<br/><span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{a.patient?.phone}</span></td>
                  <td>{a.reason || '-'}</td>
                  <td><StatusBadge status={a.status} /></td>
                  <td className="flex gap-2">
                    {['SCHEDULED', 'CHECKED_IN'].includes(a.status) && <button className="btn btn-success btn-sm" onClick={() => statusMut.mutate({ id: a.id, status: 'COMPLETED' })}>Complete</button>}
                    {a.status === 'SCHEDULED' && <button className="btn btn-warning btn-sm" onClick={() => statusMut.mutate({ id: a.id, status: 'NO_SHOW' })}>No Show</button>}
                  </td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </div>
      </div>
    </Layout>
  );
}
