import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Layout from '../../components/Layout';
import { LoadingSpinner, formatTime, StatusBadge } from '../../components/Shared';
import { useAuth } from '../../contexts/AuthContext';
import { availabilityAPI } from '../../api/client';
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';

export default function DoctorSchedule() {
  const { user } = useAuth();
  const [viewDate, setViewDate] = useState(new Date());
  const [view, setView] = useState('day');

  const dateStr = viewDate.toISOString().split('T')[0];
  const { data, isLoading } = useQuery({
    queryKey: ['doctor-schedule', user?.id, dateStr],
    queryFn: () => availabilityAPI.getSlots({ doctorId: user?.id, date: dateStr }).then(r => r.data),
  });

  const slots = data?.slots || [];
  const goDay = (d) => { const nd = new Date(viewDate); nd.setDate(nd.getDate() + d); setViewDate(nd); };

  const dayLabel = viewDate.toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <Layout title="My Schedule" subtitle="View your daily schedule">
      <div className="flex gap-3 mb-4 items-center">
        <div className="tabs">
          <button className={`tab ${view === 'day' ? 'active' : ''}`} onClick={() => setView('day')}>Day</button>
          <button className={`tab ${view === 'week' ? 'active' : ''}`} onClick={() => setView('week')}>Week</button>
        </div>
      </div>

      <div className="calendar-controls">
        <button className="btn btn-ghost btn-icon" onClick={() => goDay(-1)}><FiChevronLeft /></button>
        <h3>{dayLabel}</h3>
        <button className="btn btn-ghost btn-icon" onClick={() => goDay(1)}><FiChevronRight /></button>
        <button className="btn btn-outline btn-sm" onClick={() => setViewDate(new Date())}>Today</button>
      </div>

      <div className="card">
        <div className="card-body">
          {isLoading ? <LoadingSpinner /> : slots.length === 0 ? (
            <div className="empty-state"><h3>No slots for this day</h3><p>Your schedule is clear or slots haven't been generated yet.</p></div>
          ) : (
            <div className="day-schedule">
              {slots.map(slot => (
                <div key={slot.id} className={`day-time-row`}>
                  <div className="day-time-label">{formatTime(slot.startTime)}</div>
                  <div className={`day-time-slot ${slot.status.toLowerCase()}`}>
                    <StatusBadge status={slot.status} />
                    {slot.appointment && (
                      <div style={{ flex: 1 }}>
                        <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>{slot.appointment.patient?.firstName} {slot.appointment.patient?.lastName}</span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: 8 }}><StatusBadge status={slot.appointment.status} /></span>
                      </div>
                    )}
                    {slot.status === 'BLOCKED' && <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{slot.blockReason || 'Blocked'}</span>}
                    {slot.status === 'AVAILABLE' && <span style={{ fontSize: '0.8rem', color: 'var(--success-600)' }}>Open</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
