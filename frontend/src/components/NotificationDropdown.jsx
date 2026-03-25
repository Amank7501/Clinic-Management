import { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { FiBell, FiCheck, FiClock, FiCalendar, FiAlertCircle } from 'react-icons/fi';
import { notificationsAPI } from '../api/client';
// import { formatTimeAgo } from './Shared'; // Assuming Shared has a formatTimeAgo or we can use a local one
import { useAuth } from '../contexts/AuthContext';

function formatRelative(dateStr) {
  const d = new Date(dateStr);
  const now = new Date();
  const diffMs = now - d;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffSec < 60) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHour < 24) return `${diffHour}h ago`;
  if (diffDay === 1) return 'Yesterday';
  return `${diffDay}d ago`;
}

function getIconForType(type) {
  switch (type) {
    case 'APPOINTMENT_CREATED': return <FiCalendar className="text-primary-600" />;
    case 'REMINDER': return <FiClock className="text-warning-600" />;
    case 'CANCELLED': return <FiAlertCircle className="text-danger-600" />;
    default: return <FiBell />;
  }
}

export default function NotificationDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data } = useQuery({
    queryKey: ['notifications', 'dropdown'],
    queryFn: () => notificationsAPI.getAll({ limit: 5, unreadOnly: true }).then(r => r.data),
    refetchInterval: 60000, 
    enabled: !!user
  });

  const markReadMut = useMutation({
    mutationFn: (id) => notificationsAPI.markAsRead(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications'] });
    }
  });

  const markAllReadMut = useMutation({
    mutationFn: () => notificationsAPI.markAllAsRead(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications'] });
    }
  });

  // Handle outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Listen to socket inside App or AuthContext, but we can also do refetch here if we assume AuthContext invalidates queries. 
  // We'll rely on the existing socket setup to invalidate 'notifications' query.

  const unreadCount = data?.unread || 0;
  const notifications = data?.notifications || [];

  return (
    <div className="notification-dropdown-container" ref={dropdownRef} style={{ position: 'relative' }}>
      <button 
        className="btn-ghost btn-icon" 
        style={{ position: 'relative' }} 
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Notifications"
      >
        <FiBell />
        {unreadCount > 0 && (
          <span 
            className="badge badge-danger" 
            style={{ position: 'absolute', top: '-5px', right: '-5px', padding: '0.15rem 0.35rem', fontSize: '0.65rem' }}>
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="card notification-dropdown" style={{
          position: 'absolute', 
          top: '120%', 
          right: '-10px', 
          width: '320px', 
          zIndex: 1000,
          boxShadow: 'var(--shadow-lg)'
        }}>
          <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', padding: '1rem' }}>
            <h4 style={{ margin: 0, fontSize: '1rem' }}>Notifications</h4>
            {unreadCount > 0 && (
              <button className="btn-link" style={{ fontSize: '0.8rem', padding: 0 }} onClick={() => markAllReadMut.mutate()}>
                Mark all read
              </button>
            )}
          </div>
          <div className="card-body" style={{ padding: 0, maxHeight: '350px', overflowY: 'auto' }}>
            {notifications.length === 0 ? (
              <div style={{ padding: '2rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                <p>No new notifications</p>
              </div>
            ) : (
              <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                {notifications.map(n => (
                  <li key={n.id} style={{ 
                    padding: '1rem', 
                    borderBottom: '1px solid var(--border-color)',
                    background: n.isRead ? 'transparent' : 'var(--primary-50)',
                    cursor: 'pointer',
                    display: 'flex',
                    gap: '1rem'
                  }} onClick={() => {
                    if (!n.isRead) markReadMut.mutate(n.id);
                  }}>
                    <div style={{ marginTop: '0.2rem' }}>
                      {getIconForType(n.type)}
                    </div>
                    <div style={{ flex: 1 }}>
                      <p style={{ margin: '0 0 0.25rem', fontSize: '0.9rem', fontWeight: n.isRead ? 400 : 500, color: 'var(--text-dark)' }}>{n.title}</p>
                      <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>{n.message}</p>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block', marginTop: '0.4rem' }}>{formatRelative(n.createdAt)}</span>
                    </div>
                    {!n.isRead && (
                      <div style={{ alignSelf: 'flex-start' }}>
                        <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--primary-600)' }}></div>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="card-footer" style={{ padding: '0.75rem', textAlign: 'center', borderTop: '1px solid var(--border-color)' }}>
            <button className="btn-link" style={{ fontSize: '0.85rem' }} onClick={() => {
              setIsOpen(false);
              navigate(`/${user.role.toLowerCase()}/notifications`);
            }}>
              View all notifications
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
