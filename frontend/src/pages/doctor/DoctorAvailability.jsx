import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Layout from '../../components/Layout';
import { LoadingSpinner } from '../../components/Shared';
import { useToast } from '../../components/Toast';
import { useAuth } from '../../contexts/AuthContext';
import { availabilityAPI } from '../../api/client';
import { FiPlus, FiTrash2, FiRefreshCw, FiAlertCircle } from 'react-icons/fi';

const DAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
const OVERRIDE_TYPES = ['FULL_DAY_OFF', 'PARTIAL', 'SLOT_BLOCK'];

export default function DoctorAvailability() {
  const { user } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const [form, setForm] = useState({ dayOfWeek: 'MONDAY', startTime: '09:00', endTime: '13:00', slotDuration: 15 });
  const [genDates, setGenDates] = useState({ startDate: new Date().toISOString().split('T')[0], endDate: '' });
  const [overrideForm, setOverrideForm] = useState({ date: new Date().toISOString().split('T')[0], type: 'FULL_DAY_OFF', startTime: '', endTime: '' });

  const { data, isLoading } = useQuery({ queryKey: ['my-availability', user?.id], queryFn: () => availabilityAPI.get(user?.id).then(r => r.data), enabled: !!user?.id });
  const { data: overridesData, isLoading: isOverridesLoading } = useQuery({ queryKey: ['my-overrides', user?.id], queryFn: () => availabilityAPI.getOverrides(user?.id).then(r => r.data), enabled: !!user?.id });

  const setMut = useMutation({ mutationFn: (d) => availabilityAPI.set(d), onSuccess: () => { toast.success('Availability set!'); qc.invalidateQueries({ queryKey: ['my-availability'] }); }, onError: (e) => toast.error(e.response?.data?.error || 'Failed') });
  const delMut = useMutation({ mutationFn: (id) => availabilityAPI.delete(id), onSuccess: () => { toast.success('Removed'); qc.invalidateQueries({ queryKey: ['my-availability'] }); } });
  const genMut = useMutation({ mutationFn: (d) => availabilityAPI.generateSlots(d), onSuccess: (r) => toast.success(r.data.message), onError: (e) => toast.error(e.response?.data?.error || 'Failed') });

  const overrideMut = useMutation({ mutationFn: (d) => availabilityAPI.addOverride(d), onSuccess: () => { toast.success('Override added!'); qc.invalidateQueries({ queryKey: ['my-overrides'] }); }, onError: (e) => toast.error(e.response?.data?.error || 'Failed') });
  const delOverrideMut = useMutation({ mutationFn: (id) => availabilityAPI.deleteOverride(id), onSuccess: () => { toast.success('Override removed'); qc.invalidateQueries({ queryKey: ['my-overrides'] }); } });

  const update = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const updateOverride = (k, v) => setOverrideForm(p => ({ ...p, [k]: v }));

  const computedEndDate = genDates.endDate || (() => { const d = new Date(genDates.startDate); d.setDate(d.getDate() + 7); return d.toISOString().split('T')[0]; })();

  return (
    <Layout title="Availability Settings" subtitle="Configure regular hours and specific day exceptions">
      <div className="grid-3" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
        <div className="card">
          <div className="card-header"><h3>Add Weekly Hours</h3></div>
          <div className="card-body">
            <div className="form-group"><label>Day of Week</label><select className="form-control" value={form.dayOfWeek} onChange={e => update('dayOfWeek', e.target.value)}>{DAYS.map(d => <option key={d} value={d}>{d}</option>)}</select></div>
            <div className="form-row">
              <div className="form-group"><label>Start Time</label><input className="form-control" type="time" value={form.startTime} onChange={e => update('startTime', e.target.value)} /></div>
              <div className="form-group"><label>End Time</label><input className="form-control" type="time" value={form.endTime} onChange={e => update('endTime', e.target.value)} /></div>
            </div>
            <div className="form-group"><label>Slot Duration (minutes)</label><select className="form-control" value={form.slotDuration} onChange={e => update('slotDuration', Number(e.target.value))}><option value={10}>10 min</option><option value={15}>15 min</option><option value={20}>20 min</option><option value={30}>30 min</option></select></div>
            <button className="btn btn-primary" onClick={() => setMut.mutate(form)}><FiPlus /> Save Weekly Availability</button>
          </div>
        </div>

        <div className="card">
          <div className="card-header"><h3>Add Exception (Override)</h3></div>
          <div className="card-body">
            <div className="form-group"><label>Date</label><input className="form-control" type="date" value={overrideForm.date} onChange={e => updateOverride('date', e.target.value)} /></div>
            <div className="form-group"><label>Override Type</label><select className="form-control" value={overrideForm.type} onChange={e => updateOverride('type', e.target.value)}>{OVERRIDE_TYPES.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
            {overrideForm.type !== 'FULL_DAY_OFF' && (
              <div className="form-row">
                <div className="form-group"><label>Start Time</label><input className="form-control" type="time" value={overrideForm.startTime} onChange={e => updateOverride('startTime', e.target.value)} /></div>
                <div className="form-group"><label>End Time</label><input className="form-control" type="time" value={overrideForm.endTime} onChange={e => updateOverride('endTime', e.target.value)} /></div>
              </div>
            )}
            <button className="btn btn-warning" onClick={() => overrideMut.mutate(overrideForm)}><FiAlertCircle className="mr-2" /> Add Exception</button>
          </div>
        </div>

        <div className="card">
          <div className="card-header"><h3>Bulk Generate Slots</h3></div>
          <div className="card-body">
            <p className="text-sm text-muted mb-3">Optional: Pre-generate slots. (System lazily generates them naturally upon loading dates).</p>
            <div className="form-row">
              <div className="form-group"><label>Start Date</label><input className="form-control" type="date" value={genDates.startDate} onChange={e => setGenDates(p => ({ ...p, startDate: e.target.value }))} /></div>
              <div className="form-group"><label>End Date</label><input className="form-control" type="date" value={computedEndDate} onChange={e => setGenDates(p => ({ ...p, endDate: e.target.value }))} /></div>
            </div>
            <button className="btn btn-success" onClick={() => genMut.mutate({ startDate: genDates.startDate, endDate: computedEndDate })} disabled={genMut.isPending}><FiRefreshCw /> {genMut.isPending ? 'Generating...' : 'Force Generate'}</button>
          </div>
        </div>
      </div>

      <div className="grid-2" style={{ marginTop: '1.5rem' }}>
        <div className="card">
          <div className="card-header"><h3>Current Weekly Template</h3></div>
          <div className="card-body">
            {isLoading ? <LoadingSpinner /> : (
              <div className="data-table-wrapper" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                <table className="data-table">
                  <thead><tr><th>Day</th><th>Start</th><th>End</th><th>Duration</th><th>Action</th></tr></thead>
                  <tbody>{(data?.availabilities || []).map(a => (
                    <tr key={a.id}><td style={{ fontWeight: 600 }}>{a.dayOfWeek}</td><td>{a.startTime}</td><td>{a.endTime}</td><td>{a.slotDuration}m</td>
                    <td><button className="btn-ghost btn-icon" style={{ color: 'var(--danger-500)' }} onClick={() => delMut.mutate(a.id)}><FiTrash2 /></button></td></tr>
                  ))}
                  {(!data?.availabilities || data.availabilities.length === 0) && <tr><td colSpan="5" className="text-center text-muted">No weekly hours configured.</td></tr>}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header"><h3>Active Exceptions</h3></div>
          <div className="card-body">
            {isOverridesLoading ? <LoadingSpinner /> : (
              <div className="data-table-wrapper" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                <table className="data-table">
                  <thead><tr><th>Date</th><th>Type</th><th>Times</th><th>Action</th></tr></thead>
                  <tbody>{(overridesData?.overrides || []).map(o => (
                    <tr key={o.id}>
                      <td style={{ fontWeight: 600 }}>{new Date(o.date).toLocaleDateString()}</td>
                      <td><span className={`badge badge-${o.type === 'FULL_DAY_OFF' ? 'danger' : 'warning'}`}>{o.type}</span></td>
                      <td>{o.type === 'FULL_DAY_OFF' ? '-' : `${o.startTime} - ${o.endTime}`}</td>
                      <td><button className="btn-ghost btn-icon" style={{ color: 'var(--danger-500)' }} onClick={() => delOverrideMut.mutate(o.id)}><FiTrash2 /></button></td>
                    </tr>
                  ))}
                  {(!overridesData?.overrides || overridesData.overrides.length === 0) && <tr><td colSpan="4" className="text-center text-muted">No exceptions scheduled.</td></tr>}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
