import { useCallback, useEffect, useState } from 'react';
import { DashboardSidebar, DashboardTopbar } from '../components/DashboardSidebar.jsx';
import StatCard from '../components/StatCard.jsx';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge.jsx';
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

const WORKER_TABS = ['overview', 'requests', 'upcoming', 'completed', 'complaints', 'reviews', 'earnings'];

export default function WorkerDashboardPage() {
  const { user, isAuthenticated, updateUser } = useAuth();
  const { lang } = useI18n();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useDashboardTab(WORKER_TABS, 'overview');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [available, setAvailable] = useState(user?.available !== false);
  const [bookings, setBookings] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadWorkerData = useCallback(async () => {
    setLoading(true);
    try {
      let bkList = LocalFixStorage.getWorkerBookings(user);
      let cpList = LocalFixStorage.getWorkerComplaints(user);
      let ntList = LocalFixStorage.getNotifications(user?.id);
      const revList = LocalFixStorage.getWorkerReviews(user?.workerId || user?.id);

      if (isAuthenticated) {
        const [bRes, cRes, nRes] = await Promise.all([
          api.get('/bookings/worker').catch(() => null),
          api.get('/complaints/worker').catch(() => null),
          api.get('/notifications').catch(() => null),
        ]);

        if (Array.isArray(bRes?.bookings)) {
          bkList = bRes.bookings.map((b) => normalizeBooking(b, lang));
        }

        if (Array.isArray(cRes?.complaints)) {
          cpList = cRes.complaints.map((c) => ({
            ...c,
            id: c._id || c.id,
            customerName: c.customerId?.name || c.customerName || 'Customer',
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
    loadWorkerData();
  }, [loadWorkerData]);

  const handleToggleAvailability = async () => {
    const next = !available;
    setAvailable(next);
    try {
      if (isAuthenticated) {
        await api.put('/workers/availability', { available: next });
      }
      updateUser({ available: next });
      showToast(next ? 'You are now Online & accepting jobs' : 'You are now Offline', 'info');
    } catch (err) {
      setAvailable(!next);
      showToast(err.message || 'Could not update availability.', 'danger');
    }
  };

  const handleBookingAction = async (booking, nextStatus) => {
    try {
      if (isAuthenticated && /^[0-9a-fA-F]{24}$/.test(String(booking.id))) {
        await api.put(`/bookings/${booking.id}/status`, { status: nextStatus });
      } else {
        LocalFixStorage.updateBookingStatus(booking.id, nextStatus);
      }
      showToast(`Job status updated to ${nextStatus.replace('_', ' ')}`, 'success');
      loadWorkerData();
    } catch (err) {
      showToast(err.message || 'Action failed.', 'danger');
    }
  };

  const pendingJobs = bookings.filter((b) => b.status === 'requested');
  const activeJobs = bookings.filter((b) => ['accepted', 'in_progress'].includes(b.status));
  const completedJobs = bookings.filter((b) => b.status === 'completed');
  const totalEarnings = completedJobs.reduce((sum, b) => sum + Number(b.totalPrice || b.price || 0), 0);
  const avgRating =
    reviews.length > 0 ? Math.round((reviews.reduce((s, r) => s + Number(r.rating), 0) / reviews.length) * 10) / 10 : null;

  const sidebarItems = [
    { id: 'overview', label: 'Dashboard', icon: 'bi-grid-1x2' },
    { id: 'requests', label: 'Booking Requests', icon: 'bi-inbox', badge: pendingJobs.length, badgeClass: 'bg-warning text-dark' },
    { id: 'upcoming', label: 'Active Jobs', icon: 'bi-calendar2-check', badge: activeJobs.length, badgeClass: 'bg-primary text-white' },
    { id: 'completed', label: 'Completed Jobs', icon: 'bi-check2-circle' },
    { id: 'complaints', label: 'Complaints', icon: 'bi-shield-exclamation', badge: complaints.filter((c) => c.status !== 'resolved').length },
    { id: 'reviews', label: 'Customer Ratings & Breakdown', icon: 'bi-star' },
    { id: 'earnings', label: 'Total Earnings', icon: 'bi-wallet2' },
  ];

  const isPendingVerification = user?.verificationStatus === 'pending' || user?.verified === false;

  const renderJobList = (list, emptyTitle, emptySub) => {
    if (list.length === 0) return <EmptyState icon="bi-inbox" title={emptyTitle} subtitle={emptySub} />;
    return (
      <div className="d-grid gap-3">
        {list.map((b) => (
          <div key={b.id} className="p-3 rounded-4 border d-flex justify-content-between align-items-start flex-wrap gap-3">
            <div>
              <div className="fw-bold d-flex align-items-center gap-2">
                <span>{b.service}</span>
                <StatusBadge status={b.status} />
              </div>
              <div className="small text-muted mt-1">
                Customer: <strong>{b.customerName}</strong> {b.customerPhone ? `· ${b.customerPhone}` : ''}
              </div>
              <div className="small text-muted">
                Schedule: {b.date} · {b.slot} · Address: {b.customerAddress}
              </div>
              {b.problemDescription && <div className="small text-muted mt-1">Issue: {b.problemDescription}</div>}
            </div>

            <div className="text-end">
              <div className="fw-bold text-primary fs-5 mb-2">₹{b.totalPrice}</div>
              <div className="d-flex gap-2 justify-content-end flex-wrap">
                {b.status === 'requested' && (
                  <>
                    <button type="button" className="btn btn-sm btn-success rounded-pill px-3" onClick={() => handleBookingAction(b, 'accepted')}>
                      Accept
                    </button>
                    <button type="button" className="btn btn-sm btn-outline-danger rounded-pill px-3" onClick={() => handleBookingAction(b, 'rejected')}>
                      Decline
                    </button>
                  </>
                )}
                {['accepted', 'in_progress'].includes(b.status) && (
                  <button type="button" className="btn btn-sm btn-primary rounded-pill px-3" onClick={() => handleBookingAction(b, 'completed')}>
                    Mark Completed
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  };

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
            title={`${getTimeGreeting(lang)}, ${(user?.name || 'Technician').split(' ')[0]} 👋`}
            subtitle={`${getServiceName(user?.category || 'electrician', lang)} · ${user?.city || user?.area || 'Local Area'}`}
            onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
            notifications={notifications}
            unreadCount={notifications.filter((n) => n.unread).length}
            rightSlot={
              <div className="form-check form-switch m-0 d-flex align-items-center gap-2">
                <input
                  className="form-check-input"
                  type="checkbox"
                  id="workerAvailToggle"
                  checked={available}
                  onChange={handleToggleAvailability}
                  style={{ cursor: 'pointer' }}
                />
                <label className="form-check-label small fw-semibold" htmlFor="workerAvailToggle" style={{ cursor: 'pointer' }}>
                  {available ? 'Online (Accepting Jobs)' : 'Offline'}
                </label>
              </div>
            }
          />

          <div className="p-3 p-lg-4">
            {isPendingVerification && (
              <div className="alert alert-warning rounded-4 d-flex align-items-center gap-2 mb-4 small">
                <i className="bi bi-hourglass-split fs-5" />
                <span>
                  Your profile is currently <strong>pending Admin verification</strong>. Once approved by an Admin, customers will be able to discover and book you on Worker Search.
                </span>
              </div>
            )}

            {loading ? (
              <LoadingSpinner label="Loading worker dashboard..." />
            ) : (
              <>
                {activeTab === 'overview' && (
                  <div className="d-grid gap-4">
                    <div className="row g-3">
                      <StatCard icon="bi-inbox-fill" iconClass="bg-warning-subtle text-warning" value={pendingJobs.length} label="Booking Requests" />
                      <StatCard icon="bi-calendar-event-fill" iconClass="bg-primary-subtle text-primary" value={activeJobs.length} label="Active Jobs" />
                      <StatCard icon="bi-check-circle-fill" iconClass="bg-success-subtle text-success" value={completedJobs.length} label="Completed Jobs" />
                      <StatCard icon="bi-wallet2" iconClass="bg-info-subtle text-info" value={`₹${totalEarnings}`} label="Total Earnings" />
                    </div>

                    <div className="row g-4">
                      <div className="col-lg-7">
                        <div className="lf-panel p-4 h-100">
                          <div className="d-flex justify-content-between align-items-center mb-3">
                            <h5 className="fw-bold mb-0">Recent Booking Requests</h5>
                            <button type="button" className="btn btn-link btn-sm p-0 text-decoration-none" onClick={() => setActiveTab('requests')}>
                              View All
                            </button>
                          </div>
                          {renderJobList(
                            pendingJobs.slice(0, 4),
                            'No pending booking requests',
                            'New requests from nearby customers will appear here.'
                          )}
                        </div>
                      </div>

                      <div className="col-lg-5">
                        <div className="lf-panel p-4 h-100">
                          <h5 className="fw-bold mb-3">Your Service Rating</h5>
                          <div className="p-4 rounded-4 border text-center mb-4">
                            <div className="display-6 fw-bold mb-1">
                              {avgRating ? `${avgRating} ★` : 'No ratings yet'}
                            </div>
                            <div className="text-muted small">
                              Based on reviews submitted by customers who booked you.
                            </div>
                          </div>
                          <h6 className="fw-bold small mb-2">Service Tips:</h6>
                          <ul className="small text-muted ps-3 mb-3 d-grid gap-1">
                            <li>Arrive punctually within the scheduled time slot.</li>
                            <li>Carry all necessary tools and genuine spare parts.</li>
                            <li>Provide clear explanations before starting any major repair.</li>
                          </ul>
                          <div className="p-3 rounded-4 border small">
                            <div className="fw-bold text-primary"><i className="bi bi-headset me-1" /> Worker Support Desk</div>
                            <a href="mailto:fixxlocal@gmail.com" className="text-decoration-none fw-semibold">fixxlocal@gmail.com</a>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'requests' && (
                  <div className="lf-panel p-4">
                    <h5 className="fw-bold mb-3">Incoming Booking Requests</h5>
                    {renderJobList(pendingJobs, 'No pending requests', 'New customer booking requests appear here.')}
                  </div>
                )}

                {activeTab === 'upcoming' && (
                  <div className="lf-panel p-4">
                    <h5 className="fw-bold mb-3">Active &amp; Accepted Jobs</h5>
                    {renderJobList(activeJobs, 'No active jobs', 'Accept pending booking requests to start jobs.')}
                  </div>
                )}

                {activeTab === 'completed' && (
                  <div className="lf-panel p-4">
                    <h5 className="fw-bold mb-3">Completed Jobs</h5>
                    {renderJobList(completedJobs, 'No completed jobs yet', 'Completed jobs will appear here with earnings.')}
                  </div>
                )}

                {activeTab === 'complaints' && (
                  <div className="lf-panel p-4">
                    <h5 className="fw-bold mb-3">Complaints Against Profile</h5>
                    {complaints.length === 0 ? (
                      <EmptyState icon="bi-patch-check" title="Clean record!" subtitle="No customer complaints against your account." />
                    ) : (
                      <div className="d-grid gap-3">
                        {complaints.map((c) => (
                          <div key={c.id} className="p-3 rounded-4 border d-flex justify-content-between align-items-start flex-wrap gap-2">
                            <div>
                              <div className="fw-bold">{c.subject}</div>
                              <div className="small text-muted">{c.description}</div>
                              <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                                From: {c.customerName} · {c.createdAt}
                              </div>
                            </div>
                            <div className="d-flex gap-2">
                              <PriorityBadge priority={c.priority} />
                              <StatusBadge status={c.status} />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'reviews' && (
                  <div className="lf-panel p-4">
                    <h5 className="fw-bold mb-3">Customer Ratings &amp; Breakdown</h5>
                    {reviews.length === 0 ? (
                      <EmptyState icon="bi-star" title="No customer reviews yet" subtitle="Completed customer bookings let clients rate your work." />
                    ) : (
                      <div className="d-grid gap-3">
                        {reviews.map((r) => (
                          <div key={r.id} className="p-3 rounded-4 border">
                            <div className="d-flex justify-content-between align-items-center mb-1">
                              <strong>{r.customerName}</strong>
                              <span className="small text-muted">{r.date}</span>
                            </div>
                            <div className="mb-2"><StarRating rating={r.rating} /></div>
                            <p className="small text-muted mb-0">{r.comment}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'earnings' && (
                  <div className="lf-panel p-4">
                    <h5 className="fw-bold mb-3">Earnings Summary (0% Commission)</h5>
                    <div className="row g-3 mb-4">
                      <StatCard icon="bi-currency-rupee" iconClass="bg-success-subtle text-success" value={`₹${totalEarnings}`} label="Total Earned" colClass="col-md-4" />
                      <StatCard icon="bi-check-all" iconClass="bg-primary-subtle text-primary" value={completedJobs.length} label="Paid Jobs" colClass="col-md-4" />
                      <StatCard icon="bi-percent" iconClass="bg-info-subtle text-info" value="₹0" label="Platform Fees Deducted" colClass="col-md-4" />
                    </div>
                    <p className="small text-muted mb-0">
                      LocalFix charges 0% commission. Collect visiting fees directly from customers via cash or UPI upon job completion.
                    </p>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
