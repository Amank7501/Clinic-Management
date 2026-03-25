import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Layout from '../../components/Layout';
import { LoadingSpinner, formatTime } from '../../components/Shared';
import { useToast } from '../../components/Toast';
import { patientsAPI, availabilityAPI, appointmentsAPI } from '../../api/client';

export default function BookAppointment() {
  const [step, setStep] = useState(1);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [patientSearch, setPatientSearch] = useState('');
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [reason, setReason] = useState('');
  const toast = useToast();
  const qc = useQueryClient();

  const { data: doctorsData } = useQuery({ queryKey: ['doctors-list'], queryFn: () => patientsAPI.getDoctors().then(r => r.data) });
  const { data: slotsData, isLoading: slotsLoading } = useQuery({
    queryKey: ['slots', selectedDoctor?.id, date],
    queryFn: () => availabilityAPI.getSlots({ doctorId: selectedDoctor?.id, date, status: 'AVAILABLE' }).then(r => r.data),
    enabled: !!selectedDoctor && !!date,
  });
  const { data: patientsData } = useQuery({
    queryKey: ['patients-search', patientSearch],
    queryFn: () => patientsAPI.getAll({ search: patientSearch }).then(r => r.data),
    enabled: step === 3,
  });

  const bookMut = useMutation({
    mutationFn: (data) => appointmentsAPI.create(data),
    onSuccess: () => { toast.success('Appointment booked successfully!'); qc.invalidateQueries(); setStep(1); setSelectedDoctor(null); setSelectedSlot(null); setSelectedPatient(null); setReason(''); },
    onError: (e) => toast.error(e.response?.data?.error || 'Booking failed'),
  });

  const doctors = doctorsData?.doctors || [];
  const slots = slotsData?.slots || [];

  const handleBook = () => {
    if (!selectedPatient || !selectedDoctor || !selectedSlot) return toast.error('Select all fields');
    bookMut.mutate({ patientId: selectedPatient.id, doctorId: selectedDoctor.id, slotId: selectedSlot.id, reason });
  };

  return (
    <Layout title="Book Appointment" subtitle="Select doctor → choose slot → assign patient">
      <div className="flex gap-3 mb-4">
        {[1, 2, 3, 4].map(s => (
          <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 32, height: 32, borderRadius: '50%', background: step >= s ? 'var(--primary-500)' : 'var(--gray-200)', color: step >= s ? 'white' : 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.8rem' }}>{s}</div>
            <span style={{ fontSize: '0.8rem', fontWeight: step === s ? 700 : 400, color: step === s ? 'var(--primary-600)' : 'var(--text-muted)' }}>
              {s === 1 ? 'Select Doctor' : s === 2 ? 'Choose Slot' : s === 3 ? 'Select Patient' : 'Confirm'}
            </span>
            {s < 4 && <div style={{ width: 40, height: 2, background: step > s ? 'var(--primary-500)' : 'var(--gray-200)' }} />}
          </div>
        ))}
      </div>

      {step === 1 && (
        <div className="card"><div className="card-header"><h3>Select a Doctor</h3></div><div className="card-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 16 }}>
            {doctors.map(doc => (
              <div key={doc.id} onClick={() => { setSelectedDoctor(doc); setStep(2); }} style={{ padding: 20, border: '2px solid var(--border-color)', borderRadius: 'var(--radius-lg)', cursor: 'pointer', transition: 'all 0.2s', background: selectedDoctor?.id === doc.id ? 'var(--primary-50)' : 'white' }} onMouseOver={e => e.currentTarget.style.borderColor = 'var(--primary-400)'} onMouseOut={e => e.currentTarget.style.borderColor = 'var(--border-color)'}>
                <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'linear-gradient(135deg, var(--primary-100), var(--accent-100))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: 'var(--primary-600)', marginBottom: 12 }}>{doc.firstName[0]}{doc.lastName[0]}</div>
                <h4 style={{ fontWeight: 600 }}>Dr. {doc.firstName} {doc.lastName}</h4>
                <p style={{ fontSize: '0.8rem', color: 'var(--primary-600)', marginTop: 4 }}>{doc.specialization || 'General'}</p>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>{doc._count?.doctorAppointments || 0} appointments</p>
              </div>
            ))}
          </div>
        </div></div>
      )}

      {step === 2 && (
        <div className="card"><div className="card-header"><h3>Choose Date & Time Slot</h3><button className="btn btn-outline btn-sm" onClick={() => setStep(1)}>← Back</button></div><div className="card-body">
          <div className="flex gap-3 mb-4 items-center">
            <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>Dr. {selectedDoctor?.firstName} {selectedDoctor?.lastName}</span>
            <input type="date" className="form-control" style={{ maxWidth: 180 }} value={date} onChange={e => setDate(e.target.value)} />
          </div>
          {slotsLoading ? <LoadingSpinner /> : slots.length === 0 ? (
            <div className="empty-state"><h3>No available slots</h3><p>Try a different date or doctor</p></div>
          ) : (
            <div className="slot-picker">
              {slots.map(slot => (
                <div key={slot.id} className={`slot-chip ${selectedSlot?.id === slot.id ? 'selected' : ''}`} onClick={() => { setSelectedSlot(slot); setStep(3); }}>
                  {formatTime(slot.startTime)}
                </div>
              ))}
            </div>
          )}
        </div></div>
      )}

      {step === 3 && (
        <div className="card"><div className="card-header"><h3>Select Patient</h3><button className="btn btn-outline btn-sm" onClick={() => setStep(2)}>← Back</button></div><div className="card-body">
          <input className="form-control mb-4" placeholder="Search patients by name, email, or phone..." value={patientSearch} onChange={e => setPatientSearch(e.target.value)} />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10 }}>
            {(patientsData?.patients || []).map(p => (
              <div key={p.id} onClick={() => { setSelectedPatient(p); setStep(4); }} style={{ padding: 14, border: `2px solid ${selectedPatient?.id === p.id ? 'var(--primary-500)' : 'var(--border-color)'}`, borderRadius: 'var(--radius-md)', cursor: 'pointer', background: selectedPatient?.id === p.id ? 'var(--primary-50)' : 'white' }}>
                <p style={{ fontWeight: 600 }}>{p.firstName} {p.lastName}</p>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{p.email}</p>
              </div>
            ))}
          </div>
        </div></div>
      )}

      {step === 4 && (
        <div className="card"><div className="card-header"><h3>Confirm Booking</h3><button className="btn btn-outline btn-sm" onClick={() => setStep(3)}>← Back</button></div><div className="card-body">
          <div style={{ display: 'grid', gap: 16, maxWidth: 500 }}>
            <div><span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Doctor</span><p style={{ fontWeight: 600 }}>Dr. {selectedDoctor?.firstName} {selectedDoctor?.lastName} ({selectedDoctor?.specialization})</p></div>
            <div><span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Date & Time</span><p style={{ fontWeight: 600 }}>{date} at {formatTime(selectedSlot?.startTime)} - {formatTime(selectedSlot?.endTime)}</p></div>
            <div><span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Patient</span><p style={{ fontWeight: 600 }}>{selectedPatient?.firstName} {selectedPatient?.lastName} ({selectedPatient?.email})</p></div>
            <div className="form-group"><label>Reason for Visit</label><textarea className="form-control" rows={3} value={reason} onChange={e => setReason(e.target.value)} placeholder="Describe the reason..." /></div>
            <button className="btn btn-primary btn-lg" onClick={handleBook} disabled={bookMut.isPending}>{bookMut.isPending ? 'Booking...' : 'Confirm Booking'}</button>
          </div>
        </div></div>
      )}
    </Layout>
  );
}
