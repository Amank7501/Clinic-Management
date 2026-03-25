import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Layout from '../../components/Layout';
import { LoadingSpinner, StatusBadge, formatDate, formatTime } from '../../components/Shared';
import { useToast } from '../../components/Toast';
import { billingAPI } from '../../api/client';
import { FiDollarSign, FiSearch } from 'react-icons/fi';

export default function AdminBilling() {
  const [status, setStatus] = useState('');
  const toast = useToast();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({ queryKey: ['admin-invoices', status], queryFn: () => billingAPI.getInvoices({ status: status || undefined }).then(r => r.data) });

  const payMut = useMutation({ mutationFn: (id) => billingAPI.markAsPaid(id), onSuccess: () => { toast.success('Marked as paid'); qc.invalidateQueries({ queryKey: ['admin-invoices'] }); } });

  return (
    <Layout title="Billing" subtitle="Invoice management and payments">
      <div className="flex gap-3 mb-4">
        <select className="form-control" style={{ maxWidth: 180 }} value={status} onChange={e => setStatus(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="PENDING">Pending</option><option value="PAID">Paid</option><option value="CANCELLED">Cancelled</option>
        </select>
      </div>
      <div className="card">
        <div className="card-body">
          {isLoading ? <LoadingSpinner /> : (
            <div className="data-table-wrapper">
              <table className="data-table">
                <thead><tr><th>Invoice #</th><th>Patient</th><th>Doctor</th><th>Date</th><th>Amount</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>{(data?.invoices || []).map(inv => (
                  <tr key={inv.id}>
                    <td style={{ fontWeight: 600 }}>{inv.invoiceNumber}</td>
                    <td>{inv.patient?.firstName} {inv.patient?.lastName}</td>
                    <td>Dr. {inv.appointment?.doctor?.firstName} {inv.appointment?.doctor?.lastName}</td>
                    <td>{formatDate(inv.createdAt)}</td>
                    <td style={{ fontWeight: 700 }}>₹{inv.totalAmount}</td>
                    <td><StatusBadge status={inv.status} /></td>
                    <td>{inv.status === 'PENDING' && <button className="btn btn-success btn-sm" onClick={() => payMut.mutate(inv.id)}><FiDollarSign /> Pay</button>}</td>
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
