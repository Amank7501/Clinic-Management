import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Layout from '../../components/Layout';
import { LoadingSpinner, StatusBadge, formatDate, formatTime } from '../../components/Shared';
import { useToast } from '../../components/Toast';
import { appointmentsAPI } from '../../api/client';
import { FiCheck, FiX, FiUserCheck } from 'react-icons/fi';

export default function DailyAppointments() {
  const today = new Date().toISOString().split('T')[0];
  const [date, setDate] = useState(today);
  const toast = useToast();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({ queryKey: ['daily-appointments', date], queryFn: () => appointmentsAPI.getAll({ date }).then(r => r.data) });
  const statusMut = useMutation({ mutationFn: ({ id, status }) => appointmentsAPI.updateStatus(id, { status }), onSuccess: () => { toast.success('Status updated'); qc.invalidateQueries({ queryKey: ['daily-appointments'] }); } });
  const checkInMut = useMutation({ mutationFn: (id) => appointmentsAPI.checkIn(id), onSuccess: () => { toast.success('Patient checked in'); qc.invalidateQueries({ queryKey: ['daily-appointments'] }); } });
  const cancelMut = useMutation({ mutationFn: (id) => appointmentsAPI.cancel(id), onSuccess: () => { toast.success('Appointment cancelled'); qc.invalidateQueries({ queryKey: ['daily-appointments'] }); } });

  return (
    <Layout title="Daily Appointments" subtitle="Manage today's schedule">
      <div className="flex gap-3 mb-4 items-center">
        <input type="date" className="form-control" style={{ maxWidth: 200 }} value={date} onChange={e => setDate(e.target.value)} />
        <span className="text-sm text-muted">{data?.total || 0} appointments</span>
      </div>
      <div className="card">
        <div className="card-body">
          {isLoading ? <LoadingSpinner /> : (
            <div className="data-table-wrapper">
              <table className="data-table">
                <thead><tr><th>Time</th><th>Patient</th><th>Doctor</th><th>Reason</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>{(data?.appointments || []).map(a => (
                  <tr key={a.id}>
                    <td style={{ fontWeight: 600 }}>{formatTime(a.slot?.startTime)}</td>
                    <td>{a.patient?.firstName} {a.patient?.lastName}<br /><span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{a.patient?.phone}</span></td>
                    <td>Dr. {a.doctor?.firstName} {a.doctor?.lastName}</td>
                    <td>{a.reason || '-'}</td>
                    <td><StatusBadge status={a.status} /></td>
                    <td className="flex gap-2">
                      {a.status === 'SCHEDULED' && <><button className="btn btn-success btn-sm" onClick={() => checkInMut.mutate(a.id)} title="Check In"><FiUserCheck /> Check In</button><button className="btn btn-danger btn-sm" onClick={() => cancelMut.mutate(a.id)}><FiX /> Cancel</button></>}
                      {a.status === 'CHECKED_IN' && <button className="btn btn-primary btn-sm" onClick={() => statusMut.mutate({ id: a.id, status: 'COMPLETED' })}><FiCheck /> Complete</button>}
                      {a.status === 'SCHEDULED' && <button className="btn btn-warning btn-sm" onClick={() => statusMut.mutate({ id: a.id, status: 'NO_SHOW' })}>No Show</button>}
                    </td>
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
