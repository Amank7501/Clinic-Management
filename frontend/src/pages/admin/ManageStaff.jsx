import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Layout from '../../components/Layout';
import Modal from '../../components/Modal';
import { LoadingSpinner } from '../../components/Shared';
import { useToast } from '../../components/Toast';
import { adminAPI } from '../../api/client';
import { FiPlus, FiEdit, FiTrash2, FiSearch } from 'react-icons/fi';

export default function ManageStaff() {
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: 'Password@123', phone: '', role: 'RECEPTIONIST' });
  const [editId, setEditId] = useState(null);
  const toast = useToast();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({ queryKey: ['staff', search], queryFn: () => adminAPI.getUsers({ role: 'RECEPTIONIST', search }).then(r => r.data) });

  const createMut = useMutation({ mutationFn: (d) => adminAPI.createUser(d), onSuccess: () => { toast.success('Staff added!'); qc.invalidateQueries({ queryKey: ['staff'] }); setShowModal(false); }, onError: (e) => toast.error(e.response?.data?.error || 'Failed') });
  const updateMut = useMutation({ mutationFn: ({ id, data }) => adminAPI.updateUser(id, data), onSuccess: () => { toast.success('Staff updated!'); qc.invalidateQueries({ queryKey: ['staff'] }); setShowModal(false); }, onError: (e) => toast.error(e.response?.data?.error || 'Failed') });
  const deleteMut = useMutation({ mutationFn: (id) => adminAPI.deleteUser(id), onSuccess: () => { toast.success('Staff deactivated'); qc.invalidateQueries({ queryKey: ['staff'] }); } });

  const update = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const openEdit = (u) => {
    setForm({ firstName: u.firstName, lastName: u.lastName, email: u.email, phone: u.phone || '', role: 'RECEPTIONIST', password: '' });
    setEditId(u.id);
    setShowModal(true);
  };

  const handleSubmit = (e) => {
    e?.preventDefault?.();
    if (editId) updateMut.mutate({ id: editId, data: form });
    else createMut.mutate(form);
  };

  return (
    <Layout title="Manage Staff" subtitle="Receptionists and support staff" actions={<button className="btn btn-primary" onClick={() => { setEditId(null); setForm({ firstName: '', lastName: '', email: '', password: 'Password@123', phone: '', role: 'RECEPTIONIST' }); setShowModal(true); }}><FiPlus /> Add Staff</button>}>
      <div className="card">
        <div className="card-header">
          <h3>Staff Members ({data?.total || 0})</h3>
          <div className="search-box"><FiSearch /><input className="form-control" placeholder="Search staff..." value={search} onChange={e => setSearch(e.target.value)} /></div>
        </div>
        <div className="card-body">
          {isLoading ? <LoadingSpinner /> : (
            <div className="data-table-wrapper">
              <table className="data-table">
                <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>{(data?.users || []).map(u => (
                  <tr key={u.id}>
                    <td style={{ fontWeight: 600 }}>{u.firstName} {u.lastName}</td>
                    <td>{u.email}</td><td>{u.phone || '-'}</td>
                    <td><span className={`badge ${u.isActive ? 'badge-completed' : 'badge-cancelled'}`}>{u.isActive ? 'Active' : 'Inactive'}</span></td>
                    <td className="flex gap-2">
                      <button className="btn btn-ghost btn-icon" onClick={() => openEdit(u)}><FiEdit /></button>
                      <button className="btn btn-ghost btn-icon" style={{ color: 'var(--danger-500)' }} onClick={() => { if (confirm('Deactivate?')) deleteMut.mutate(u.id); }}><FiTrash2 /></button>
                    </td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </div>
      </div>
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editId ? 'Edit Staff' : 'Add Staff'} footer={<><button className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit}>{editId ? 'Update' : 'Add'}</button></>}>
        <div className="form-row">
          <div className="form-group"><label>First Name</label><input className="form-control" value={form.firstName} onChange={e => update('firstName', e.target.value)} /></div>
          <div className="form-group"><label>Last Name</label><input className="form-control" value={form.lastName} onChange={e => update('lastName', e.target.value)} /></div>
        </div>
        <div className="form-group"><label>Email</label><input className="form-control" type="email" value={form.email} onChange={e => update('email', e.target.value)} disabled={!!editId} /></div>
        <div className="form-group"><label>Phone</label><input className="form-control" value={form.phone} onChange={e => update('phone', e.target.value)} /></div>
        {!editId && <div className="form-group"><label>Password</label><input className="form-control" type="password" value={form.password} onChange={e => update('password', e.target.value)} /></div>}
      </Modal>
    </Layout>
  );
}
