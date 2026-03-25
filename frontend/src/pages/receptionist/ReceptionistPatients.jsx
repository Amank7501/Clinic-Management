import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Layout from '../../components/Layout';
import Modal from '../../components/Modal';
import { LoadingSpinner, formatDate } from '../../components/Shared';
import { useToast } from '../../components/Toast';
import { patientsAPI } from '../../api/client';
import { FiPlus, FiSearch } from 'react-icons/fi';

export default function ReceptionistPatients() {
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', phone: '', password: 'Patient@123' });
  const toast = useToast();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({ queryKey: ['rec-patients', search], queryFn: () => patientsAPI.getAll({ search }).then(r => r.data) });
  const createMut = useMutation({ mutationFn: (d) => patientsAPI.create(d), onSuccess: () => { toast.success('Patient created!'); qc.invalidateQueries({ queryKey: ['rec-patients'] }); setShowModal(false); setForm({ firstName: '', lastName: '', email: '', phone: '', password: 'Patient@123' }); }, onError: (e) => toast.error(e.response?.data?.error || 'Failed') });

  const update = (k, v) => setForm(p => ({ ...p, [k]: v }));

  return (
    <Layout title="Patients" subtitle="Search and manage patients" actions={<button className="btn btn-primary" onClick={() => setShowModal(true)}><FiPlus /> New Patient</button>}>
      <div className="card">
        <div className="card-header"><h3>Patient List</h3><div className="search-box"><FiSearch /><input className="form-control" placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} /></div></div>
        <div className="card-body">
          {isLoading ? <LoadingSpinner /> : (
            <div className="data-table-wrapper">
              <table className="data-table">
                <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Visits</th><th>Joined</th></tr></thead>
                <tbody>{(data?.patients || []).map(p => (<tr key={p.id}><td style={{ fontWeight: 600 }}>{p.firstName} {p.lastName}</td><td>{p.email}</td><td>{p.phone || '-'}</td><td>{p._count?.patientAppointments || 0}</td><td>{formatDate(p.createdAt)}</td></tr>))}</tbody>
              </table>
            </div>
          )}
        </div>
      </div>
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Add New Patient" footer={<><button className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={() => createMut.mutate(form)}>Create Patient</button></>}>
        <div className="form-row"><div className="form-group"><label>First Name</label><input className="form-control" value={form.firstName} onChange={e => update('firstName', e.target.value)} /></div><div className="form-group"><label>Last Name</label><input className="form-control" value={form.lastName} onChange={e => update('lastName', e.target.value)} /></div></div>
        <div className="form-group"><label>Email</label><input className="form-control" type="email" value={form.email} onChange={e => update('email', e.target.value)} /></div>
        <div className="form-group"><label>Phone</label><input className="form-control" value={form.phone} onChange={e => update('phone', e.target.value)} /></div>
      </Modal>
    </Layout>
  );
}
