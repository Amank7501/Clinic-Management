import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Layout from '../../components/Layout';
import Modal from '../../components/Modal';
import { LoadingSpinner, StatusBadge, formatDate, formatTime } from '../../components/Shared';
import { useToast } from '../../components/Toast';
import { appointmentsAPI, prescriptionsAPI } from '../../api/client';

export default function DoctorAppointments() {
  const [status, setStatus] = useState('');
  const [showRx, setShowRx] = useState(false);
  const [selectedApt, setSelectedApt] = useState(null);
  const [rxForm, setRxForm] = useState({ diagnosis: '', medications: '', notes: '' });
  const toast = useToast();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({ queryKey: ['doc-appointments', status], queryFn: () => appointmentsAPI.getAll({ status: status || undefined }).then(r => r.data) });
  const statusMut = useMutation({ mutationFn: ({ id, status }) => appointmentsAPI.updateStatus(id, { status }), onSuccess: () => { toast.success('Status updated'); qc.invalidateQueries(); } });
  const rxMut = useMutation({ mutationFn: (d) => prescriptionsAPI.create(d), onSuccess: () => { toast.success('Prescription saved!'); setShowRx(false); qc.invalidateQueries(); }, onError: (e) => toast.error(e.response?.data?.error || 'Failed') });

  const openRx = (apt) => {
    setSelectedApt(apt);
    setRxForm({ diagnosis: apt.prescription?.diagnosis || '', medications: apt.prescription?.medications || '', notes: apt.prescription?.notes || '' });
    setShowRx(true);
  };

  return (
    <Layout title="My Appointments" subtitle="View and manage your appointments">
      <div className="flex gap-3 mb-4">
        <select className="form-control" style={{ maxWidth: 180 }} value={status} onChange={e => setStatus(e.target.value)}>
          <option value="">All</option>{['SCHEDULED', 'CHECKED_IN', 'COMPLETED', 'NO_SHOW'].map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card"><div className="card-body">
        {isLoading ? <LoadingSpinner /> : (
          <div className="data-table-wrapper">
            <table className="data-table">
              <thead><tr><th>Date</th><th>Time</th><th>Patient</th><th>Reason</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>{(data?.appointments || []).map(a => (
                <tr key={a.id}>
                  <td>{formatDate(a.slot?.date)}</td>
                  <td style={{ fontWeight: 600 }}>{formatTime(a.slot?.startTime)}</td>
                  <td>{a.patient?.firstName} {a.patient?.lastName}</td>
                  <td>{a.reason || '-'}</td>
                  <td><StatusBadge status={a.status} /></td>
                  <td className="flex gap-2">
                    {['SCHEDULED', 'CHECKED_IN'].includes(a.status) && <button className="btn btn-success btn-sm" onClick={() => statusMut.mutate({ id: a.id, status: 'COMPLETED' })}>Complete</button>}
                    <button className="btn btn-outline btn-sm" onClick={() => openRx(a)}>Rx</button>
                  </td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </div></div>
      <Modal isOpen={showRx} onClose={() => setShowRx(false)} title={`Prescription — ${selectedApt?.patient?.firstName} ${selectedApt?.patient?.lastName}`} size="lg" footer={<><button className="btn btn-outline" onClick={() => setShowRx(false)}>Cancel</button><button className="btn btn-primary" onClick={() => rxMut.mutate({ appointmentId: selectedApt?.id, ...rxForm })}>Save Prescription</button></>}>
        <div className="form-group"><label>Diagnosis</label><textarea className="form-control" rows={2} value={rxForm.diagnosis} onChange={e => setRxForm(p => ({ ...p, diagnosis: e.target.value }))} placeholder="Diagnosis..." /></div>
        <div className="form-group"><label>Medications</label><textarea className="form-control" rows={3} value={rxForm.medications} onChange={e => setRxForm(p => ({ ...p, medications: e.target.value }))} placeholder="Medication details (name, dosage, duration)..." /></div>
        <div className="form-group"><label>Notes</label><textarea className="form-control" rows={2} value={rxForm.notes} onChange={e => setRxForm(p => ({ ...p, notes: e.target.value }))} placeholder="Additional notes..." /></div>
      </Modal>
    </Layout>
  );
}
