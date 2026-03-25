import { useQuery } from '@tanstack/react-query';
import Layout from '../../components/Layout';
import { LoadingSpinner, StatsCard } from '../../components/Shared';
import { analyticsAPI } from '../../api/client';
import { FiBarChart2, FiDownload } from 'react-icons/fi';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Legend } from 'recharts';

const COLORS = ['#6366f1', '#14b8a6', '#f59e0b', '#ef4444', '#22c55e'];

export default function Analytics() {
  const { data: overview } = useQuery({ queryKey: ['analytics-overview'], queryFn: () => analyticsAPI.getOverview().then(r => r.data) });
  const { data: utilization, isLoading } = useQuery({ queryKey: ['doctor-utilization'], queryFn: () => analyticsAPI.getDoctorUtilization().then(r => r.data) });
  const { data: revenueData } = useQuery({ queryKey: ['revenue'], queryFn: () => analyticsAPI.getRevenue({ period: 30 }).then(r => r.data) });
  const { data: aptStats } = useQuery({ queryKey: ['appointment-stats'], queryFn: () => analyticsAPI.getAppointmentStats({ period: 7 }).then(r => r.data) });

  const exportCSV = async (type) => {
    try {
      const res = await analyticsAPI.exportReport({ type });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a'); a.href = url; a.download = `${type}_report.csv`; a.click();
    } catch (e) { console.error(e); }
  };

  if (isLoading) return <Layout title="Analytics"><LoadingSpinner /></Layout>;

  const stats = overview?.overview || {};
  const pieData = [
    { name: 'Completed', value: stats.totalAppointments - stats.noShows - (stats.pendingInvoices || 0) },
    { name: 'No Shows', value: stats.noShows || 0 },
    { name: 'Pending', value: stats.pendingInvoices || 0 },
  ].filter(d => d.value > 0);

  return (
    <Layout title="Analytics & Reports" subtitle="Clinic performance insights" actions={<><button className="btn btn-outline" onClick={() => exportCSV('appointments')}><FiDownload /> Export Appointments</button><button className="btn btn-outline" onClick={() => exportCSV('revenue')}><FiDownload /> Export Revenue</button></>}>
      <div className="grid-2 mb-6">
        <div className="card">
          <div className="card-header"><h3>Doctor Utilization</h3></div>
          <div className="card-body">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={utilization?.utilization || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="totalAppointments" fill="#6366f1" radius={[6, 6, 0, 0]} name="Total Appointments" />
                <Bar dataKey="completedAppointments" fill="#14b8a6" radius={[6, 6, 0, 0]} name="Completed" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header"><h3>Appointment Distribution</h3></div>
          <div className="card-body" style={{ display: 'flex', justifyContent: 'center' }}>
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" outerRadius={100} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                    {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : <div className="empty-state"><p>No data available</p></div>}
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header"><h3>Revenue Trend (30 days)</h3></div>
          <div className="card-body">
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={revenueData?.revenue || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => `₹${v}`} />
                <Line type="monotone" dataKey="amount" stroke="#6366f1" strokeWidth={2} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header"><h3>Daily Appointments (7 days)</h3></div>
          <div className="card-body">
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={aptStats?.stats || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="completed" fill="#22c55e" stackId="a" name="Completed" />
                <Bar dataKey="cancelled" fill="#94a3b8" stackId="a" name="Cancelled" />
                <Bar dataKey="noShow" fill="#ef4444" stackId="a" name="No Show" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </Layout>
  );
}
