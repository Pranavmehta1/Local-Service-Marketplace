import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import BrandLogo from './BrandLogo.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import LanguageSelector from './LanguageSelector.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function Navbar({ variant = 'landing', backTo = '/', backLabel }) {
  const { user, logout } = useAuth();
  const { t } = useI18n();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    if (variant !== 'landing') return;
    const onScroll = () => setScrolled(window.scrollY > 36);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [variant]);

  const dashboardPath =
    user?.role === 'worker'
      ? '/worker/dashboard'
      : user?.role === 'admin'
      ? '/admin/dashboard'
      : '/customer/dashboard';

  const handleLogout = () => {
    logout();
    showToast('Logged out successfully', 'info');
    navigate('/');
  };

  if (variant === 'inner') {
    return (
      <nav className="navbar navbar-expand-lg lf-navbar sticky-top">
        <div className="container">
          <div className="d-flex align-items-center gap-3">
            <Link to={backTo} className="btn btn-sm btn-outline-secondary rounded-pill px-3">
              <i className="bi bi-arrow-left me-1" />
              {backLabel || t('nav.back', 'Back')}
            </Link>
            <BrandLogo to="/" />
          </div>
          <div className="ms-auto d-flex align-items-center gap-2">
            <LanguageSelector compact />
            <ThemeToggle />
            {user ? (
              <>
                <Link to={dashboardPath} className="btn btn-outline-primary btn-sm rounded-pill px-3 fw-semibold">
                  {t('nav.dashboard', 'Dashboard')}
                </Link>
                <button type="button" className="btn btn-outline-danger btn-sm rounded-pill px-3" onClick={handleLogout}>
                  {t('nav.logout', 'Logout')}
                </button>
              </>
            ) : (
              <Link to="/auth" className="btn btn-primary btn-sm rounded-pill px-4 fw-semibold">
                {t('nav.signin', 'Sign In')}
              </Link>
            )}
          </div>
        </div>
      </nav>
    );
  }

  return (
    <nav className={`lf-navbar-new navbar navbar-expand-lg ${scrolled ? 'scrolled' : ''}`} id="mainNav">
      <div className="container">
        <Link to="/" className="navbar-brand lf-brand-mark">
          Local<span>Fix</span>
        </Link>
        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#lfNavCollapse"
          aria-controls="lfNavCollapse"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <i className="bi bi-list fs-2" />
        </button>

        <div className="collapse navbar-collapse" id="lfNavCollapse">
          <ul className="navbar-nav mx-auto gap-1 my-2 my-lg-0">
            <li className="nav-item">
              <a className="nav-link" href="#services">
                {t('nav.services', 'Services')}
              </a>
            </li>
            <li className="nav-item">
              <a className="nav-link" href="#how-it-works">
                {t('nav.how_it_works', 'How It Works')}
              </a>
            </li>
            <li className="nav-item">
              <a className="nav-link" href="#reviews">
                {t('nav.reviews', 'Reviews')}
              </a>
            </li>
            <li className="nav-item">
              <a className="nav-link" href="#footer">
                {t('nav.contact', 'Contact')}
              </a>
            </li>
          </ul>

          <div className="d-flex align-items-center gap-2 mt-3 mt-lg-0 flex-wrap">
            <LanguageSelector compact />
            <ThemeToggle className="lf-theme-toggle-btn" />
            {user ? (
              <>
                <Link to={dashboardPath} className="lf-nav-btn-primary">
                  {t('nav.my_account', 'My Account')}
                </Link>
                <button type="button" className="lf-nav-btn-ghost bg-transparent" onClick={handleLogout}>
                  {t('nav.logout', 'Logout')}
                </button>
              </>
            ) : (
              <>
                <Link to="/auth" className="lf-nav-btn-ghost">
                  {t('nav.signin', 'Sign In')}
                </Link>
                <Link to="/auth?mode=register" className="lf-nav-btn-primary">
                  {t('nav.get_started', 'Get Started')}
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
