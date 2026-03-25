import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Layout from '../../components/Layout';
import { LoadingSpinner, formatDate } from '../../components/Shared';
import { patientsAPI } from '../../api/client';
import { FiSearch } from 'react-icons/fi';

export default function AdminPatients() {
  const [search, setSearch] = useState('');
  const { data, isLoading } = useQuery({ queryKey: ['admin-patients', search], queryFn: () => patientsAPI.getAll({ search }).then(r => r.data) });

  return (
    <Layout title="Patients" subtitle="All registered patients">
      <div className="card">
        <div className="card-header">
          <h3>Patient List ({data?.total || 0})</h3>
          <div className="search-box"><FiSearch /><input className="form-control" placeholder="Search patients..." value={search} onChange={e => setSearch(e.target.value)} /></div>
        </div>
        <div className="card-body">
          {isLoading ? <LoadingSpinner /> : (
            <div className="data-table-wrapper">
              <table className="data-table">
                <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Appointments</th><th>Joined</th></tr></thead>
                <tbody>{(data?.patients || []).map(p => (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 600 }}>{p.firstName} {p.lastName}</td>
                    <td>{p.email}</td><td>{p.phone || '-'}</td>
                    <td>{p._count?.patientAppointments || 0}</td>
                    <td>{formatDate(p.createdAt)}</td>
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
