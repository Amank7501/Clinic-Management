import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Layout from '../../components/Layout';
import Modal from '../../components/Modal';
import { LoadingSpinner, StatusBadge, formatDate, formatTime } from '../../components/Shared';
import { useToast } from '../../components/Toast';
import { billingAPI, appointmentsAPI } from '../../api/client';
import { FiPlus, FiDollarSign } from 'react-icons/fi';

export default function ReceptionistBilling() {
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ appointmentId: '', amount: '', tax: '', discount: '', description: '' });
  const toast = useToast();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({ queryKey: ['rec-invoices'], queryFn: () => billingAPI.getInvoices({}).then(r => r.data) });
  const { data: aptsData } = useQuery({ queryKey: ['unbilled-apts'], queryFn: () => appointmentsAPI.getAll({ status: 'COMPLETED', limit: 50 }).then(r => r.data) });

  const createMut = useMutation({ mutationFn: (d) => billingAPI.createInvoice({ ...d, amount: Number(d.amount), tax: Number(d.tax || 0), discount: Number(d.discount || 0) }), onSuccess: () => { toast.success('Invoice created!'); qc.invalidateQueries(); setShowCreate(false); }, onError: (e) => toast.error(e.response?.data?.error || 'Failed') });
  const payMut = useMutation({ mutationFn: (id) => billingAPI.markAsPaid(id), onSuccess: () => { toast.success('Marked as paid'); qc.invalidateQueries({ queryKey: ['rec-invoices'] }); } });

  const update = (k, v) => setForm(p => ({ ...p, [k]: v }));

  return (
    <Layout title="Billing" subtitle="Manage invoices and payments" actions={<button className="btn btn-primary" onClick={() => setShowCreate(true)}><FiPlus /> Create Invoice</button>}>
      <div className="card"><div className="card-body">
        {isLoading ? <LoadingSpinner /> : (
          <div className="data-table-wrapper">
            <table className="data-table">
              <thead><tr><th>Invoice #</th><th>Patient</th><th>Amount</th><th>Date</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>{(data?.invoices || []).map(inv => (
                <tr key={inv.id}><td style={{ fontWeight: 600 }}>{inv.invoiceNumber}</td><td>{inv.patient?.firstName} {inv.patient?.lastName}</td><td style={{ fontWeight: 700 }}>₹{inv.totalAmount}</td><td>{formatDate(inv.createdAt)}</td><td><StatusBadge status={inv.status} /></td>
                <td>{inv.status === 'PENDING' && <button className="btn btn-success btn-sm" onClick={() => payMut.mutate(inv.id)}><FiDollarSign /> Pay</button>}</td></tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </div></div>
      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Create Invoice" footer={<><button className="btn btn-outline" onClick={() => setShowCreate(false)}>Cancel</button><button className="btn btn-primary" onClick={() => createMut.mutate(form)}>Create</button></>}>
        <div className="form-group"><label>Appointment</label><select className="form-control" value={form.appointmentId} onChange={e => update('appointmentId', e.target.value)}><option value="">Select appointment</option>{(aptsData?.appointments || []).filter(a => !a.invoice).map(a => <option key={a.id} value={a.id}>{a.patient?.firstName} {a.patient?.lastName} - {formatDate(a.slot?.date)} {formatTime(a.slot?.startTime)}</option>)}</select></div>
        <div className="form-row"><div className="form-group"><label>Amount (₹)</label><input className="form-control" type="number" value={form.amount} onChange={e => update('amount', e.target.value)} /></div><div className="form-group"><label>Tax (₹)</label><input className="form-control" type="number" value={form.tax} onChange={e => update('tax', e.target.value)} /></div></div>
        <div className="form-row"><div className="form-group"><label>Discount (₹)</label><input className="form-control" type="number" value={form.discount} onChange={e => update('discount', e.target.value)} /></div></div>
        <div className="form-group"><label>Description</label><textarea className="form-control" rows={2} value={form.description} onChange={e => update('description', e.target.value)} /></div>
      </Modal>
    </Layout>
  );
}
