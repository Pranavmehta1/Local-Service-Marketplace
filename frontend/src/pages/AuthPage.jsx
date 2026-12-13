import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import BrandLogo from '../components/BrandLogo.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import LanguageSelector from '../components/LanguageSelector.jsx';
import PageTransition from '../components/PageTransition.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { LF_SERVICES, LF_STATES } from '../utils/constants.js';

export default function AuthPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, login, registerCustomer, registerWorker } = useAuth();
  const { t } = useI18n();
  const { showToast } = useToast();

  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const initialRole = searchParams.get('role') === 'worker' ? 'worker' : 'customer';

  const [role, setRole] = useState(initialRole);
  const [tab, setTab] = useState(initialMode);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Customer signup state
  const [custName, setCustName] = useState('');
  const [custEmail, setCustEmail] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custLocation, setCustLocation] = useState('');
  const [custPassword, setCustPassword] = useState('');

  // Worker signup state
  const [wkName, setWkName] = useState('');
  const [wkEmail, setWkEmail] = useState('');
  const [wkPhone, setWkPhone] = useState('');
  const [wkState, setWkState] = useState('Punjab');
  const [wkArea, setWkArea] = useState('');
  const [wkCategory, setWkCategory] = useState('electrician');
  const [wkExperience, setWkExperience] = useState('2');
  const [wkPrice, setWkPrice] = useState('250');
  const [wkSkills, setWkSkills] = useState('');
  const [wkPassword, setWkPassword] = useState('');

  useEffect(() => {
    setErrorMsg('');
  }, [role, tab]);

  const redirectByRole = (loggedUser) => {
    const pendingRedirect = localStorage.getItem('lf_redirect_after_login');
    if (pendingRedirect && loggedUser.role === 'customer') {
      localStorage.removeItem('lf_redirect_after_login');
      navigate(pendingRedirect.replace('/pages/booking.html', '/book'));
      return;
    }
    if (loggedUser.role === 'worker') navigate('/worker/dashboard');
    else if (loggedUser.role === 'admin') navigate('/admin/dashboard');
    else navigate('/customer/dashboard');
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!loginEmail.trim()) return setErrorMsg(t('auth.err_req_email', 'Please enter your email address.'));
    if (!loginPassword) return setErrorMsg(t('auth.err_req_password', 'Please enter your password.'));

    setSubmitting(true);
    try {
      const loggedUser = await login({
        email: loginEmail.trim(),
        password: loginPassword,
        expectedRole: role,
      });
      showToast(`Welcome back, ${loggedUser.name}!`, 'success');
      redirectByRole(loggedUser);
    } catch (err) {
      setErrorMsg(err.message || 'Sign in failed. Please verify your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCustomerRegister = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!custName.trim()) return setErrorMsg(t('auth.err_req_name', 'Full name is required.'));
    if (!custEmail.trim()) return setErrorMsg(t('auth.err_req_email', 'Email address is required.'));
    if (!custPhone.trim()) return setErrorMsg(t('auth.err_req_phone', 'Phone number is required.'));
    if (custPassword.length < 6) return setErrorMsg(t('auth.err_pwd_len', 'Password must be at least 6 characters.'));

    setSubmitting(true);
    try {
      const created = await registerCustomer({
        name: custName.trim(),
        email: custEmail.trim().toLowerCase(),
        phone: custPhone.trim(),
        location: custLocation.trim() || 'India',
        password: custPassword,
      });
      showToast('Account created successfully!', 'success');
      redirectByRole(created);
    } catch (err) {
      setErrorMsg(err.message || 'Customer registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleWorkerRegister = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!wkName.trim()) return setErrorMsg(t('auth.err_req_name', 'Full name is required.'));
    if (!wkEmail.trim()) return setErrorMsg(t('auth.err_req_email', 'Email address is required.'));
    if (!wkPhone.trim()) return setErrorMsg(t('auth.err_req_phone', 'Phone number is required.'));
    if (!wkArea.trim()) return setErrorMsg(t('auth.err_req_area', 'Please enter your city and service area.'));
    if (!wkPrice || Number(wkPrice) < 50) return setErrorMsg(t('auth.err_req_price', 'Please enter a valid visit fee (minimum ₹50).'));
    if (wkPassword.length < 6) return setErrorMsg(t('auth.err_pwd_len', 'Password must be at least 6 characters.'));

    setSubmitting(true);
    try {
      const created = await registerWorker({
        name: wkName.trim(),
        email: wkEmail.trim().toLowerCase(),
        phone: wkPhone.trim(),
        state: wkState,
        area: wkArea.trim(),
        city: wkArea.split(',')[0].trim(),
        category: wkCategory,
        experience: Number(wkExperience) || 1,
        price: Number(wkPrice),
        skills: wkSkills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        password: wkPassword,
      });
      showToast('Worker account created! Submitted for Admin verification.', 'success');
      redirectByRole(created);
    } catch (err) {
      setErrorMsg(err.message || 'Worker registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition>
      <div className="min-vh-100 d-flex align-items-stretch">
        <div className="container-fluid p-0">
          <div className="row g-0 min-vh-100">
            <div
              className="col-lg-5 d-none d-lg-flex flex-column justify-content-between p-5 text-white position-relative"
              style={{ background: 'linear-gradient(155deg, #061326 0%, #0a203e 55%, #0f4c81 100%)' }}
            >
              <div>
                <BrandLogo to="/" showTagline light size={38} />
                <div className="mt-5">
                  <h2 className="fw-bold display-6 mb-3">
                    {t('auth.side_title', 'Verified home repairs, right at your doorstep.')}
                  </h2>
                  <p className="opacity-75 mb-4" style={{ maxWidth: '420px', lineHeight: 1.65 }}>
                    {t('auth.side_sub', 'Connect with background-checked electricians, plumbers, AC technicians, and cleaners in your city.')}
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-4" style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)' }}>
                <div className="d-flex align-items-center gap-2 fw-bold mb-2">
                  <i className="bi bi-patch-check-fill text-info fs-5" />
                  <span>{t('auth.net_title', 'Verified Network')}</span>
                </div>
                <p className="small opacity-75 mb-3">
                  {t('auth.net_desc', 'Every technician is verified with identity verification and verified skills before receiving jobs.')}
                </p>
                <ul className="list-unstyled small mb-0 d-grid gap-2 opacity-90">
                  <li><i className="bi bi-check2-circle text-info me-2" />{t('auth.feat_1', 'Multi-role secure sessions')}</li>
                  <li><i className="bi bi-check2-circle text-info me-2" />{t('auth.feat_2', 'Double-tick WhatsApp style job confirmation')}</li>
                  <li><i className="bi bi-check2-circle text-info me-2" />{t('auth.feat_3', 'Direct upfront pricing with 0 commission')}</li>
                </ul>
              </div>
            </div>

            <div className="col-lg-7 d-flex flex-column p-4 p-md-5">
              <div className="d-flex justify-content-between align-items-center mb-4">
                <Link to="/" className="btn btn-sm btn-outline-secondary rounded-pill px-3">
                  <i className="bi bi-arrow-left me-1" />
                  {t('nav.back_to_home', 'Back to Home')}
                </Link>
                <div className="d-flex align-items-center gap-2">
                  <LanguageSelector compact />
                  <ThemeToggle />
                </div>
              </div>

              {user && (
                <div className="alert alert-info rounded-4 d-flex justify-content-between align-items-center mb-4">
                  <div className="small">
                    Signed in as <strong>{user.name}</strong> ({user.role}).
                  </div>
                  <button type="button" className="btn btn-sm btn-primary rounded-pill px-3" onClick={() => redirectByRole(user)}>
                    Go to Dashboard
                  </button>
                </div>
              )}

              <div className="mx-auto w-100 my-auto" style={{ maxWidth: '520px' }}>
                <div className="row g-3 mb-4">
                  <div className="col-6">
                    <button
                      type="button"
                      className={`btn w-100 p-3 text-start rounded-4 border-2 ${
                        role === 'customer' ? 'border-primary bg-primary-subtle' : 'border-secondary-subtle'
                      }`}
                      onClick={() => setRole('customer')}
                    >
                      <div className="fw-bold mb-1">👤 {t('auth.role_cust_title', 'I am a Customer')}</div>
                      <div className="text-muted" style={{ fontSize: '0.78rem' }}>
                        {t('auth.role_cust_desc', 'Book repair services for my home')}
                      </div>
                    </button>
                  </div>
                  <div className="col-6">
                    <button
                      type="button"
                      className={`btn w-100 p-3 text-start rounded-4 border-2 ${
                        role === 'worker' ? 'border-primary bg-primary-subtle' : 'border-secondary-subtle'
                      }`}
                      onClick={() => setRole('worker')}
                    >
                      <div className="fw-bold mb-1">🛠️ {t('auth.role_worker_title', 'I am a Worker')}</div>
                      <div className="text-muted" style={{ fontSize: '0.78rem' }}>
                        {t('auth.role_worker_desc', 'Provide skilled repair services & earn')}
                      </div>
                    </button>
                  </div>
                </div>

                <ul className="nav nav-pills nav-fill mb-4 p-1 rounded-pill border">
                  <li className="nav-item">
                    <button
                      type="button"
                      className={`nav-link rounded-pill fw-semibold ${tab === 'login' ? 'active' : ''}`}
                      onClick={() => setTab('login')}
                    >
                      {t('auth.tab_signin', 'Sign In')}
                    </button>
                  </li>
                  <li className="nav-item">
                    <button
                      type="button"
                      className={`nav-link rounded-pill fw-semibold ${tab === 'register' ? 'active' : ''}`}
                      onClick={() => setTab('register')}
                    >
                      {t('auth.tab_register', 'Register / Sign Up')}
                    </button>
                  </li>
                </ul>

                {errorMsg && (
                  <div className="alert alert-danger rounded-3 small d-flex align-items-center gap-2 mb-3">
                    <i className="bi bi-exclamation-triangle-fill" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {tab === 'login' && (
                  <form onSubmit={handleLoginSubmit} className="d-grid gap-3">
                    <div>
                      <h4 className="fw-bold mb-1">
                        {role === 'worker'
                          ? t('auth.login_worker_title', '🛠️ Service Worker Sign In')
                          : t('auth.login_cust_title', '👤 Customer Sign In')}
                      </h4>
                      <p className="text-muted small mb-0">
                        {role === 'worker'
                          ? t('auth.login_worker_desc', 'Log in to manage customer bookings, accept repair jobs, and check earnings.')
                          : t('auth.login_cust_desc', 'Access your home service bookings, track technician arrival, and view bills.')}
                      </p>
                    </div>

                    <div>
                      <label className="form-label fw-semibold small">{t('auth.lbl_email', 'Email Address')}</label>
                      <input
                        type="email"
                        className="form-control"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder={t('auth.ph_email', 'name@example.com')}
                        required
                      />
                    </div>

                    <div>
                      <label className="form-label fw-semibold small">{t('auth.lbl_password', 'Password')}</label>
                      <input
                        type="password"
                        className="form-control"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Enter password"
                        required
                      />
                    </div>

                    <button type="submit" className="btn btn-primary rounded-pill py-2 fw-bold mt-2" disabled={submitting}>
                      {submitting && <span className="spinner-border spinner-border-sm me-2" />}
                      {role === 'worker'
                        ? t('auth.btn_signin_worker', 'Sign In as Service Worker')
                        : t('auth.btn_signin_cust', 'Sign In as Customer')}
                    </button>

                    <div className="text-center small text-muted mt-2">
                      {t('auth.no_account', "Don't have an account?")}{' '}
                      <button type="button" className="btn btn-link btn-sm p-0 fw-semibold" onClick={() => setTab('register')}>
                        {t('auth.create_one', 'Create one now')}
                      </button>
                    </div>
                  </form>
                )}

                {tab === 'register' && role === 'customer' && (
                  <form onSubmit={handleCustomerRegister} className="d-grid gap-3">
                    <div>
                      <h4 className="fw-bold mb-1">{t('auth.reg_cust_title', '👤 Create Customer Account')}</h4>
                      <p className="text-muted small mb-0">
                        {t('auth.reg_cust_desc', 'Register to book verified electricians, plumbers, and technicians.')}
                      </p>
                    </div>

                    <div className="row g-3">
                      <div className="col-md-6">
                        <label className="form-label fw-semibold small">{t('auth.lbl_fullname', 'Full Name')} *</label>
                        <input
                          type="text"
                          className="form-control"
                          value={custName}
                          onChange={(e) => setCustName(e.target.value)}
                          placeholder={t('auth.ph_name', 'e.g. Ramesh Kumar')}
                          required
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label fw-semibold small">{t('auth.lbl_phone', 'Phone Number')} *</label>
                        <input
                          type="tel"
                          className="form-control"
                          value={custPhone}
                          onChange={(e) => setCustPhone(e.target.value)}
                          placeholder={t('auth.ph_phone', '10-digit mobile number')}
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="form-label fw-semibold small">{t('auth.lbl_email', 'Email Address')} *</label>
                      <input
                        type="email"
                        className="form-control"
                        value={custEmail}
                        onChange={(e) => setCustEmail(e.target.value)}
                        placeholder={t('auth.ph_email', 'name@example.com')}
                        required
                      />
                    </div>

                    <div>
                      <label className="form-label fw-semibold small">{t('auth.lbl_city_area', 'City & Area')}</label>
                      <input
                        type="text"
                        className="form-control"
                        value={custLocation}
                        onChange={(e) => setCustLocation(e.target.value)}
                        placeholder={t('auth.ph_area', 'e.g. Model Town, Ludhiana')}
                      />
                    </div>

                    <div>
                      <label className="form-label fw-semibold small">{t('auth.lbl_password', 'Password')} *</label>
                      <input
                        type="password"
                        className="form-control"
                        value={custPassword}
                        onChange={(e) => setCustPassword(e.target.value)}
                        placeholder={t('auth.ph_password', 'At least 6 characters')}
                        minLength={6}
                        required
                      />
                    </div>

                    <button type="submit" className="btn btn-primary rounded-pill py-2 fw-bold mt-2" disabled={submitting}>
                      {submitting && <span className="spinner-border spinner-border-sm me-2" />}
                      {t('auth.btn_create_cust', 'Create Customer Account')}
                    </button>

                    <div className="text-center small text-muted mt-1">
                      {t('auth.already_account', 'Already registered?')}{' '}
                      <button type="button" className="btn btn-link btn-sm p-0 fw-semibold" onClick={() => setTab('login')}>
                        {t('auth.signin_here', 'Sign in here')}
                      </button>
                    </div>
                  </form>
                )}

                {tab === 'register' && role === 'worker' && (
                  <form onSubmit={handleWorkerRegister} className="d-grid gap-3">
                    <div>
                      <h4 className="fw-bold mb-1">{t('auth.reg_worker_title', '🛠️ Join as Service Worker')}</h4>
                      <p className="text-muted small mb-0">
                        {t('auth.reg_worker_desc', "Apply to join LocalFix's verified worker network across your state and area.")}
                      </p>
                    </div>

                    <div className="row g-3">
                      <div className="col-md-6">
                        <label className="form-label fw-semibold small">{t('auth.lbl_fullname', 'Full Name')} *</label>
                        <input
                          type="text"
                          className="form-control"
                          value={wkName}
                          onChange={(e) => setWkName(e.target.value)}
                          placeholder={t('auth.ph_name', 'e.g. Ramesh Kumar')}
                          required
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label fw-semibold small">{t('auth.lbl_phone', 'Phone Number')} *</label>
                        <input
                          type="tel"
                          className="form-control"
                          value={wkPhone}
                          onChange={(e) => setWkPhone(e.target.value)}
                          placeholder={t('auth.ph_phone', '10-digit mobile number')}
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="form-label fw-semibold small">{t('auth.lbl_email', 'Email Address')} *</label>
                      <input
                        type="email"
                        className="form-control"
                        value={wkEmail}
                        onChange={(e) => setWkEmail(e.target.value)}
                        placeholder={t('auth.ph_email', 'name@example.com')}
                        required
                      />
                    </div>

                    <div className="row g-3">
                      <div className="col-md-5">
                        <label className="form-label fw-semibold small">{t('auth.lbl_state', 'Select State')}</label>
                        <select className="form-select" value={wkState} onChange={(e) => setWkState(e.target.value)}>
                          {LF_STATES.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </div>
                      <div className="col-md-7">
                        <label className="form-label fw-semibold small">{t('auth.lbl_city_area', 'City & Area')} *</label>
                        <input
                          type="text"
                          className="form-control"
                          value={wkArea}
                          onChange={(e) => setWkArea(e.target.value)}
                          placeholder={t('auth.ph_area', 'e.g. Model Town, Ludhiana')}
                          required
                        />
                      </div>
                    </div>

                    <div className="row g-3">
                      <div className="col-md-5">
                        <label className="form-label fw-semibold small">{t('auth.lbl_service_trade', 'Service Category')}</label>
                        <select className="form-select" value={wkCategory} onChange={(e) => setWkCategory(e.target.value)}>
                          {LF_SERVICES.map((svc) => (
                            <option key={svc.id} value={svc.id}>{svc.name}</option>
                          ))}
                        </select>
                      </div>
                      <div className="col-md-3">
                        <label className="form-label fw-semibold small">{t('auth.lbl_experience', 'Exp (Yrs)')}</label>
                        <input
                          type="number"
                          className="form-control"
                          min="0"
                          max="50"
                          value={wkExperience}
                          onChange={(e) => setWkExperience(e.target.value)}
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label fw-semibold small">{t('auth.lbl_price', 'Visiting Fee (₹)')} *</label>
                        <input
                          type="number"
                          className="form-control"
                          min="50"
                          value={wkPrice}
                          onChange={(e) => setWkPrice(e.target.value)}
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="form-label fw-semibold small">{t('auth.lbl_skills', 'Skills (comma separated)')}</label>
                      <input
                        type="text"
                        className="form-control"
                        value={wkSkills}
                        onChange={(e) => setWkSkills(e.target.value)}
                        placeholder={t('auth.ph_skills', 'e.g. Wiring, MCB, Fan Repair')}
                      />
                    </div>

                    <div>
                      <label className="form-label fw-semibold small">{t('auth.lbl_password', 'Password')} *</label>
                      <input
                        type="password"
                        className="form-control"
                        value={wkPassword}
                        onChange={(e) => setWkPassword(e.target.value)}
                        placeholder={t('auth.ph_password', 'At least 6 characters')}
                        minLength={6}
                        required
                      />
                    </div>

                    <button type="submit" className="btn btn-primary rounded-pill py-2 fw-bold mt-2" disabled={submitting}>
                      {submitting && <span className="spinner-border spinner-border-sm me-2" />}
                      {t('auth.btn_register_worker', 'Register as Worker')}
                    </button>

                    <div className="text-center small text-muted mt-1">
                      {t('auth.already_account', 'Already registered?')}{' '}
                      <button type="button" className="btn btn-link btn-sm p-0 fw-semibold" onClick={() => setTab('login')}>
                        {t('auth.signin_here', 'Sign in here')}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
