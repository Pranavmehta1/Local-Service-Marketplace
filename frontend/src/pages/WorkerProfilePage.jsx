import { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import StarRating from '../components/StarRating.jsx';
import LeafletMap from '../components/LeafletMap.jsx';
import { LoadingSpinner } from '../components/EmptyState.jsx';
import PageTransition from '../components/PageTransition.jsx';
import api from '../services/api.js';
import LocalFixStorage from '../services/storage.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getDistanceSurcharge, getServiceName } from '../utils/constants.js';
import { normalizeWorker } from '../utils/normalizers.js';

export default function WorkerProfilePage() {
  const { id: paramId } = useParams();
  const [searchParams] = useSearchParams();
  const workerId = paramId || searchParams.get('id');

  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [worker, setWorker] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal state
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const [showReportModal, setShowReportModal] = useState(false);
  const [reportSubject, setReportSubject] = useState('');
  const [reportDesc, setReportDesc] = useState('');
  const [reportPriority, setReportPriority] = useState('medium');
  const [submittingReport, setSubmittingReport] = useState(false);

  const loadWorkerAndReviews = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      let resolvedWorker = null;
      let resolvedReviews = [];

      if (workerId) {
        try {
          const res = await api.get(`/workers/${workerId}`);
          if (res?.worker) {
            resolvedWorker = normalizeWorker(res.worker);
          }
        } catch {
          resolvedWorker = LocalFixStorage.getWorkerById(workerId);
        }

        try {
          const rRes = await api.get(`/workers/${workerId}/reviews`);
          if (Array.isArray(rRes?.reviews)) {
            resolvedReviews = rRes.reviews.map((r) => ({
              ...r,
              id: r._id || r.id,
              customerName: r.customerId?.name || r.customer?.name || r.customerName || 'Verified Customer',
              date: (r.createdAt || r.date || '').split('T')[0],
            }));
          }
        } catch {
          resolvedReviews = LocalFixStorage.getWorkerReviews(workerId);
        }
      }

      if (!resolvedWorker) {
        setError('Worker profile not found.');
      } else {
        setWorker(resolvedWorker);
        setReviews(resolvedReviews);
      }
    } finally {
      setLoading(false);
    }
  }, [workerId]);

  useEffect(() => {
    loadWorkerAndReviews();
  }, [loadWorkerAndReviews]);

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewComment.trim()) {
      showToast('Please write a review comment.', 'danger');
      return;
    }
    setSubmittingReview(true);
    try {
      LocalFixStorage.addReview({
        workerId: worker.id,
        workerName: worker.name,
        customerName: user?.name || 'Verified Customer',
        service: getServiceName(worker.category),
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      showToast('Thank you! Your review has been posted.', 'success');
      setShowReviewModal(false);
      setReviewComment('');
      loadWorkerAndReviews();
    } catch (err) {
      showToast(err.message || 'Could not save review.', 'danger');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    if (!reportSubject.trim() || !reportDesc.trim()) {
      showToast('Please provide issue subject and description.', 'danger');
      return;
    }
    setSubmittingReport(true);
    try {
      if (isAuthenticated && /^[0-9a-fA-F]{24}$/.test(String(worker.id))) {
        await api.post('/complaints', {
          workerId: worker.id,
          subject: reportSubject.trim(),
          description: reportDesc.trim(),
          priority: reportPriority,
        });
      } else {
        LocalFixStorage.addComplaint({
          workerId: worker.id,
          workerName: worker.name,
          service: getServiceName(worker.category),
          serviceCategory: worker.category,
          subject: reportSubject.trim(),
          description: reportDesc.trim(),
          priority: reportPriority,
        });
      }
      showToast('Issue report submitted to LocalFix Quality Desk.', 'success');
      setShowReportModal(false);
      setReportSubject('');
      setReportDesc('');
    } catch (err) {
      showToast(err.message || 'Could not submit issue report.', 'danger');
    } finally {
      setSubmittingReport(false);
    }
  };

  if (loading) {
    return (
      <>
        <Navbar variant="inner" backTo="/workers" backLabel="Back to Search" />
        <div className="container py-5">
          <LoadingSpinner label="Loading technician profile..." />
        </div>
      </>
    );
  }

  if (error || !worker) {
    return (
      <>
        <Navbar variant="inner" backTo="/workers" backLabel="Back to Search" />
        <div className="container py-5 text-center">
          <i className="bi bi-person-x fs-1 text-muted mb-3 d-block" />
          <h4 className="fw-bold">{error || 'Worker Not Found'}</h4>
          <Link to="/workers" className="btn btn-primary rounded-pill px-4 mt-3">
            Browse All Workers
          </Link>
        </div>
      </>
    );
  }

  const surcharge = getDistanceSurcharge(worker);
  const avgRating =
    reviews.length > 0
      ? Math.round((reviews.reduce((s, r) => s + Number(r.rating), 0) / reviews.length) * 10) / 10
      : worker.rating;
  const lat = Number(worker.lat) || 30.901;
  const lng = Number(worker.lng) || 75.8573;

  return (
    <PageTransition>
      <Navbar variant="inner" backTo="/workers" backLabel="Back to Workers" />

      <div className="container py-4 py-lg-5">
        <div className="row g-4">
          {/* LEFT MAIN PROFILE */}
          <div className="col-lg-8">
            <div className="lf-dashboard-card p-4 mb-4">
              <div className="d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-4">
                <div className="d-flex align-items-center gap-3">
                  <img
                    src={
                      worker.avatar ||
                      `https://ui-avatars.com/api/?name=${encodeURIComponent(worker.name)}&background=0F4C81&color=fff&bold=true&size=128`
                    }
                    alt={worker.name}
                    className="rounded-circle object-fit-cover border border-2 border-primary"
                    style={{ width: '82px', height: '82px' }}
                  />
                  <div>
                    <div className="d-flex align-items-center gap-2 flex-wrap">
                      <h3 className="fw-bold mb-0">{worker.name}</h3>
                      {worker.verified && (
                        <span className="badge bg-primary-subtle text-primary rounded-pill">
                          <i className="bi bi-patch-check-fill me-1" /> ID Verified
                        </span>
                      )}
                    </div>
                    <div className="text-primary fw-semibold mt-1">{getServiceName(worker.category)}</div>
                    <div className="text-muted small mt-1">
                      <i className="bi bi-geo-alt me-1" />
                      {worker.area} {worker.state ? `· ${worker.state}` : ''} · {worker.experience} Years Experience
                    </div>
                  </div>
                </div>

                <div className="text-md-end">
                  <div className="fw-bold text-primary fs-3">₹{worker.price}</div>
                  <div className="text-muted small">Standard Visiting Fee</div>
                </div>
              </div>

              {surcharge > 0 && (
                <div className="alert alert-warning rounded-3 small mt-3 mb-0">
                  <i className="bi bi-geo-alt-fill me-1" /> Distance Surcharge: +₹{surcharge} applies for distances beyond 10 km.
                </div>
              )}

              <hr className="my-4" />

              <h5 className="fw-bold mb-2">About Technician</h5>
              <p className="text-muted mb-4">
                {worker.about ||
                  `Verified ${getServiceName(worker.category)} specialist serving ${worker.area || 'local neighborhoods'} with transparent upfront pricing.`}
              </p>

              {Array.isArray(worker.skills) && worker.skills.length > 0 && (
                <>
                  <h6 className="fw-bold mb-2">Verified Skills</h6>
                  <div className="d-flex flex-wrap gap-2 mb-4">
                    {worker.skills.map((s) => (
                      <span key={s} className="badge bg-primary-subtle text-primary rounded-pill px-3 py-2 fw-normal">
                        {s}
                      </span>
                    ))}
                  </div>
                </>
              )}

              <h6 className="fw-bold mb-2">Service Coverage Area (~3 km Radius)</h6>
              <LeafletMap mode="worker-radius" center={[lat, lng]} height="260px" />
            </div>

            {/* RATINGS & REVIEWS */}
            <div className="lf-dashboard-card p-4">
              <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4">
                <div>
                  <h5 className="fw-bold mb-0">Customer Reviews &amp; Ratings</h5>
                  <div className="text-muted small">
                    {avgRating ? `${avgRating} ★ average across ${reviews.length} reviews` : 'No verified ratings yet'}
                  </div>
                </div>
                <div className="d-flex gap-2">
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-primary rounded-pill px-3"
                    onClick={() => setShowReviewModal(true)}
                  >
                    <i className="bi bi-star me-1" /> Rate Technician
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-danger rounded-pill px-3"
                    onClick={() => setShowReportModal(true)}
                  >
                    <i className="bi bi-flag me-1" /> Report Issue
                  </button>
                </div>
              </div>

              {/* 5..1 STAR BREAKDOWN */}
              {reviews.length > 0 && (
                <div className="p-3 rounded-4 border mb-4">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = reviews.filter((r) => Number(r.rating) === star).length;
                    const pct = reviews.length > 0 ? Math.round((count / reviews.length) * 100) : 0;
                    return (
                      <div key={star} className="d-flex align-items-center gap-2 small mb-1">
                        <span style={{ width: '36px' }}>{star} ★</span>
                        <div className="progress flex-grow-1" style={{ height: '7px' }}>
                          <div className="progress-bar bg-warning" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-muted" style={{ width: '28px', textAlign: 'right' }}>{count}</span>
                      </div>
                    );
                  })}
                </div>
              )}

              {reviews.length === 0 ? (
                <div className="text-center py-4 text-muted small">
                  <i className="bi bi-chat-square-text fs-2 opacity-50 d-block mb-2" />
                  No reviews submitted yet for {worker.name}.
                </div>
              ) : (
                <div className="d-grid gap-3">
                  {reviews.map((rev) => (
                    <div key={rev.id} className="p-3 rounded-4 border">
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <div className="fw-bold small">{rev.customerName}</div>
                        <div className="text-muted" style={{ fontSize: '0.75rem' }}>{rev.date}</div>
                      </div>
                      <div className="mb-2">
                        <StarRating rating={rev.rating} />
                      </div>
                      <p className="small text-muted mb-0">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT BOOKING SIDEBAR */}
          <div className="col-lg-4">
            <div className="lf-dashboard-card p-4 sticky-top" style={{ top: '88px' }}>
              <h5 className="fw-bold mb-3">Quick Booking</h5>
              <div className="d-flex justify-content-between small mb-2">
                <span className="text-muted">Base Visiting Fee</span>
                <strong className="text-primary">₹{worker.price}</strong>
              </div>
              <div className="d-flex justify-content-between small mb-2">
                <span className="text-muted">Working Hours</span>
                <span>{worker.workingHours || '09:00 AM - 07:00 PM'}</span>
              </div>
              <div className="d-flex justify-content-between small mb-3">
                <span className="text-muted">Status</span>
                <span className={worker.available ? 'text-success fw-semibold' : 'text-secondary'}>
                  {worker.available ? '● Accepting Jobs' : '● Offline'}
                </span>
              </div>

              <div className="d-grid gap-2">
                <Link to={`/book?worker=${worker.id}`} className="btn btn-primary rounded-pill py-2 fw-bold">
                  <i className="bi bi-calendar-check me-2" />
                  Book Now (₹{worker.price})
                </Link>
                {worker.phone && (
                  <a href={`tel:${worker.phone}`} className="btn btn-outline-secondary rounded-pill py-2">
                    <i className="bi bi-telephone me-2" /> Call Technician
                  </a>
                )}
              </div>

              <hr className="my-3" />
              <div className="small text-muted d-grid gap-2">
                <div><i className="bi bi-shield-check text-success me-2" />Zero commission or hidden platform fees</div>
                <div><i className="bi bi-check2-all text-primary me-2" />Pay directly only after inspection/work</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* RATE WORKER MODAL */}
      {showReviewModal && (
        <div className="modal d-block show" style={{ background: 'rgba(15,23,42,0.72)', zIndex: 1080 }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-4">
              <form onSubmit={handleSubmitReview}>
                <div className="modal-header border-0">
                  <h5 className="modal-title fw-bold">Rate {worker.name}</h5>
                  <button type="button" className="btn-close" onClick={() => setShowReviewModal(false)} />
                </div>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label fw-semibold small">Star Rating</label>
                    <div className="d-flex gap-2 fs-3">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <button
                          key={s}
                          type="button"
                          className="btn p-0 border-0 bg-transparent text-warning"
                          onClick={() => setReviewRating(s)}
                        >
                          <i className={`bi ${s <= reviewRating ? 'bi-star-fill' : 'bi-star'}`} />
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="form-label fw-semibold small">Your Experience</label>
                    <textarea
                      className="form-control"
                      rows="3"
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="Describe punctuality, quality, and pricing..."
                      required
                    />
                  </div>
                </div>
                <div className="modal-footer border-0">
                  <button type="button" className="btn btn-outline-secondary rounded-pill" onClick={() => setShowReviewModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary rounded-pill px-4" disabled={submittingReview}>
                    Post Review
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* REPORT ISSUE MODAL */}
      {showReportModal && (
        <div className="modal d-block show" style={{ background: 'rgba(15,23,42,0.72)', zIndex: 1080 }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-4">
              <form onSubmit={handleSubmitReport}>
                <div className="modal-header border-0">
                  <h5 className="modal-title fw-bold text-danger">Report Issue</h5>
                  <button type="button" className="btn-close" onClick={() => setShowReportModal(false)} />
                </div>
                <div className="modal-body d-grid gap-3">
                  <div>
                    <label className="form-label fw-semibold small">Subject</label>
                    <input
                      type="text"
                      className="form-control"
                      value={reportSubject}
                      onChange={(e) => setReportSubject(e.target.value)}
                      placeholder="e.g. Overcharging or unprofessional behavior"
                      required
                    />
                  </div>
                  <div>
                    <label className="form-label fw-semibold small">Priority</label>
                    <select className="form-select" value={reportPriority} onChange={(e) => setReportPriority(e.target.value)}>
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High (Urgent)</option>
                    </select>
                  </div>
                  <div>
                    <label className="form-label fw-semibold small">Details</label>
                    <textarea
                      className="form-control"
                      rows="3"
                      value={reportDesc}
                      onChange={(e) => setReportDesc(e.target.value)}
                      placeholder="Explain what happened..."
                      required
                    />
                  </div>
                </div>
                <div className="modal-footer border-0">
                  <button type="button" className="btn btn-outline-secondary rounded-pill" onClick={() => setShowReportModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-danger rounded-pill px-4" disabled={submittingReport}>
                    Submit Report
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </PageTransition>
  );
}
