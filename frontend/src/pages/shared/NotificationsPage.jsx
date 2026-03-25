import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Layout from '../../components/Layout';
import { LoadingSpinner } from '../../components/Shared';
import { useToast } from '../../components/Toast';
import { notificationsAPI } from '../../api/client';
import { FiBell, FiCheck, FiCheckCircle } from 'react-icons/fi';

export default function NotificationsPage() {
  const toast = useToast();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({ queryKey: ['notifications'], queryFn: () => notificationsAPI.getAll({}).then(r => r.data) });
  const readMut = useMutation({ mutationFn: (id) => notificationsAPI.markAsRead(id), onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }) });
  const readAllMut = useMutation({ mutationFn: () => notificationsAPI.markAllAsRead(), onSuccess: () => { toast.success('All marked as read'); qc.invalidateQueries({ queryKey: ['notifications'] }); } });

  const notifications = data?.notifications || [];
  const unread = data?.unread || 0;

  return (
    <Layout title="Notifications" subtitle={`${unread} unread notifications`} actions={unread > 0 && <button className="btn btn-outline" onClick={() => readAllMut.mutate()}><FiCheckCircle /> Mark All Read</button>}>
      <div className="card">
        <div className="card-body">
          {isLoading ? <LoadingSpinner /> : notifications.length === 0 ? (
            <div className="empty-state"><FiBell size={48} /><h3>No notifications</h3><p>You're all caught up!</p></div>
          ) : (
            <ul className="notification-list">
              {notifications.map(n => (
                <li key={n.id} className={`notification-item ${!n.isRead ? 'unread' : ''}`} onClick={() => !n.isRead && readMut.mutate(n.id)} style={{ cursor: !n.isRead ? 'pointer' : 'default' }}>
                  <div style={{ width: 36, height: 36, borderRadius: '50%', background: !n.isRead ? 'var(--primary-100)' : 'var(--gray-100)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    {n.channel === 'SMS' ? '📱' : n.channel === 'WHATSAPP' ? '💬' : n.channel === 'EMAIL' ? '📧' : <FiBell />}
                  </div>
                  <div style={{ flex: 1 }}>
                    <h4>{n.title}</h4>
                    <p>{n.message}</p>
                    <div className="flex gap-2 items-center mt-2">
                      <time>{new Date(n.sentAt).toLocaleString('en-IN')}</time>
                      <span className={`badge ${n.channel === 'SMS' ? 'badge-scheduled' : n.channel === 'WHATSAPP' ? 'badge-completed' : n.channel === 'EMAIL' ? 'badge-in-progress' : 'badge-checked-in'}`}>{n.channel}</span>
                    </div>
                  </div>
                  {!n.isRead && <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--primary-500)', flexShrink: 0 }} />}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Layout>
  );
}
