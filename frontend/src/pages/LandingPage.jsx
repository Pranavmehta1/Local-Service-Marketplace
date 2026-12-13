import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import LanguageModal from '../components/LanguageModal.jsx';
import StarRating from '../components/StarRating.jsx';
import PageTransition from '../components/PageTransition.jsx';
import api from '../services/api.js';
import LocalFixStorage from '../services/storage.js';
import { useI18n } from '../context/I18nContext.jsx';

const HERO_PILLS = [
  { id: 'electrician', icon: 'bi-lightning-charge-fill', nameKey: 'service.electrician', nameFallback: 'Electrician', subKey: 'service.electrician_sub', subFallback: 'Wiring · Fans · MCB', delay: '0s' },
  { id: 'plumber', icon: 'bi-droplet-fill', nameKey: 'service.plumber', nameFallback: 'Plumber', subKey: 'service.plumber_sub', subFallback: 'Leaks · Taps · Tanks', delay: '0.5s' },
  { id: 'ac_repair', icon: 'bi-snow2', nameKey: 'service.ac_repair', nameFallback: 'AC Repair', subKey: 'service.ac_repair_sub', subFallback: 'Service · Gas · PCB', delay: '1s' },
  { id: 'carpenter', icon: 'bi-hammer', nameKey: 'service.carpenter', nameFallback: 'Carpenter', subKey: 'service.carpenter_desc', subFallback: 'Doors · Furniture', delay: '1.5s' },
  { id: 'cleaning', icon: 'bi-stars', nameKey: 'service.cleaning', nameFallback: 'Home Cleaning', subKey: 'service.cleaning_desc', subFallback: 'Deep · Kitchen · Sofa', delay: '2s' },
  { id: 'appliance_repair', icon: 'bi-cpu-fill', nameKey: 'service.appliance_repair', nameFallback: 'Appliance Repair', subKey: 'service.appliance_repair_desc', subFallback: 'Fridge · Washer · Geyser', delay: '2.5s' },
];

