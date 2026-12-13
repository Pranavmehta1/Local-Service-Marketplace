import { Link, useNavigate } from 'react-router-dom';
import BrandLogo from './BrandLogo.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import LanguageSelector from './LanguageSelector.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export function DashboardSidebar({ items = [], activeTab, onSelectTab, mobileOpen, onCloseMobile }) {
  const { logout } = useAuth();
  const { t } = useI18n();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    showToast('Logged out successfully', 'info');
    navigate('/auth');
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="d-lg-none position-fixed top-0 start-0 w-100 h-100"
          style={{ background: 'rgba(15, 23, 42, 0.5)', zIndex: 1035 }}
          onClick={onCloseMobile}
        />
      )}
      <aside className={`lf-sidebar ${mobileOpen ? 'show' : ''}`} id="lfSidebar">
        <div className="lf-sidebar-logo">
          <BrandLogo to="/" showTagline light size={36} />
        </div>

        <div className="px-3 mb-2">
          <Link to="/" className="btn btn-outline-light btn-sm w-100 rounded-pill py-1.5" style={{ fontSize: '0.78rem', opacity: 0.9 }}>
            <i className="bi bi-arrow-left me-1" />
            <span>{t('nav.back_to_home', 'Back to Home')}</span>
          </Link>
        </div>

        <ul className="lf-sidebar-nav">
          {items.map((item) => (
            <li key={item.id} className="lf-sidebar-item">
              <button
                type="button"
                className={`lf-sidebar-link w-100 text-start border-0 bg-transparent ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => {
                  onSelectTab(item.id);
                  if (onCloseMobile) onCloseMobile();
                }}
              >
                <i className={`bi ${item.icon}`} />
                <span className="flex-grow-1">{item.label}</span>
                {item.badge > 0 && (
                  <span className={`badge rounded-pill ms-auto ${item.badgeClass || 'bg-warning text-dark'}`}>
                    {item.badge}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>

        <div className="mt-auto px-3 pb-3">
          <button
            type="button"
            className="lf-sidebar-link w-100 text-start border-0 bg-transparent text-danger-subtle"
            onClick={handleLogout}
          >
            <i className="bi bi-box-arrow-right" />
            <span>{t('nav.logout', 'Logout')}</span>
          </button>
        </div>
      </aside>
    </>
  );
}

export function DashboardTopbar({
  title,
  subtitle,
  onOpenMobileSidebar,
  rightSlot = null,
  notifications = [],
  unreadCount = 0,
}) {
  return (
    <header className="lf-topbar">
      <div className="d-flex align-items-center gap-3">
        <button
          type="button"
          className="btn btn-sm btn-outline-secondary d-lg-none"
          onClick={onOpenMobileSidebar}
          aria-label="Open menu"
        >
          <i className="bi bi-list fs-5" />
        </button>
        <div>
          <h4 className="fw-bold mb-0">{title}</h4>
          {subtitle && <div className="text-muted small">{subtitle}</div>}
        </div>
      </div>

      <div className="d-flex align-items-center gap-2 flex-wrap">
        {rightSlot}
        <LanguageSelector compact />
        <ThemeToggle />

        {notifications !== null && (
          <div className="dropdown">
            <button
              className="lf-theme-toggle position-relative"
              type="button"
              data-bs-toggle="dropdown"
              aria-expanded="false"
              aria-label="Notifications"
            >
              <i className="bi bi-bell" />
              {unreadCount > 0 && (
                <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger" style={{ fontSize: '0.62rem' }}>
                  {unreadCount}
                </span>
              )}
            </button>
            <ul className="dropdown-menu dropdown-menu-end shadow-lg border-0 p-2" style={{ width: '320px', borderRadius: '16px', maxHeight: '380px', overflowY: 'auto' }}>
              <li className="px-2 py-1 fw-bold small border-bottom mb-1">Notifications</li>
              {notifications.length === 0 ? (
                <li className="text-muted small text-center py-3">No notifications yet</li>
              ) : (
                notifications.slice(0, 8).map((n, idx) => (
                  <li key={n.id || n._id || idx} className="px-2 py-2 border-bottom small">
                    <div className="fw-semibold">{n.title || 'Update'}</div>
                    <div className="text-muted" style={{ fontSize: '0.78rem' }}>{n.message}</div>
                  </li>
                ))
              )}
            </ul>
          </div>
        )}
      </div>
    </header>
  );
}
