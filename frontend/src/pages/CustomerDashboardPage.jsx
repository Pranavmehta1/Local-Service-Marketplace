import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DashboardSidebar, DashboardTopbar } from '../components/DashboardSidebar.jsx';
import StatCard from '../components/StatCard.jsx';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge.jsx';
import DoubleTick from '../components/DoubleTick.jsx';
import BookingTracker from '../components/BookingTracker.jsx';
import StarRating from '../components/StarRating.jsx';
import { EmptyState, LoadingSpinner } from '../components/EmptyState.jsx';
import PageTransition from '../components/PageTransition.jsx';
import api from '../services/api.js';
import LocalFixStorage from '../services/storage.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getServiceName, getTimeGreeting } from '../utils/constants.js';
import { normalizeBooking } from '../utils/normalizers.js';
import useDashboardTab from '../hooks/useDashboardTab.js';

const CUSTOMER_TABS = ['overview', 'bookings', 'complaints', 'reviews', 'profile'];

export default function CustomerDashboardPage() {
  const { user, isAuthenticated, updateUser } = useAuth();
  const { lang, t } = useI18n();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useDashboardTab(CUSTOMER_TABS, 'overview');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [bookingFilter, setBookingFilter] = useState('all');

  const [bookings, setBookings] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  // Profile form state
  const [profName, setProfName] = useState(user?.name || '');
  const [profPhone, setProfPhone] = useState(user?.phone || '');
  const [profLocation, setProfLocation] = useState(user?.location || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // Modals
  const [rateTarget, setRateTarget] = useState(null);
  const [rateStars, setRateStars] = useState(5);
  const [rateComment, setRateComment] = useState('');

  const [complaintTarget, setComplaintTarget] = useState(null);
  const [compSubject, setCompSubject] = useState('');
  const [compDesc, setCompDesc] = useState('');
  const [compPriority, setCompPriority] = useState('medium');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      let bkList = LocalFixStorage.getUserBookings(user);
      let cpList = LocalFixStorage.getUserComplaints(user);
      let ntList = LocalFixStorage.getNotifications(user?.id);
      const revList = LocalFixStorage.getUserReviews(user?.id);

      if (isAuthenticated) {
        const [bRes, cRes, nRes] = await Promise.all([
          api.get('/bookings/customer').catch(() => null),
          api.get('/complaints/customer').catch(() => null),
          api.get('/notifications').catch(() => null),
        ]);

        if (Array.isArray(bRes?.bookings)) {
          bkList = bRes.bookings.map((b) => normalizeBooking(b, lang));
        }

        if (Array.isArray(cRes?.complaints)) {
          cpList = cRes.complaints.map((c) => ({
            ...c,
            id: c._id || c.id,
            workerName: c.workerId?.userId?.name || c.workerName || 'Technician',
            createdAt: (c.createdAt || '').split('T')[0],
          }));
        }

        if (Array.isArray(nRes?.notifications)) {
          ntList = nRes.notifications;
        }
      }

      setBookings(bkList);
      setComplaints(cpList);
      setReviews(revList);
      setNotifications(ntList);
    } finally {
      setLoading(false);
    }
  }, [user, isAuthenticated, lang]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCancelBooking = async (booking) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;
    try {
      if (isAuthenticated && /^[0-9a-fA-F]{24}$/.test(String(booking.id))) {
        await api.put(`/bookings/${booking.id}/cancel`, {});
      } else {
        LocalFixStorage.updateBookingStatus(booking.id, 'cancelled');
      }
      showToast('Booking cancelled.', 'info');
      loadData();
    } catch (err) {
      showToast(err.message || 'Could not cancel booking.', 'danger');
    }
  };

  const handleConfirmDone = async (booking) => {
    try {
      if (isAuthenticated && /^[0-9a-fA-F]{24}$/.test(String(booking.id))) {
        await api.put(`/bookings/${booking.id}/status`, { status: 'completed', confirmedByCustomer: true }).catch(() => {});
      }
      LocalFixStorage.confirmBookingDone(booking.id);
      setBookings((prev) => prev.map((b) => (b.id === booking.id ? { ...b, confirmedByCustomer: true, status: 'completed' } : b)));
      showToast('Completion confirmed! Please leave a review.', 'success');
      setRateTarget(booking);
    } catch (err) {
      showToast(err.message || 'Action failed.', 'danger');
    }
  };

  const handleDisputeBooking = (booking) => {
    LocalFixStorage.reopenBooking(booking.id, 'Customer reported issue / incomplete repair');
    showToast('Work reopened and worker notified.', 'warning');
    loadData();
  };

  const handleSaveReview = async (e) => {
    e.preventDefault();
    if (!rateTarget || !rateComment.trim()) return;
    try {
      if (isAuthenticated && /^[0-9a-fA-F]{24}$/.test(String(rateTarget.id))) {
        await api.post('/reviews', {
          bookingId: rateTarget.id,
          rating: rateStars,
          comment: rateComment.trim(),
        }).catch(() => {});
      }
      LocalFixStorage.addReview({
        workerId: rateTarget.workerId,
        workerName: rateTarget.workerName,
        bookingId: rateTarget.id,
        service: rateTarget.service,
        rating: rateStars,
        comment: rateComment.trim(),
      });
      showToast('Thank you! Your review has been posted.', 'success');
      setRateTarget(null);
      setRateComment('');
      loadData();
    } catch (err) {
      showToast(err.message || 'Failed to save review.', 'danger');
    }
  };

  const handleSubmitComplaint = async (e) => {
    e.preventDefault();
    if (!compSubject.trim() || !compDesc.trim()) return;
    try {
      if (isAuthenticated && /^[0-9a-fA-F]{24}$/.test(String(complaintTarget?.workerId || ''))) {
        await api.post('/complaints', {
          bookingId: complaintTarget?.id,
          workerId: complaintTarget?.workerId,
          subject: compSubject.trim(),
          description: compDesc.trim(),
          priority: compPriority,
        });
      } else {
        LocalFixStorage.addComplaint({
          bookingId: complaintTarget?.id || '',
          workerId: complaintTarget?.workerId || '',
          workerName: complaintTarget?.workerName || 'Service Support',
          service: complaintTarget?.service || 'General Service',
          subject: compSubject.trim(),
          description: compDesc.trim(),
          priority: compPriority,
        });
      }
      showToast('Complaint filed with LocalFix Support.', 'success');
      setComplaintTarget(null);
      setCompSubject('');
      setCompDesc('');
      loadData();
    } catch (err) {
      showToast(err.message || 'Failed to submit complaint.', 'danger');
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      if (isAuthenticated) {
        await api.put('/users/profile', { name: profName.trim(), phone: profPhone.trim(), location: profLocation.trim() });
      }
      updateUser({ name: profName.trim(), phone: profPhone.trim(), location: profLocation.trim() });
      showToast('Profile saved successfully!', 'success');
    } catch (err) {
      showToast(err.message || 'Could not update profile.', 'danger');
    } finally {
      setSavingProfile(false);
    }
  };

  const sidebarItems = [
    { id: 'overview', label: t('cust.tab_overview', 'Overview'), icon: 'bi-grid-1x2' },
    { id: 'bookings', label: t('cust.tab_bookings', 'My Bookings'), icon: 'bi-calendar2-check', badge: bookings.length, badgeClass: 'bg-primary text-white' },
    { id: 'complaints', label: t('cust.tab_complaints', 'Complaints'), icon: 'bi-exclamation-diamond', badge: complaints.filter((c) => c.status !== 'resolved').length },
    { id: 'reviews', label: t('cust.tab_reviews', 'My Reviews'), icon: 'bi-star' },
    { id: 'profile', label: t('cust.tab_profile', 'Account Profile'), icon: 'bi-person-gear' },
  ];

  const activeBookings = bookings.filter((b) => ['requested', 'accepted', 'in_progress'].includes(b.status));
  const completedBookings = bookings.filter((b) => b.status === 'completed');
  const nextBooking = activeBookings[0] || null;
  const awaitingConfirm = completedBookings.find((b) => !b.confirmedByCustomer);
  const filteredBookings =
    bookingFilter === 'all' ? bookings : bookings.filter((b) => b.status === bookingFilter);
  const unreadNotifs = notifications.filter((n) => n.unread).length;

  return (
    <PageTransition>
      <div className="lf-dash">
        <DashboardSidebar
          items={sidebarItems}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
        />

        <div className="lf-main">
          <DashboardTopbar
            title={`${getTimeGreeting(lang)}, ${(user?.name || 'Customer').split(' ')[0]}!`}
            subtitle={user?.location || 'LocalFix Customer Account'}
            onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
            notifications={notifications}
            unreadCount={unreadNotifs}
            rightSlot={
              <Link to="/workers" className="btn btn-primary btn-sm rounded-pill px-3 fw-semibold">
                <i className="bi bi-plus-lg me-1" /> Book New Service
              </Link>
            }
          />

          <div className="p-3 p-lg-4">
            {loading ? (
              <LoadingSpinner label="Loading your dashboard..." />
            ) : (
              <>
                {/* OVERVIEW TAB */}
                {activeTab === 'overview' && (
                  <div className="d-grid gap-4">
                    <div className="row g-3">
                      <StatCard icon="bi-calendar-check" iconClass="bg-primary-subtle text-primary" value={bookings.length} label="Total Bookings" />
                      <StatCard icon="bi-hourglass-split" iconClass="bg-warning-subtle text-warning" value={activeBookings.length} label="Active Requests" />
                      <StatCard icon="bi-patch-check" iconClass="bg-success-subtle text-success" value={completedBookings.length} label="Completed Repairs" />
                      <StatCard icon="bi-chat-dots" iconClass="bg-info-subtle text-info" value={reviews.length} label="Reviews Given" />
                    </div>

                    {awaitingConfirm && (
                      <div className="lf-panel p-4 border-warning">
                        <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
                          <div>
                            <h5 className="fw-bold mb-1">
                              <i className="bi bi-check2-all text-primary me-2" />
                              Did {awaitingConfirm.workerName} complete your {awaitingConfirm.service}?
                            </h5>
                            <div className="text-muted small">
                              Confirming turns double-tick blue and completes booking #{awaitingConfirm.id}.
                            </div>
                          </div>
                          <div className="d-flex gap-2">
                            <button type="button" className="btn btn-success btn-sm rounded-pill px-3" onClick={() => handleConfirmDone(awaitingConfirm)}>
                              <i className="bi bi-check-lg me-1" /> Yes, Confirm Done
                            </button>
                            <button type="button" className="btn btn-outline-danger btn-sm rounded-pill px-3" onClick={() => handleDisputeBooking(awaitingConfirm)}>
                              Not Completed / Issue
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="lf-panel p-4">
                      <div className="d-flex justify-content-between align-items-center mb-3">
                        <h5 className="fw-bold mb-0">Live Service Tracker</h5>
                        {nextBooking && <StatusBadge status={nextBooking.status} />}
                      </div>
                      {nextBooking ? (
                        <>
                          <div className="small text-muted mb-3">
                            <strong>{nextBooking.service}</strong> with <strong>{nextBooking.workerName}</strong> · {nextBooking.date} ({nextBooking.slot})
                          </div>
                          <BookingTracker status={nextBooking.status} confirmedByCustomer={nextBooking.confirmedByCustomer} />
                        </>
                      ) : (
                        <EmptyState
                          icon="bi-calendar2-plus"
                          title="No active booking right now"
                          subtitle="Find verified electricians, plumbers, or AC technicians near you."
                          actionLabel="Find Workers"
                          actionTo="/workers"
                        />
                      )}
                    </div>

                    <div className="lf-panel p-4">
                      <div className="d-flex justify-content-between align-items-center mb-3">
                        <h5 className="fw-bold mb-0">Recent Bookings</h5>
                        <button type="button" className="btn btn-link btn-sm p-0 text-decoration-none" onClick={() => setActiveTab('bookings')}>
                          View All
                        </button>
                      </div>
                      {bookings.length === 0 ? (
                        <div className="text-muted small py-3 text-center">No bookings found yet.</div>
                      ) : (
                        <div className="d-grid gap-3">
                          {bookings.slice(0, 3).map((b) => (
                            <div key={b.id} className="p-3 rounded-4 border d-flex justify-content-between align-items-center flex-wrap gap-3">
                              <div>
                                <div className="fw-bold d-flex align-items-center gap-2">
                                  <span>{b.service}</span>
                                  <DoubleTick booking={b} />
                                </div>
                                <div className="text-muted small">
                                  {b.workerName} · {b.date} · {b.slot}
                                </div>
                              </div>
                              <div className="d-flex align-items-center gap-3">
                                <span className="fw-bold text-primary">₹{b.totalPrice || b.price}</span>
                                <StatusBadge status={b.status} />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* BOOKINGS TAB */}
                {activeTab === 'bookings' && (
                  <div className="lf-panel p-4">
                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
                      <h5 className="fw-bold mb-0">All My Bookings</h5>
                      <div className="d-flex gap-2 flex-wrap">
                        {['all', 'requested', 'accepted', 'completed', 'cancelled'].map((f) => (
                          <button
                            key={f}
                            type="button"
                            className={`btn btn-sm rounded-pill px-3 ${bookingFilter === f ? 'btn-primary' : 'btn-outline-secondary'}`}
                            onClick={() => setBookingFilter(f)}
                          >
                            {f.charAt(0).toUpperCase() + f.slice(1)}
                          </button>
                        ))}
                      </div>
                    </div>

                    {filteredBookings.length === 0 ? (
                      <EmptyState
                        icon="bi-calendar-x"
                        title="No bookings match this filter"
                        actionLabel="Book a Technician"
                        actionTo="/workers"
                      />
                    ) : (
                      <div className="d-grid gap-3">
                        {filteredBookings.map((b) => (
                          <div key={b.id} className="p-3 rounded-4 border">
                            <div className="d-flex justify-content-between align-items-start flex-wrap gap-3">
                              <div>
                                <div className="fw-bold d-flex align-items-center gap-2">
                                  <span>{b.service}</span>
                                  <DoubleTick booking={b} />
                                  <StatusBadge status={b.status} />
                                </div>
                                <div className="text-muted small mt-1">
                                  Technician: <strong>{b.workerName}</strong> · Date: {b.date} · {b.slot}
                                </div>
                                <div className="text-muted small">Problem: {b.problemDescription || 'Service visit'}</div>
                              </div>
                              <div className="text-end">
                                <div className="fw-bold text-primary fs-5">₹{b.totalPrice || b.price}</div>
                                <div className="d-flex gap-2 mt-2 flex-wrap justify-content-end">
                                  {['requested', 'accepted'].includes(b.status) && (
                                    <button type="button" className="btn btn-sm btn-outline-danger rounded-pill px-3" onClick={() => handleCancelBooking(b)}>
                                      Cancel
                                    </button>
                                  )}
                                  {b.status === 'completed' && !b.confirmedByCustomer && (
                                    <button type="button" className="btn btn-sm btn-success rounded-pill px-3" onClick={() => handleConfirmDone(b)}>
                                      Confirm Done
                                    </button>
                                  )}
                                  {b.status === 'completed' && !b.rating && (
                                    <button type="button" className="btn btn-sm btn-outline-warning rounded-pill px-3" onClick={() => setRateTarget(b)}>
                                      Rate Worker
                                    </button>
                                  )}
                                  <button type="button" className="btn btn-sm btn-outline-secondary rounded-pill px-3" onClick={() => setComplaintTarget(b)}>
                                    Report Issue
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* COMPLAINTS TAB */}
                {activeTab === 'complaints' && (
                  <div className="lf-panel p-4">
                    <div className="d-flex justify-content-between align-items-center mb-4">
                      <h5 className="fw-bold mb-0">My Complaints &amp; Support Tickets</h5>
                      <button type="button" className="btn btn-danger btn-sm rounded-pill px-3" onClick={() => setComplaintTarget({})}>
                        <i className="bi bi-plus-lg me-1" /> New Complaint
                      </button>
                    </div>
                    {complaints.length === 0 ? (
                      <EmptyState icon="bi-shield-check" title="No complaints filed" subtitle="Everything looks smooth! If you ever face an issue, file a ticket here or email fixxlocal@gmail.com." />
                    ) : (
                      <div className="d-grid gap-3">
                        {complaints.map((c) => (
                          <div key={c.id} className="p-3 rounded-4 border d-flex justify-content-between align-items-start flex-wrap gap-2">
                            <div>
                              <div className="fw-bold">{c.subject}</div>
                              <div className="small text-muted mb-1">{c.description}</div>
                              <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                                Against: {c.workerName} · Filed {c.createdAt}
                              </div>
                            </div>
                            <div className="d-flex gap-2 align-items-center">
                              <PriorityBadge priority={c.priority} />
                              <StatusBadge status={c.status} />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* REVIEWS TAB */}
                {activeTab === 'reviews' && (
                  <div className="lf-panel p-4">
                    <h5 className="fw-bold mb-4">Reviews You Have Written</h5>
                    {reviews.length === 0 ? (
                      <EmptyState icon="bi-star" title="No reviews written yet" subtitle="Complete a booking to rate your service technician." />
                    ) : (
                      <div className="d-grid gap-3">
                        {reviews.map((r) => (
                          <div key={r.id} className="p-3 rounded-4 border">
                            <div className="d-flex justify-content-between align-items-center mb-1">
                              <strong>{r.workerName} · {r.service}</strong>
                              <span className="text-muted small">{r.date}</span>
                            </div>
                            <div className="mb-2"><StarRating rating={r.rating} /></div>
                            <p className="small text-muted mb-0">{r.comment}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* PROFILE TAB */}
                {activeTab === 'profile' && (
                  <div className="lf-panel p-4" style={{ maxWidth: '640px' }}>
                    <h5 className="fw-bold mb-3">Account Profile</h5>
                    <form onSubmit={handleSaveProfile} className="d-grid gap-3">
                      <div>
                        <label className="form-label fw-semibold small">Full Name</label>
                        <input type="text" className="form-control" value={profName} onChange={(e) => setProfName(e.target.value)} required />
                      </div>
                      <div>
                        <label className="form-label fw-semibold small">Email Address</label>
                        <input type="email" className="form-control" value={user?.email || ''} disabled />
                      </div>
                      <div>
                        <label className="form-label fw-semibold small">Phone Number</label>
                        <input type="tel" className="form-control" value={profPhone} onChange={(e) => setProfPhone(e.target.value)} />
                      </div>
                      <div>
                        <label className="form-label fw-semibold small">Address / City</label>
                        <input type="text" className="form-control" value={profLocation} onChange={(e) => setProfLocation(e.target.value)} />
                      </div>
                      <div>
                        <button type="submit" className="btn btn-primary rounded-pill px-4" disabled={savingProfile}>
                          {savingProfile ? 'Saving...' : 'Save Changes'}
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* RATE WORKER MODAL */}
      {rateTarget && (
        <div className="modal d-block show" style={{ background: 'rgba(15,23,42,0.72)', zIndex: 1080 }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-4">
              <form onSubmit={handleSaveReview}>
                <div className="modal-header border-0">
                  <h5 className="modal-title fw-bold">Rate {rateTarget.workerName}</h5>
                  <button type="button" className="btn-close" onClick={() => setRateTarget(null)} />
                </div>
                <div className="modal-body">
                  <div className="d-flex gap-2 fs-3 mb-3">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        type="button"
                        className="btn p-0 border-0 bg-transparent text-warning"
                        onClick={() => setRateStars(s)}
                      >
                        <i className={`bi ${s <= rateStars ? 'bi-star-fill' : 'bi-star'}`} />
                      </button>
                    ))}
                  </div>
                  <textarea
                    className="form-control"
                    rows="3"
                    value={rateComment}
                    onChange={(e) => setRateComment(e.target.value)}
                    placeholder="Share your feedback about the repair..."
                    required
                  />
                </div>
                <div className="modal-footer border-0">
                  <button type="button" className="btn btn-outline-secondary rounded-pill" onClick={() => setRateTarget(null)}>Cancel</button>
                  <button type="submit" className="btn btn-primary rounded-pill px-4">Submit Review</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* COMPLAINT MODAL */}
      {complaintTarget && (
        <div className="modal d-block show" style={{ background: 'rgba(15,23,42,0.72)', zIndex: 1080 }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-4">
              <form onSubmit={handleSubmitComplaint}>
                <div className="modal-header border-0">
                  <h5 className="modal-title fw-bold text-danger">File a Support Complaint</h5>
                  <button type="button" className="btn-close" onClick={() => setComplaintTarget(null)} />
                </div>
                <div className="modal-body d-grid gap-3">
                  <div>
                    <label className="form-label fw-semibold small">Subject</label>
                    <input type="text" className="form-control" value={compSubject} onChange={(e) => setCompSubject(e.target.value)} required />
                  </div>
                  <div>
                    <label className="form-label fw-semibold small">Priority</label>
                    <select className="form-select" value={compPriority} onChange={(e) => setCompPriority(e.target.value)}>
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                  <div>
                    <label className="form-label fw-semibold small">Description</label>
                    <textarea className="form-control" rows="3" value={compDesc} onChange={(e) => setCompDesc(e.target.value)} required />
                  </div>
                </div>
                <div className="modal-footer border-0">
                  <button type="button" className="btn btn-outline-secondary rounded-pill" onClick={() => setComplaintTarget(null)}>Cancel</button>
                  <button type="submit" className="btn btn-danger rounded-pill px-4">Submit Ticket</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </PageTransition>
  );
}