const CORE_CARDS = [
  { id: 'electrician', nameKey: 'service.electrician', descKey: 'service.electrician_desc', img: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=600&q=80', delay: 'delay-1' },
  { id: 'plumber', nameKey: 'service.plumber', descKey: 'service.plumber_desc', img: 'https://images.unsplash.com/photo-1581244277943-fe4a9c777189?auto=format&fit=crop&w=600&q=80', delay: 'delay-2' },
  { id: 'ac_repair', nameKey: 'service.ac_repair', descKey: 'service.ac_repair_desc', img: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=600&q=80', delay: 'delay-3' },
  { id: 'carpenter', nameKey: 'service.carpenter', descKey: 'service.carpenter_desc', img: 'https://images.unsplash.com/photo-1533090161767-e6ffed986c88?auto=format&fit=crop&w=600&q=80', delay: 'delay-4' },
  { id: 'cleaning', nameKey: 'service.cleaning', descKey: 'service.cleaning_desc', img: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=600&q=80', delay: 'delay-1' },
  { id: 'ro_repair', nameKey: 'service.ro_repair', descKey: 'service.ro_repair_desc', img: 'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?auto=format&fit=crop&w=600&q=80', delay: 'delay-2' },
  { id: 'appliance_repair', nameKey: 'service.appliance_repair', descKey: 'service.appliance_repair_desc', img: 'https://images.unsplash.com/photo-1581092921461-eab62e97a780?auto=format&fit=crop&w=600&q=80', delay: 'delay-3' },
];

export default function LandingPage() {
  const { t } = useI18n();
  const navigate = useNavigate();

  const [heroCategory, setHeroCategory] = useState('');
  const [heroLocation, setHeroLocation] = useState('');
  const [stats, setStats] = useState(null);
  const [statsError, setStatsError] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [activeInfoModal, setActiveInfoModal] = useState(null);

  useEffect(() => {
    const els = document.querySelectorAll('.reveal, .reveal-l, .reveal-r');
    if (typeof IntersectionObserver === 'undefined') {
      els.forEach((el) => el.classList.add('visible'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    let active = true;
    const fetchStats = async () => {
      try {
        const res = await api.get('/platform/stats');
        if (active && res && res.success) {
          setStats(res);
          setStatsError(false);
          try {
            localStorage.setItem('lf_cached_stats', JSON.stringify(res));
          } catch {}
        }
      } catch {
        if (!active) return;
        setStatsError(true);
      }
    };

    fetchStats();
    const timer = setInterval(fetchStats, 5000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    const allReviews = LocalFixStorage.getAllReviews();
    setReviews(allReviews.slice(0, 3));
  }, []);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (heroCategory) params.set('category', heroCategory);
    if (heroLocation.trim()) params.set('area', heroLocation.trim());
    navigate(`/workers${params.toString() ? `?${params.toString()}` : ''}`);
  };

  const renderStatValue = (val, zeroKey, suffix = '') => {
    if (statsError && !stats) {
      return <span className="small text-warning" style={{ fontSize: '0.82rem' }}>Live Sync...</span>;
    }
    if (!stats) {
      return <span className="lf-skeleton-text" />;
    }
    if (val === null || val === undefined || Number(val) <= 0) {
      return (
        <span style={{ fontSize: '0.92rem', opacity: 0.72, fontWeight: 500 }}>
          {t(zeroKey, '0')}
        </span>
      );
    }
    return `${val}${suffix}`;
  };

  return (
    <PageTransition>
      <Navbar variant="landing" />
      <LanguageModal />

      {/* HERO SECTION */}
      <section className="lf-hero-new">
        <div className="container position-relative" style={{ zIndex: 1 }}>
          <div className="row align-items-center g-5">
            <div className="col-lg-6">
              <div className="lf-eyebrow-hero reveal visible">
                <span className="lf-pulse-dot" />
                <span>{t('hero.eyebrow', 'Verified Local Technicians & On-Demand Home Services')}</span>
              </div>

              <h1 className="lf-hero-h1 reveal visible delay-1">
                <span>{t('hero.title_p1', 'Trusted home repairs,')}</span>
                <br />
                <span className="accent">{t('hero.title_accent', 'right at your door.')}</span>
              </h1>

              <p className="lf-hero-sub reveal visible delay-2">
                {t('hero.sub', 'Book background-checked electricians, plumbers, AC technicians, and cleaners with transparent upfront pricing and genuine verified reviews.')}
              </p>

              <div className="lf-trust-bar reveal visible delay-3">
                <div className="lf-trust-item"><i className="bi bi-patch-check-fill" /> <span>{t('hero.trust_id', 'ID Verified')}</span></div>
                <div className="lf-trust-item"><i className="bi bi-star-fill" /> <span>{t('hero.trust_reviews', 'Real Reviews')}</span></div>
                <div className="lf-trust-item"><i className="bi bi-shield-fill-check" /> <span>{t('hero.trust_safe', 'Safe & Insured')}</span></div>
                <div className="lf-trust-item"><i className="bi bi-clock-fill" /> <span>{t('hero.trust_ontime', 'On-Time')}</span></div>
              </div>

              <form className="lf-hero-search-bar reveal visible delay-4" onSubmit={handleHeroSearch}>
                <i className="bi bi-tools text-primary me-1" />
                <select value={heroCategory} onChange={(e) => setHeroCategory(e.target.value)} aria-label="Service Category">
                  <option value="">{t('hero.all_services', 'All Services')}</option>
                  <option value="electrician">{t('service.electrician', 'Electrician')}</option>
                  <option value="plumber">{t('service.plumber', 'Plumber')}</option>
                  <option value="ac_repair">{t('service.ac_repair', 'AC Repair')}</option>
                  <option value="ro_repair">{t('service.ro_repair', 'RO Repair')}</option>
                  <option value="carpenter">{t('service.carpenter', 'Carpenter')}</option>
                  <option value="cleaning">{t('service.cleaning', 'Home Cleaning')}</option>
                  <option value="appliance_repair">{t('service.appliance_repair', 'Appliance Repair')}</option>
                </select>
                <div className="srch-divider" />
                <i className="bi bi-geo-alt text-primary me-1" />
                <input
                  type="text"
                  value={heroLocation}
                  onChange={(e) => setHeroLocation(e.target.value)}
                  placeholder={t('hero.search_placeholder', 'Area e.g. Model Town')}
                />
                <button type="submit" className="srch-btn">
                  {t('hero.find_workers', 'Find Workers')}
                </button>
              </form>

              <div className="mt-3 reveal visible delay-5">
                <span className="lf-hero-badge">
                  <i className="bi bi-lightning-charge-fill text-warning me-1" />
                  <span>{t('hero.arrival_badge', 'Usually arrives within 30-45 minutes at your location')}</span>
                </span>
              </div>
            </div>

            <div className="col-lg-6 reveal-r visible delay-2">
              <div className="lf-hero-visual-grid">
                {HERO_PILLS.map((pill) => (
                  <Link
                    key={pill.id}
                    to={`/workers?category=${pill.id}`}
                    className="lf-service-pill"
                    style={{ animationDelay: pill.delay }}
                  >
                    <div className="lf-service-pill-icon">
                      <i className={`bi ${pill.icon}`} />
                    </div>
                    <div className="lf-service-pill-name">{t(pill.nameKey, pill.nameFallback)}</div>
                    <div className="lf-service-pill-sub">{t(pill.subKey, pill.subFallback)}</div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CORE SERVICES */}
      <section className="lf-cat-section" id="services">
        <div className="container">
          <div className="text-center mb-5 reveal">
            <span className="lf-section-eyebrow">{t('service.core_title', 'Our Core Services')}</span>
            <h2 className="lf-section-h2 mt-3 mb-2">
              <span>{t('service.core_title', 'All home service needs,')}</span>
              <br />
              <span>{t('service.core_sub', 'one platform')}</span>
            </h2>
            <p className="text-muted" style={{ maxWidth: '500px', margin: '0 auto' }}>
              {t('service.core_sub', 'Click any category to see verified workers near you.')}
            </p>
          </div>

          <div className="row g-4">
            {CORE_CARDS.map((card) => (
              <div key={card.id} className={`col-6 col-md-4 col-lg-3 reveal ${card.delay}`}>
                <Link to={`/workers?category=${card.id}`} className="lf-cat-card">
                  <div
                    className="lf-cat-img"
                    style={{ backgroundImage: `url('${card.img}')`, backgroundSize: 'cover', backgroundPosition: 'center' }}
                  />
                  <div className="lf-cat-body">
                    <div className="lf-cat-name">{t(card.nameKey)}</div>
                    <div className="lf-cat-desc">{t(card.descKey)}</div>
                    <div className="lf-cat-meta">
                      <span className="lf-cat-avail">{t('service.available_now', 'Available Now')}</span>
                      <div className="lf-cat-arrow"><i className="bi bi-arrow-right" /></div>
                    </div>
                  </div>
                </Link>
              </div>
            ))}

            <div className="col-6 col-md-4 col-lg-3 reveal delay-4">
              <Link to="/workers" className="lf-cat-card">
                <div
                  className="lf-cat-img"
                  style={{
                    backgroundImage: "url('https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=600&q=80')",
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }}
                />
                <div className="lf-cat-body">
                  <div className="lf-cat-name">{t('service.browse_all', 'Browse All Services')}</div>
                  <div className="lf-cat-desc">{t('service.browse_all_desc', 'See all workers by category, rating & price')}</div>
                  <div className="lf-cat-meta">
                    <span className="lf-cat-avail">{t('service.all_services_tag', 'All Services')}</span>
                    <div className="lf-cat-arrow"><i className="bi bi-arrow-right" /></div>
                  </div>
                </div>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="lf-hiw" id="how-it-works">
        <div className="container">
          <div className="text-center mb-5 reveal">
            <span className="lf-section-eyebrow">{t('hiw.eyebrow', 'Simple Process')}</span>
            <h2 className="lf-section-h2 mt-3">{t('hiw.title', 'From problem to fixed in 4 easy steps')}</h2>
          </div>
          <div className="row g-4">
            {[
              { num: '01', tKey: 'hiw.step1_title', dKey: 'hiw.step1_desc', delay: 'delay-1' },
              { num: '02', tKey: 'hiw.step2_title', dKey: 'hiw.step2_desc', delay: 'delay-2' },
              { num: '03', tKey: 'hiw.step3_title', dKey: 'hiw.step3_desc', delay: 'delay-3' },
              { num: '04', tKey: 'hiw.step4_title', dKey: 'hiw.step4_desc', delay: 'delay-4' },
            ].map((step) => (
              <div key={step.num} className={`col-md-6 col-lg-3 reveal ${step.delay}`}>
                <div className="lf-hiw-step">
                  <div className="lf-hiw-num">{step.num}</div>
                  <div>
                    <h5>{t(step.tKey)}</h5>
                    <p>{t(step.dKey)}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* LIVE MONGODB STATISTICS */}
      <section className="lf-stats-bar" id="statsSection">
        <div className="container">
          <div className="row g-4 text-center justify-content-center">
            <div className="col-6 col-sm-4 col-lg reveal delay-1">
              <div className="lf-stat-big">{renderStatValue(stats?.registeredWorkers, 'stats.no_workers')}</div>
              <div className="lf-stat-lbl">{t('stats.workers', 'Registered Workers')}</div>
            </div>
            <div className="col-6 col-sm-4 col-lg reveal delay-2">
              <div className="lf-stat-big">{renderStatValue(stats?.registeredCustomers, 'stats.no_customers')}</div>
              <div className="lf-stat-lbl">{t('stats.customers', 'Registered Customers')}</div>
            </div>
            <div className="col-6 col-sm-4 col-lg reveal delay-3">
              <div className="lf-stat-big">{renderStatValue(stats?.repairsCompleted, 'stats.no_repairs')}</div>
              <div className="lf-stat-lbl">{t('stats.repairs', 'Repairs Completed')}</div>
            </div>
            <div className="col-6 col-sm-4 col-lg reveal delay-4">
              <div className="lf-stat-big">{renderStatValue(stats?.areasCovered, 'stats.areas_coming_soon')}</div>
              <div className="lf-stat-lbl">{t('stats.areas', 'Areas Covered')}</div>
            </div>
            <div className="col-12 col-sm-4 col-lg reveal delay-5">
              <div className="lf-stat-big">
                {renderStatValue(stats?.customerSatisfaction, 'stats.not_rated_yet', '%')}
              </div>
              <div className="lf-stat-lbl">{t('stats.satisfaction', 'Customer Satisfaction')}</div>
            </div>
          </div>
        </div>
      </section>

      {/* REVIEWS */}
      <section className="lf-testi" id="reviews">
        <div className="container">
          <div className="text-center mb-5 reveal">
            <span className="lf-section-eyebrow">{t('reviews.eyebrow', 'Real Verified Reviews')}</span>
            <h2 className="lf-section-h2 mt-3">{t('reviews.title', 'Homeowners love LocalFix')}</h2>
            <p className="text-muted small mt-2" style={{ maxWidth: '540px', margin: '0 auto' }}>
              {t('reviews.sub', 'Actual verified feedback from customers following completed and confirmed doorstep repairs.')}
            </p>
          </div>

          <div className="row g-4" id="homeReviewsContainer">
            {reviews.length === 0 ? (
              <div className="col-12 text-center py-5">
                <i className="bi bi-chat-square-quote fs-1 text-muted opacity-50 mb-3 d-block" />
                <h5 className="fw-bold mb-1">{t('reviews.no_reviews', 'No reviews recorded yet.')}</h5>
                <p className="text-muted small mb-0">
                  Reviews appear here only after genuine customers complete verified bookings.
                </p>
              </div>
            ) : (
              reviews.map((rev, idx) => (
                <div key={rev.id || idx} className={`col-md-4 reveal delay-${idx + 1}`}>
                  <div className="lf-testi-card">
                    <div className="mb-2 d-flex justify-content-between align-items-center">
                      <StarRating rating={rev.rating} />
                      <span className="badge bg-success-subtle text-success rounded-pill small">
                        <i className="bi bi-patch-check-fill me-1" />
                        {t('reviews.verified_job', 'Verified Job')}
                      </span>
                    </div>
                    <p className="lf-testi-quote">“{rev.comment}”</p>
                    <div className="d-flex align-items-center gap-2 mt-3 pt-2 border-top">
                      <div className="lf-avatar-circle">{(rev.customerName || 'C').charAt(0).toUpperCase()}</div>
                      <div>
                        <div className="fw-bold small">{rev.customerName}</div>
                        <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                          {rev.location} · {rev.service}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* WORKER CTA BAND */}
      <section className="lf-cta-band">
        <div className="container position-relative" style={{ zIndex: 1 }}>
          <div className="row align-items-center g-4">
            <div className="col-lg-7 reveal-l">
              <span className="lf-cta-label">{t('footer.for_workers', 'For Workers')}</span>
              <h2 className="lf-cta-h2">Have a skill? Start earning with LocalFix.</h2>
              <p className="lf-cta-sub">
                Join our network of verified workers across your state and area. Get direct bookings from homeowners — zero commission, zero platform fees.
              </p>
              <div className="d-flex gap-3 flex-wrap mt-3">
                <span className="lf-cta-check"><i className="bi bi-check-circle-fill" /> Free to register</span>
                <span className="lf-cta-check"><i className="bi bi-check-circle-fill" /> Set your own prices</span>
                <span className="lf-cta-check"><i className="bi bi-check-circle-fill" /> Keep all your earnings</span>
              </div>
            </div>
            <div className="col-lg-5 text-lg-end reveal-r">
              <Link to="/auth?mode=register&role=worker" className="lf-cta-main-btn">
                <i className="bi bi-person-badge-fill me-2" />
                <span>{t('footer.join_worker', 'Join as Worker')}</span>
              </Link>
              <div className="mt-3 lf-cta-signin">
                <span>{t('auth.already_account', 'Already registered?')}</span>{' '}
                <Link to="/auth">
                  <span>{t('nav.signin', 'Sign In')}</span> &rarr;
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="lf-footer-new" id="footer">
        <div className="container">
          <div className="row g-5">
            <div className="col-lg-4 col-md-12">
              <div className="mb-3">
                <div className="lf-brand-mark" style={{ fontSize: '1.4rem' }}>
                  Local<span>Fix</span>
                </div>
                <div className="lf-footer-tagline">{t('brand.tagline', 'Verified Services')}</div>
              </div>
              <p className="lf-footer-desc">
                {t('footer.tagline', 'Connecting homeowners with verified local technicians for fast, affordable, reliable doorstep repairs.')}
              </p>
              <div className="lf-footer-socials mt-3">
                <a href="#footer" title="Facebook"><i className="bi bi-facebook" /></a>
                <a href="#footer" title="Instagram"><i className="bi bi-instagram" /></a>
                <a href="#footer" title="Twitter"><i className="bi bi-twitter-x" /></a>
                <a href="#footer" title="WhatsApp"><i className="bi bi-whatsapp" /></a>
              </div>
            </div>

            <div className="col-6 col-md-3 col-lg-2">
              <h6 className="lf-footer-heading">{t('footer.services_heading', 'Services')}</h6>
              <Link to="/workers?category=electrician" className="lf-footer-link">{t('service.electrician', 'Electrician')}</Link>
              <Link to="/workers?category=plumber" className="lf-footer-link">{t('service.plumber', 'Plumber')}</Link>
              <Link to="/workers?category=ac_repair" className="lf-footer-link">{t('service.ac_repair', 'AC Repair')}</Link>
              <Link to="/workers?category=ro_repair" className="lf-footer-link">{t('service.ro_repair', 'RO Repair')}</Link>
              <Link to="/workers?category=carpenter" className="lf-footer-link">{t('service.carpenter', 'Carpenter')}</Link>
              <Link to="/workers?category=cleaning" className="lf-footer-link">{t('service.cleaning', 'Home Cleaning')}</Link>
            </div>

            <div className="col-6 col-md-3 col-lg-2">
              <h6 className="lf-footer-heading">{t('footer.quick_links', 'Company')}</h6>
              <button type="button" className="lf-footer-link btn btn-link p-0 text-start text-decoration-none" onClick={() => setActiveInfoModal('about')}>
                About LocalFix
              </button>
              <a href="mailto:fixxlocal@gmail.com?subject=Careers%20Inquiry%20LocalFix" className="lf-footer-link">Careers</a>
              <button type="button" className="lf-footer-link btn btn-link p-0 text-start text-decoration-none" onClick={() => setActiveInfoModal('privacy')}>
                Privacy Policy
              </button>
              <button type="button" className="lf-footer-link btn btn-link p-0 text-start text-decoration-none" onClick={() => setActiveInfoModal('terms')}>
                Terms of Use
              </button>
            </div>

            <div className="col-6 col-md-3 col-lg-2">
              <h6 className="lf-footer-heading">{t('footer.for_workers', 'For Workers')}</h6>
              <Link to="/auth?mode=register&role=worker" className="lf-footer-link">{t('footer.join_worker', 'Register as Worker')}</Link>
              <Link to="/auth" className="lf-footer-link">{t('footer.worker_login', 'Worker Sign In')}</Link>
              <Link to="/admin/dashboard" className="lf-footer-link">{t('footer.admin_portal', 'Admin Portal')}</Link>
            </div>

            <div className="col-6 col-md-3 col-lg-2">
              <h6 className="lf-footer-heading">{t('footer.helpline', 'Support')}</h6>
              <button type="button" className="lf-footer-link btn btn-link p-0 text-start text-decoration-none" onClick={() => setActiveInfoModal('help')}>
                Help Center
              </button>
              <a href="tel:+911800001234" className="lf-footer-link">📞 1800-001-234</a>
              <a href="mailto:fixxlocal@gmail.com" className="lf-footer-link">✉ fixxlocal@gmail.com</a>
            </div>
          </div>

          <hr className="lf-footer-divider" />
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
            <div className="lf-footer-copy">{t('footer.rights', '© 2026 LocalFix. All rights reserved. Built for reliable doorstep repairs.')}</div>
            <div className="lf-footer-copy">
              <button type="button" className="lf-footer-bottom-link btn btn-link p-0 text-decoration-none" onClick={() => setActiveInfoModal('privacy')}>
                Privacy
              </button>
              <button type="button" className="lf-footer-bottom-link btn btn-link p-0 ms-3 text-decoration-none" onClick={() => setActiveInfoModal('terms')}>
                Terms
              </button>
              <a href="mailto:fixxlocal@gmail.com" className="lf-footer-bottom-link ms-3 text-info">
                <i className="bi bi-envelope-fill me-1" />
                fixxlocal@gmail.com
              </a>
            </div>
          </div>
        </div>
      </footer>

      {/* REACT INFO MODALS */}
      {activeInfoModal && (
        <div
          className="modal d-block show"
          tabIndex="-1"
          style={{ background: 'rgba(15, 23, 42, 0.72)', backdropFilter: 'blur(4px)', zIndex: 1080 }}
          onClick={() => setActiveInfoModal(null)}
        >
          <div className="modal-dialog modal-dialog-centered modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content" style={{ borderRadius: '16px', overflow: 'hidden' }}>
              <div className="modal-header border-0 pb-2">
                <h5 className="modal-title fw-bold">
                  {activeInfoModal === 'about' && 'About LocalFix'}
                  {activeInfoModal === 'help' && 'Help Center & Customer Care'}
                  {activeInfoModal === 'privacy' && 'Privacy Policy'}
                  {activeInfoModal === 'terms' && 'Terms of Use'}
                </h5>
                <button type="button" className="btn-close" aria-label="Close" onClick={() => setActiveInfoModal(null)} />
              </div>

              <div className="modal-body p-4">
                {activeInfoModal === 'about' && (
                  <>
                    <p className="text-muted">
                      LocalFix is North India&apos;s trusted local service marketplace connecting homeowners with verified, background-checked electricians, plumbers, AC technicians, appliance repair experts, and cleaners.
                    </p>
                    <div className="row g-3 my-2">
                      <div className="col-md-4"><div className="p-3 rounded border text-center"><i className="bi bi-shield-check text-success fs-3" /><h6 className="fw-bold mt-2">100% Verified</h6><p className="small text-muted mb-0">Every worker passes identity and trade verification.</p></div></div>
                      <div className="col-md-4"><div className="p-3 rounded border text-center"><i className="bi bi-currency-rupee text-warning fs-3" /><h6 className="fw-bold mt-2">Zero Commission</h6><p className="small text-muted mb-0">Direct upfront pricing with no hidden marketplace cuts.</p></div></div>
                      <div className="col-md-4"><div className="p-3 rounded border text-center"><i className="bi bi-headset text-primary fs-3" /><h6 className="fw-bold mt-2">24/7 Support</h6><p className="small text-muted mb-0">Dedicated team standing by for assistance.</p></div></div>
                    </div>
                  </>
                )}

                {activeInfoModal === 'help' && (
                  <div className="row g-3">
                    <div className="col-md-6">
                      <div className="p-3 rounded border h-100">
                        <div className="fw-bold mb-1"><i className="bi bi-envelope-at-fill text-primary me-2" />Official Support Email</div>
                        <p className="small text-muted mb-2">Write to us for complaints, account help, or worker onboarding:</p>
                        <a href="mailto:fixxlocal@gmail.com" className="fw-bold text-decoration-none">fixxlocal@gmail.com</a>
                      </div>
                    </div>
                    <div className="col-md-6">
                      <div className="p-3 rounded border h-100">
                        <div className="fw-bold mb-1"><i className="bi bi-telephone-fill text-success me-2" />24/7 Helpline</div>
                        <p className="small text-muted mb-2">Toll-free helpline for urgent booking disputes:</p>
                        <a href="tel:+911800001234" className="fw-bold text-decoration-none">1800-001-234</a>
                      </div>
                    </div>
                  </div>
                )}

                {activeInfoModal === 'privacy' && (
                  <p className="text-muted mb-0">
                    LocalFix collects only essential booking and contact information required to match you with nearby verified professionals. Passwords are securely hashed, and personal contact details are shared only with your assigned technician during an active booking. For privacy questions, write to <a href="mailto:fixxlocal@gmail.com">fixxlocal@gmail.com</a>.
                  </p>
                )}

                {activeInfoModal === 'terms' && (
                  <p className="text-muted mb-0">
                    Customers agree to provide accurate location details and pay agreed upfront visiting fees upon inspection completion. Workers agree to maintain verified identity credentials, punctual arrivals, and honest workmanship.
                  </p>
                )}

                <div className="p-3 rounded mt-3" style={{ background: 'rgba(2, 132, 199, 0.08)', borderLeft: '4px solid #0284c7' }}>
                  <div className="fw-semibold text-primary"><i className="bi bi-envelope-check-fill me-2" />Official Support & Feedback Desk</div>
                  <a href="mailto:fixxlocal@gmail.com" className="fw-bold text-decoration-none">fixxlocal@gmail.com</a>
                </div>
              </div>

              <div className="modal-footer border-0 pt-0">
                <button type="button" className="btn btn-secondary btn-sm px-4 rounded-pill" onClick={() => setActiveInfoModal(null)}>
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </PageTransition>
  );
}
