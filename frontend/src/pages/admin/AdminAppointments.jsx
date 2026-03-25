import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Layout from '../../components/Layout';
import { LoadingSpinner, StatusBadge, formatDate, formatTime } from '../../components/Shared';
import { useToast } from '../../components/Toast';
import { appointmentsAPI } from '../../api/client';

export default function AdminAppointments() {
  const [status, setStatus] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const toast = useToast();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({ queryKey: ['admin-appointments', status, date], queryFn: () => appointmentsAPI.getAll({ status: status || undefined, date }).then(r => r.data) });

  const cancelMut = useMutation({ mutationFn: (id) => appointmentsAPI.cancel(id), onSuccess: () => { toast.success('Appointment cancelled'); qc.invalidateQueries({ queryKey: ['admin-appointments'] }); } });

  return (
    <Layout title="Appointments" subtitle="Manage all clinic appointments">
      <div className="flex gap-3 mb-4">
        <input type="date" className="form-control" style={{ maxWidth: 180 }} value={date} onChange={e => setDate(e.target.value)} />
        <select className="form-control" style={{ maxWidth: 180 }} value={status} onChange={e => setStatus(e.target.value)}>
          <option value="">All Statuses</option>
          {['SCHEDULED', 'CHECKED_IN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'NO_SHOW'].map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        <div className="card-body">
          {isLoading ? <LoadingSpinner /> : (
            <div className="data-table-wrapper">
              <table className="data-table">
                <thead><tr><th>Patient</th><th>Doctor</th><th>Date</th><th>Time</th><th>Reason</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>{(data?.appointments || []).map(a => (
                  <tr key={a.id}>
                    <td>{a.patient?.firstName} {a.patient?.lastName}</td>
                    <td>Dr. {a.doctor?.firstName} {a.doctor?.lastName}</td>
                    <td>{formatDate(a.slot?.date)}</td>
                    <td>{formatTime(a.slot?.startTime)}</td>
                    <td>{a.reason || '-'}</td>
                    <td><StatusBadge status={a.status} /></td>
                    <td>{a.status === 'SCHEDULED' && <button className="btn btn-danger btn-sm" onClick={() => cancelMut.mutate(a.id)}>Cancel</button>}</td>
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
