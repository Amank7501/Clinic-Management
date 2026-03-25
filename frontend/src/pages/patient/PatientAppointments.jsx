import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Layout from '../../components/Layout';
import { LoadingSpinner, StatusBadge, formatDate, formatTime } from '../../components/Shared';
import { useToast } from '../../components/Toast';
import { useAuth } from '../../contexts/AuthContext';
import { appointmentsAPI } from '../../api/client';
import { FiX, FiCalendar } from 'react-icons/fi';

export default function PatientAppointments() {
  const toast = useToast();
  const qc = useQueryClient();
  const { user } = useAuth();

  const { data, isLoading } = useQuery({ 
    queryKey: ['my-appointments', user?.id], 
    queryFn: () => appointmentsAPI.getByPatientId(user?.id).then(r => r.data),
    enabled: !!user?.id
  });
  
  const cancelMut = useMutation({ 
    mutationFn: (id) => appointmentsAPI.cancel(id), 
    onSuccess: () => { toast.success('Appointment cancelled'); qc.invalidateQueries({ queryKey: ['my-appointments'] }); } 
  });

  const appointments = data?.appointments || [];

  return (
    <Layout title="My Appointments" subtitle="View and manage your appointments">
      <div className="card">
        <div className="card-body">
          {isLoading ? <LoadingSpinner /> : appointments.length === 0 ? (
            <div className="empty-state">
              <FiCalendar size={48} />
              <h3>No appointments found</h3>
              <p>You haven't been scheduled for any appointments yet.</p>
            </div>
          ) : (
            <div className="data-table-wrapper">
              <table className="data-table">
                <thead><tr><th>Date</th><th>Time</th><th>Doctor</th><th>Reason</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>{appointments.map(a => (
                  <tr key={a.id}>
                    <td>{formatDate(a.slot?.date)}</td>
                    <td style={{ fontWeight: 600 }}>{formatTime(a.slot?.startTime)} - {formatTime(a.slot?.endTime)}</td>
                    <td>Dr. {a.doctor?.firstName} {a.doctor?.lastName}<br /><span style={{ fontSize: '0.7rem', color: 'var(--primary-600)' }}>{a.doctor?.specialization}</span></td>
                    <td>{a.reason || '-'}</td>
                    <td><StatusBadge status={a.status} /></td>
                    <td>{a.status === 'SCHEDULED' && <button className="btn btn-danger btn-sm" onClick={() => { if (confirm('Cancel this appointment?')) cancelMut.mutate(a.id); }}><FiX /> Cancel</button>}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
