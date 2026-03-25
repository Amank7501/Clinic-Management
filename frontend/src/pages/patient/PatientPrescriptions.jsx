import { useQuery } from '@tanstack/react-query';
import Layout from '../../components/Layout';
import { LoadingSpinner, formatDate } from '../../components/Shared';
import { useAuth } from '../../contexts/AuthContext';
import { patientsAPI } from '../../api/client';
import { FiFileText } from 'react-icons/fi';

export default function PatientPrescriptions() {
  const { user } = useAuth();
  const { data, isLoading } = useQuery({ queryKey: ['my-prescriptions'], queryFn: () => patientsAPI.getPrescriptions(user?.id).then(r => r.data) });

  return (
    <Layout title="My Prescriptions" subtitle="View your medical records and prescriptions">
      <div className="card">
        <div className="card-body">
          {isLoading ? <LoadingSpinner /> : (data?.prescriptions || []).length === 0 ? (
            <div className="empty-state"><FiFileText size={48} /><h3>No prescriptions yet</h3><p>Your prescriptions will appear here after doctor visits.</p></div>
          ) : (
            <div style={{ display: 'grid', gap: 16 }}>
              {(data?.prescriptions || []).map(rx => (
                <div key={rx.id} style={{ border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)', padding: 20 }}>
                  <div className="flex justify-between items-center mb-3">
                    <div>
                      <h4 style={{ fontWeight: 600 }}>Dr. {rx.doctor?.firstName} {rx.doctor?.lastName}</h4>
                      <p style={{ fontSize: '0.8rem', color: 'var(--primary-600)' }}>{rx.doctor?.specialization}</p>
                    </div>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{formatDate(rx.createdAt)}</span>
                  </div>
                  {rx.diagnosis && <div className="mb-3"><label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Diagnosis</label><p style={{ fontSize: '0.9rem' }}>{rx.diagnosis}</p></div>}
                  {rx.medications && <div className="mb-3"><label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Medications</label><p style={{ fontSize: '0.9rem', whiteSpace: 'pre-wrap' }}>{rx.medications}</p></div>}
                  {rx.notes && <div><label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Notes</label><p style={{ fontSize: '0.9rem' }}>{rx.notes}</p></div>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
