import Sidebar from './Sidebar';
import NotificationDropdown from './NotificationDropdown';

export default function Layout({ children, title, subtitle, actions }) {
  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <header className="page-header">
          <div>
            <h1>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <div className="flex gap-4" style={{ alignItems: 'center' }}>
            {actions && <div className="flex gap-2">{actions}</div>}
            <NotificationDropdown />
          </div>
        </header>
        <div className="page-body">{children}</div>
      </main>
    </div>
  );
}
