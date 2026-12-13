import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import StarRating from '../components/StarRating.jsx';
import LeafletMap from '../components/LeafletMap.jsx';
import { LoadingSpinner } from '../components/EmptyState.jsx';
import PageTransition from '../components/PageTransition.jsx';
import api from '../services/api.js';
import { useI18n } from '../context/I18nContext.jsx';
import { getDistanceSurcharge, getServiceName, LF_SERVICES, LF_STATES } from '../utils/constants.js';
import { normalizeWorker } from '../utils/normalizers.js';

export default function WorkerSearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { t, lang } = useI18n();

  const [categories, setCategories] = useState(LF_SERVICES.map((s) => ({ id: s.id, name: s.name, icon: s.icon })));
  const [categoryError, setCategoryError] = useState('');

  // Filter states initialized from URL params
  const [query, setQuery] = useState(() => searchParams.get('query') || '');
  const [stateFilter, setStateFilter] = useState(() => searchParams.get('state') || 'all');
  const [area, setArea] = useState(() => searchParams.get('area') || '');
  const [category, setCategory] = useState(() => searchParams.get('category') || '');
  const [minRating, setMinRating] = useState(() => searchParams.get('minRating') || '');
  const [maxPrice, setMaxPrice] = useState(() => Number(searchParams.get('maxPrice')) || 500);
  const [sortBy, setSortBy] = useState(() => searchParams.get('sort') || 'rating');

  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'map'
  const [workers, setWorkers] = useState([]);
  const [platformStats, setPlatformStats] = useState({ registeredWorkers: 0, verifiedWorkers: 0 });
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');

  // Sync URL query params cleanly when landing page links to ?category=...&area=...
  useEffect(() => {
    const catParam = searchParams.get('category');
    const areaParam = searchParams.get('area');
    if (catParam !== null && catParam !== category) setCategory(catParam);
    if (areaParam !== null && areaParam !== area) setArea(areaParam);
  }, [searchParams]);

  // Load categories from backend API
  useEffect(() => {
    let active = true;
    const loadCategories = async () => {
      try {
        const res = await api.get('/workers/categories');
        if (active && res?.success && Array.isArray(res.categories) && res.categories.length > 0) {
          setCategories(res.categories);
          setCategoryError('');
        }
      } catch (err) {
        if (active) setCategoryError(err.message || 'Could not refresh categories from server');
      }
    };
    loadCategories();
    return () => {
      active = false;
    };
  }, []);

  const loadWorkers = useCallback(async () => {
    setLoading(true);
    setFetchError('');
    try {
      const qs = new URLSearchParams();
      if (category) qs.set('category', category);
      if (stateFilter && stateFilter !== 'all') qs.set('state', stateFilter);
      if (area.trim()) qs.set('area', area.trim());
      if (minRating) qs.set('minRating', minRating);
      if (maxPrice && maxPrice < 600) qs.set('maxPrice', String(maxPrice));
      if (query.trim()) qs.set('query', query.trim());
      if (sortBy) qs.set('sort', sortBy);

      const [workerRes, statsRes] = await Promise.all([
        api.get(`/workers?${qs.toString()}`),
        api.get('/platform/stats').catch(() => null),
      ]);

      const rawList = Array.isArray(workerRes?.workers) ? workerRes.workers : [];
      let normalized = rawList.map(normalizeWorker);

      if (stateFilter && stateFilter !== 'all') {
        const sLower = stateFilter.toLowerCase();
        normalized = normalized.filter(
          (w) =>
            w.state.toLowerCase().includes(sLower) ||
            w.area.toLowerCase().includes(sLower) ||
            w.city.toLowerCase().includes(sLower)
        );
      }
      if (area.trim()) {
        const aLower = area.trim().toLowerCase();
        normalized = normalized.filter(
          (w) =>
            w.area.toLowerCase().includes(aLower) ||
            w.city.toLowerCase().includes(aLower) ||
            (w.location || '').toLowerCase().includes(aLower)
        );
      }
      if (query.trim()) {
        const qLower = query.trim().toLowerCase();
        normalized = normalized.filter(
          (w) =>
            w.name.toLowerCase().includes(qLower) ||
            w.category.toLowerCase().includes(qLower) ||
            w.area.toLowerCase().includes(qLower) ||
            w.skills.some((sk) => sk.toLowerCase().includes(qLower))
        );
      }
      if (minRating) {
        normalized = normalized.filter((w) => w.rating !== null && w.rating >= Number(minRating));
      }
      if (maxPrice && maxPrice < 600) {
        normalized = normalized.filter((w) => w.price <= Number(maxPrice));
      }

      // Client-side sort consistency
      if (sortBy === 'price_low') normalized.sort((a, b) => a.price - b.price);
      else if (sortBy === 'price_high') normalized.sort((a, b) => b.price - a.price);
      else if (sortBy === 'exp') normalized.sort((a, b) => b.experience - a.experience);
      else normalized.sort((a, b) => (b.rating || 0) - (a.rating || 0));

      setWorkers(normalized);
      if (statsRes?.success) {
        setPlatformStats({
          registeredWorkers: Number(statsRes.registeredWorkers || 0),
          verifiedWorkers: Number(statsRes.verifiedWorkers || 0),
        });
      }
    } catch (err) {
      setFetchError(err.message || 'Could not load workers from server.');
      setWorkers([]);
    } finally {
      setLoading(false);
    }
  }, [category, stateFilter, area, minRating, maxPrice, query, sortBy]);

  useEffect(() => {
    const timer = setTimeout(loadWorkers, 180);
    return () => clearTimeout(timer);
  }, [loadWorkers]);

  const handleReset = () => {
    setQuery('');
    setStateFilter('all');
    setArea('');
    setCategory('');
    setMinRating('');
    setMaxPrice(500);
    setSortBy('rating');
    setSearchParams({});
  };

  const countLabel = () => {
    if (loading) return 'Searching workers...';
    if (workers.length > 0) {
      return `Showing ${workers.length} verified ${workers.length === 1 ? 'worker' : 'workers'}`;
    }
    if (platformStats.registeredWorkers > 0) {
      return `0 verified workers matching filters (${platformStats.registeredWorkers} registered pending verification)`;
    }
    return t('search.zero_found', '0 Verified Workers Found Across All Locations.');
  };

  return (
    <PageTransition>
      <Navbar variant="inner" backTo="/" backLabel={t('nav.back_to_home', 'Back to Home')} />

      <div className="container py-4 py-lg-5">
        <div className="d-flex justify-content-between align-items-end flex-wrap gap-3 mb-4">
          <div>
            <h2 className="fw-bold mb-1">{t('search.title', 'Verified Service Workers Near You')}</h2>
            <p className="text-muted mb-0">
              {t('search.subtitle', 'Showing verified electricians, plumbers, and technicians available for instant home service.')}
            </p>
          </div>
          <div className="d-flex gap-2">
            <button
              type="button"
              className={`btn btn-sm rounded-pill px-3 ${viewMode === 'grid' ? 'btn-primary' : 'btn-outline-secondary'}`}
              onClick={() => setViewMode('grid')}
            >
              <i className="bi bi-grid-3x3-gap me-1" />
              {t('search.grid_view', 'Grid View')}
            </button>
            <button
              type="button"
              className={`btn btn-sm rounded-pill px-3 ${viewMode === 'map' ? 'btn-primary' : 'btn-outline-secondary'}`}
              onClick={() => setViewMode('map')}
            >
              <i className="bi bi-geo-alt me-1" />
              {t('search.map_view', 'Map View')}
            </button>
          </div>
        </div>

        <div className="row g-4">
          {/* FILTER SIDEBAR */}
          <div className="col-lg-3">
            <div className="lf-filter-card sticky-top" style={{ top: '84px', zIndex: 5 }}>
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h6 className="fw-bold mb-0">{t('search.filter_workers', 'Filter Workers')}</h6>
                <button type="button" className="btn btn-link btn-sm p-0 text-decoration-none" onClick={handleReset}>
                  {t('search.reset', 'Reset')}
                </button>
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold small">{t('search.search_keywords', 'Search Keywords')}</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder={t('search.ph_keywords', 'Name, skill, keyword...')}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold small">{t('auth.lbl_state', 'State')}</label>
                <select className="form-select form-select-sm" value={stateFilter} onChange={(e) => setStateFilter(e.target.value)}>
                  <option value="all">All States</option>
                  {LF_STATES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold small">{t('auth.lbl_city_area', 'City / Area')}</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder={t('search.ph_city_area', 'e.g. Ludhiana, Model Town...')}
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                />
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold small">{t('auth.lbl_service_trade', 'Service Category')}</label>
                <select className="form-select form-select-sm" value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {getServiceName(cat.id, lang)}
                    </option>
                  ))}
                </select>
                {categoryError && <div className="text-warning small mt-1">{categoryError}</div>}
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold small">Minimum Rating</label>
                <select className="form-select form-select-sm" value={minRating} onChange={(e) => setMinRating(e.target.value)}>
                  <option value="">Any Rating</option>
                  <option value="4.5">4.5 ★ &amp; Above</option>
                  <option value="4">4.0 ★ &amp; Above</option>
                  <option value="3.5">3.5 ★ &amp; Above</option>
                </select>
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold small d-flex justify-content-between">
                  <span>Max Visit Charge</span>
                  <strong className="text-primary">{maxPrice >= 600 ? 'Any' : `₹${maxPrice}`}</strong>
                </label>
                <input
                  type="range"
                  className="form-range"
                  min="100"
                  max="600"
                  step="50"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                />
              </div>

              <div>
                <label className="form-label fw-semibold small">Sort By</label>
                <select className="form-select form-select-sm" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                  <option value="rating">Highest Rated</option>
                  <option value="price_low">Lowest Visit Fee</option>
                  <option value="price_high">Highest Visit Fee</option>
                  <option value="exp">Most Experienced</option>
                </select>
              </div>
            </div>
          </div>

          {/* RESULTS AREA */}
          <div className="col-lg-9">
            <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
              <div className="text-muted small fw-semibold">{countLabel()}</div>
            </div>

            {fetchError ? (
              <div className="lf-dashboard-card p-5 text-center border-danger">
                <i className="bi bi-wifi-off fs-1 text-danger mb-3 d-block" />
                <h5 className="fw-bold">Failed to Connect to Worker Directory</h5>
                <p className="text-muted small mb-3">{fetchError}</p>
                <button type="button" className="btn btn-primary btn-sm rounded-pill px-4" onClick={loadWorkers}>
                  <i className="bi bi-arrow-clockwise me-1" /> Retry
                </button>
              </div>
            ) : loading ? (
              <div className="lf-dashboard-card p-4">
                <LoadingSpinner label="Searching verified technicians from MongoDB..." />
              </div>
            ) : viewMode === 'map' ? (
              <div className="lf-dashboard-card p-3">
                <LeafletMap mode="search" workers={workers} height="520px" />
                <div className="small text-muted mt-2 text-center">
                  Click any map pin to view technician fees and profile link.
                </div>
              </div>
            ) : workers.length === 0 ? (
              <div className="lf-dashboard-card p-5 text-center">
                {platformStats.registeredWorkers > 0 && !query && !category && stateFilter === 'all' && !area ? (
                  <>
                    <i className="bi bi-hourglass-split fs-1 text-warning mb-3 d-block" />
                    <h5 className="fw-bold mb-1">Worker Verification in Progress</h5>
                    <p className="text-muted small mb-3" style={{ maxWidth: '480px', margin: '0 auto' }}>
                      We currently have <strong>{platformStats.registeredWorkers}</strong> registered service{' '}
                      {platformStats.registeredWorkers === 1 ? 'worker' : 'workers'} whose verification is pending admin approval. Approved workers appear here automatically.
                    </p>
                    <div className="d-flex justify-content-center gap-2 mt-3 flex-wrap">
                      <Link to="/admin/dashboard" className="btn btn-outline-primary btn-sm rounded-pill px-4">
                        <i className="bi bi-shield-check me-1" /> Open Admin Portal to Approve
                      </Link>
                      <button type="button" className="btn btn-outline-secondary btn-sm rounded-pill px-3" onClick={handleReset}>
                        Reset Filters
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <i className="bi bi-search fs-1 text-muted opacity-50 mb-3 d-block" />
                    <h5 className="fw-bold mb-1">No Verified Workers Found</h5>
                    <p className="text-muted small mb-3">
                      {platformStats.registeredWorkers === 0
                        ? 'There are currently no registered or verified workers matching your selection.'
                        : 'Try clearing some filters or switching locations.'}
                    </p>
                    <div className="d-flex justify-content-center gap-2 flex-wrap">
                      <button type="button" className="btn btn-primary btn-sm rounded-pill px-4" onClick={handleReset}>
                        Clear Filters
                      </button>
                      <Link to="/auth?mode=register&role=worker" className="btn btn-outline-primary btn-sm rounded-pill px-4">
                        Register as Worker
                      </Link>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="row g-4">
                {workers.map((w) => {
                  const surcharge = getDistanceSurcharge(w);
                  return (
                    <div key={w.id} className="col-md-6">
                      <div className="lf-worker-card h-100 d-flex flex-column justify-content-between">
                        <div>
                          <div className="d-flex justify-content-between align-items-start gap-3 mb-3">
                            <div className="d-flex align-items-center gap-3">
                              <img
                                src={
                                  w.avatar ||
                                  `https://ui-avatars.com/api/?name=${encodeURIComponent(w.name)}&background=0F4C81&color=fff&bold=true`
                                }
                                alt={w.name}
                                className="rounded-circle object-fit-cover"
                                style={{ width: '56px', height: '56px', flexShrink: 0 }}
                              />
                              <div>
                                <h6 className="fw-bold mb-0 d-flex align-items-center gap-1 flex-wrap">
                                  <span>{w.name}</span>
                                  {w.verified && (
                                    <i className="bi bi-patch-check-fill text-primary" title="Verified Worker" />
                                  )}
                                </h6>
                                <div className="text-primary fw-semibold small">{getServiceName(w.category, lang)}</div>
                                <div className="text-muted" style={{ fontSize: '0.78rem' }}>
                                  <i className="bi bi-geo-alt me-1" />
                                  {w.area || w.city || w.state || 'Local Area'}
                                </div>
                              </div>
                            </div>

                            <span
                              className={`badge rounded-pill ${
                                w.available ? 'bg-success-subtle text-success' : 'bg-secondary-subtle text-secondary'
                              }`}
                            >
                              {w.available ? 'Available' : 'Busy'}
                            </span>
                          </div>

                          <div className="d-flex align-items-center gap-3 small mb-3 flex-wrap">
                            <span>
                              <StarRating rating={w.rating} />{' '}
                              {w.reviewsCount > 0 ? <strong className="ms-1">({w.reviewsCount})</strong> : null}
                            </span>
                            <span className="text-muted">· {w.experience} yrs exp</span>
                          </div>

                          {Array.isArray(w.skills) && w.skills.length > 0 && (
                            <div className="d-flex flex-wrap gap-1 mb-3">
                              {w.skills.slice(0, 4).map((skill) => (
                                <span key={skill} className="badge bg-primary-subtle text-primary rounded-pill fw-normal">
                                  {skill}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="d-flex justify-content-between align-items-center pt-3 border-top gap-2">
                          <div>
                            <div className="fw-bold text-primary fs-5">₹{w.price}</div>
                            <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                              Visit fee {surcharge > 0 ? `(+₹${surcharge} >10km)` : ''}
                            </div>
                          </div>
                          <div className="d-flex gap-2">
                            <Link to={`/workers/${w.id}`} className="btn btn-outline-primary btn-sm rounded-pill px-3">
                              Profile
                            </Link>
                            <Link to={`/book?worker=${w.id}`} className="btn btn-primary btn-sm rounded-pill px-3 fw-semibold">
                              Book Now
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
