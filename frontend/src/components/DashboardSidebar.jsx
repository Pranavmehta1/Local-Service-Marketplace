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
      <div
        className={`lf-sidebar-backdrop ${mobileOpen ? 'open' : ''}`}
        onClick={onCloseMobile}
        aria-hidden={!mobileOpen}
      />

      <aside className={`lf-sidebar ${mobileOpen ? 'open' : ''}`} id="lfSidebar">
        <div className="lf-sidebar-brand">
          <BrandLogo to="/" showTagline light size={36} />
        </div>

        <div className="mb-3 px-1">
          <Link
            to="/"
            className="btn btn-sm w-100 rounded-pill py-1.5 text-white border"
            style={{
              fontSize: '0.8rem',
              background: 'rgba(255, 255, 255, 0.08)',
              borderColor: 'rgba(148, 163, 184, 0.28)',
            }}
          >
            <i className="bi bi-arrow-left me-1" />
            <span>{t('nav.back_to_home', 'Back to Home')}</span>
          </Link>
        </div>

        <nav className="nav flex-column flex-grow-1" aria-label="Dashboard navigation">
          {items.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-link ${isActive ? 'active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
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
            );
          })}

          <button type="button" className="nav-link lf-logout mt-auto" onClick={handleLogout}>
            <i className="bi bi-box-arrow-right" />
            <span>{t('nav.logout', 'Logout')}</span>
          </button>
        </nav>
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
    <header className="lf-topbar rounded-4 px-3 py-3">
      <div className="d-flex align-items-center gap-3">
        <button
          type="button"
          className="btn btn-sm btn-outline-secondary lf-menu-toggle"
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
                <span
                  className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger"
                  style={{ fontSize: '0.62rem' }}
                >
                  {unreadCount}
                </span>
              )}
            </button>
            <ul
              className="dropdown-menu dropdown-menu-end shadow-lg border-0 p-2"
              style={{ width: '320px', borderRadius: '16px', maxHeight: '380px', overflowY: 'auto' }}
            >
              <li className="px-2 py-1 fw-bold small border-bottom mb-1">Notifications</li>
              {notifications.length === 0 ? (
                <li className="text-muted small text-center py-3">No notifications yet</li>
              ) : (
                notifications.slice(0, 8).map((n, idx) => (
                  <li key={n.id || n._id || idx} className="px-2 py-2 border-bottom small">
                    <div className="fw-semibold">{n.title || 'Update'}</div>
                    <div className="text-muted" style={{ fontSize: '0.78rem' }}>
                      {n.message}
                    </div>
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
