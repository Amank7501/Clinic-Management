import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Layout from '../../components/Layout';
import Modal from '../../components/Modal';
import { LoadingSpinner } from '../../components/Shared';
import { useToast } from '../../components/Toast';
import { adminAPI } from '../../api/client';
import { FiPlus, FiEdit, FiTrash2, FiSearch } from 'react-icons/fi';

export default function ManageDoctors() {
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: 'Password@123', phone: '', role: 'DOCTOR', specialization: '' });
  const [editId, setEditId] = useState(null);
  const toast = useToast();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({ queryKey: ['doctors', search], queryFn: () => adminAPI.getUsers({ role: 'DOCTOR', search }).then(r => r.data) });

  const createMut = useMutation({
    mutationFn: (d) => adminAPI.createUser(d),
    onSuccess: () => { toast.success('Doctor added!'); qc.invalidateQueries({ queryKey: ['doctors'] }); setShowModal(false); resetForm(); },
    onError: (e) => toast.error(e.response?.data?.error || 'Failed'),
  });

  const updateMut = useMutation({
    mutationFn: ({ id, data }) => adminAPI.updateUser(id, data),
    onSuccess: () => { toast.success('Doctor updated!'); qc.invalidateQueries({ queryKey: ['doctors'] }); setShowModal(false); resetForm(); },
    onError: (e) => toast.error(e.response?.data?.error || 'Failed'),
  });

  const deleteMut = useMutation({
    mutationFn: (id) => adminAPI.deleteUser(id),
    onSuccess: () => { toast.success('Doctor deactivated'); qc.invalidateQueries({ queryKey: ['doctors'] }); },
  });

  const resetForm = () => { setForm({ firstName: '', lastName: '', email: '', password: 'Password@123', phone: '', role: 'DOCTOR', specialization: '' }); setEditId(null); };

  const openEdit = (user) => {
    setForm({ firstName: user.firstName, lastName: user.lastName, email: user.email, phone: user.phone || '', role: 'DOCTOR', specialization: user.specialization || '', password: '' });
    setEditId(user.id);
    setShowModal(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editId) updateMut.mutate({ id: editId, data: form });
    else createMut.mutate(form);
  };

  const update = (k, v) => setForm(p => ({ ...p, [k]: v }));

  return (
    <Layout title="Manage Doctors" subtitle="Add, edit, and manage clinic doctors" actions={<button className="btn btn-primary" onClick={() => { resetForm(); setShowModal(true); }}><FiPlus /> Add Doctor</button>}>
      <div className="card">
        <div className="card-header">
          <h3>Doctors ({data?.total || 0})</h3>
          <div className="search-box"><FiSearch /><input className="form-control" placeholder="Search doctors..." value={search} onChange={e => setSearch(e.target.value)} /></div>
        </div>
        <div className="card-body">
          {isLoading ? <LoadingSpinner /> : (
            <div className="data-table-wrapper">
              <table className="data-table">
                <thead><tr><th>Name</th><th>Specialization</th><th>Email</th><th>Phone</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {(data?.users || []).map(d => (
                    <tr key={d.id}>
                      <td style={{ fontWeight: 600 }}>Dr. {d.firstName} {d.lastName}</td>
                      <td>{d.specialization || '-'}</td>
                      <td>{d.email}</td>
                      <td>{d.phone || '-'}</td>
                      <td><span className={`badge ${d.isActive ? 'badge-completed' : 'badge-cancelled'}`}>{d.isActive ? 'Active' : 'Inactive'}</span></td>
                      <td className="flex gap-2">
                        <button className="btn btn-ghost btn-icon" onClick={() => openEdit(d)}><FiEdit /></button>
                        <button className="btn btn-ghost btn-icon" onClick={() => { if (confirm('Deactivate this doctor?')) deleteMut.mutate(d.id); }} style={{ color: 'var(--danger-500)' }}><FiTrash2 /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editId ? 'Edit Doctor' : 'Add Doctor'} footer={<><button className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit}>{editId ? 'Update' : 'Add Doctor'}</button></>}>
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group"><label>First Name</label><input className="form-control" value={form.firstName} onChange={e => update('firstName', e.target.value)} required /></div>
            <div className="form-group"><label>Last Name</label><input className="form-control" value={form.lastName} onChange={e => update('lastName', e.target.value)} required /></div>
          </div>
          <div className="form-group"><label>Specialization</label><input className="form-control" value={form.specialization} onChange={e => update('specialization', e.target.value)} placeholder="e.g. General Medicine, Dermatology" /></div>
          <div className="form-group"><label>Email</label><input className="form-control" type="email" value={form.email} onChange={e => update('email', e.target.value)} required disabled={!!editId} /></div>
          <div className="form-row">
            <div className="form-group"><label>Phone</label><input className="form-control" value={form.phone} onChange={e => update('phone', e.target.value)} /></div>
            {!editId && <div className="form-group"><label>Password</label><input className="form-control" type="password" value={form.password} onChange={e => update('password', e.target.value)} required /></div>}
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
