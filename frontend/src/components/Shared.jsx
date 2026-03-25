export function StatusBadge({ status }) {
  const map = {
    SCHEDULED: 'badge-scheduled',
    CHECKED_IN: 'badge-checked-in',
    IN_PROGRESS: 'badge-in-progress',
    COMPLETED: 'badge-completed',
    CANCELLED: 'badge-cancelled',
    NO_SHOW: 'badge-no-show',
    PENDING: 'badge-pending',
    PAID: 'badge-paid',
    REFUNDED: 'badge-cancelled',
    AVAILABLE: 'badge-available',
    BOOKED: 'badge-booked',
    BLOCKED: 'badge-blocked',
  };

  const label = status?.replace(/_/g, ' ') || 'Unknown';
  return <span className={`badge ${map[status] || 'badge-scheduled'}`}>{label}</span>;
}

export function StatsCard({ icon, label, value, change, color = 'blue' }) {
  return (
    <div className="stat-card">
      <div className={`stat-card-icon ${color}`}>{icon}</div>
      <div className="stat-card-info">
        <h4>{label}</h4>
        <div className="stat-value">{value}</div>
        {change && (
          <div className={`stat-change ${change >= 0 ? 'positive' : 'negative'}`}>
            {change >= 0 ? '↑' : '↓'} {Math.abs(change)}% from last month
          </div>
        )}
      </div>
    </div>
  );
}

export function LoadingSpinner() {
  return (
    <div className="loading-spinner">
      <div className="spinner"></div>
    </div>
  );
}

export function EmptyState({ icon, title, description, action }) {
  return (
    <div className="empty-state">
      {icon}
      <h3>{title}</h3>
      <p>{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function formatDate(date) {
  if (!date) return '';
  return new Date(date).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' });
}

export function formatTime(time) {
  if (!time) return '';
  const [h, m] = time.split(':');
  const hr = parseInt(h);
  const ampm = hr >= 12 ? 'PM' : 'AM';
  const hr12 = hr % 12 || 12;
  return `${hr12}:${m} ${ampm}`;
}
