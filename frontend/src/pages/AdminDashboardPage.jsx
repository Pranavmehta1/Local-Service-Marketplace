import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { DashboardSidebar, DashboardTopbar } from '../components/DashboardSidebar.jsx';
import StatCard from '../components/StatCard.jsx';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge.jsx';
import StarRating from '../components/StarRating.jsx';
import { EmptyState, LoadingSpinner } from '../components/EmptyState.jsx';
import PageTransition from '../components/PageTransition.jsx';
import api from '../services/api.js';
import LocalFixStorage from '../services/storage.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getServiceName } from '../utils/constants.js';
import { normalizeBooking, normalizeWorker } from '../utils/normalizers.js';
import useDashboardTab from '../hooks/useDashboardTab.js';

const ADMIN_TABS = ['overview', 'verification', 'bookings', 'complaints', 'workers', 'customers', 'reviews'];

export default function AdminDashboardPage() {
  const { user, login } = useAuth();
  const { showToast } = useToast();

  if (user && user.role === 'customer') return <Navigate to="/customer/dashboard" replace />;
  if (user && user.role === 'worker') return <Navigate to="/worker/dashboard" replace />;

  const [activeTab, setActiveTab] = useDashboardTab(ADMIN_TABS, 'overview');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);

  // Admin quick sign-in form when admin token isn't active yet
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const [overview, setOverview] = useState({
    customersCount: 0,
    workersCount: 0,
    verifiedWorkersCount: 0,
    pendingWorkersCount: 0,
    bookingsCount: 0,
    completedCount: 0,
    complaintsCount: 0,
  });
  const [pendingWorkers, setPendingWorkers] = useState([]);
  const [allWorkers, setAllWorkers] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [reviews, setReviews] = useState([]);

  const barChartRef = useRef(null);
  const pieChartRef = useRef(null);
  const chartInstances = useRef({});

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [overviewRes, custRes, workRes, pendingRes] = await Promise.all([
        api.get('/admin/overview'),
        api.get('/admin/customers'),
        api.get('/admin/workers'),
        api.get('/admin/workers/pending'),
      ]);

      setAuthRequired(false);

      const custList = Array.isArray(custRes?.customers) ? custRes.customers : [];
      const workList = Array.isArray(workRes?.workers) ? workRes.workers.map(normalizeWorker) : [];
      const pendList = Array.isArray(pendingRes?.workers) ? pendingRes.workers.map(normalizeWorker) : [];

      setCustomers(custList);
      setAllWorkers(workList);
      setPendingWorkers(pendList);

      const ov = overviewRes?.overview || overviewRes || {};
      setOverview({
        customersCount: ov.totalCustomers ?? ov.customers ?? custList.length,
        workersCount: ov.totalWorkers ?? ov.workers ?? workList.length,
        verifiedWorkersCount: workList.filter((w) => w.verified || w.verificationStatus === 'approved').length,
        pendingWorkersCount: ov.pendingVerifications ?? ov.pendingWorkers ?? pendList.length,
        bookingsCount: ov.totalBookings ?? ov.bookings ?? 0,
        completedCount: ov.completedBookings ?? 0,
        complaintsCount: ov.totalComplaints ?? 0,
      });

      const [bkRes, cpRes] = await Promise.all([
        api.get('/admin/bookings').catch(() => null),
        api.get('/complaints/admin').catch(() => null),
      ]);

      setBookings(
        Array.isArray(bkRes?.bookings) ? bkRes.bookings.map((b) => normalizeBooking(b)) : LocalFixStorage.getAllBookings()
      );
      setComplaints(Array.isArray(cpRes?.complaints) ? cpRes.complaints : LocalFixStorage.getAllComplaints());
      setReviews(LocalFixStorage.getAllReviews());
    } catch {
      setAuthRequired(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  // Render Chart.js visualizations safely on Overview tab
  useEffect(() => {
    const Chart = window.Chart;
    if (!Chart || activeTab !== 'overview' || loading || authRequired) return;

    if (chartInstances.current.bar) chartInstances.current.bar.destroy();
    if (chartInstances.current.pie) chartInstances.current.pie.destroy();

    if (barChartRef.current) {
      chartInstances.current.bar = new Chart(barChartRef.current, {
        type: 'bar',
        data: {
          labels: ['Customers', 'Workers', 'Verified', 'Bookings', 'Completed'],
          datasets: [
            {
              label: 'Platform Metrics',
              data: [
                overview.customersCount,
                overview.workersCount,
                overview.verifiedWorkersCount,
                overview.bookingsCount,
                overview.completedCount,
              ],
              backgroundColor: ['#0f4c81', '#0ea5e9', '#10b981', '#6366f1', '#f59e0b'],
              borderRadius: 8,
            },
          ],
        },
        options: { responsive: true, plugins: { legend: { display: false } } },
      });
    }

    if (pieChartRef.current) {
      chartInstances.current.pie = new Chart(pieChartRef.current, {
        type: 'doughnut',
        data: {
          labels: ['Verified Workers', 'Pending Verification', 'Customers'],
          datasets: [
            {
              data: [
                Math.max(overview.verifiedWorkersCount, 0),
                Math.max(overview.pendingWorkersCount, 0),
                Math.max(overview.customersCount, 0),
              ],
              backgroundColor: ['#10b981', '#f59e0b', '#0f4c81'],
            },
          ],
        },
        options: { responsive: true },
      });
    }

    return () => {
      if (chartInstances.current.bar) chartInstances.current.bar.destroy();
      if (chartInstances.current.pie) chartInstances.current.pie.destroy();
    };
  }, [activeTab, loading, authRequired, overview]);

  const handleAdminSignIn = async (e) => {
    e.preventDefault();
    setSigningIn(true);
    try {
      await login({ email: adminEmail.trim(), password: adminPassword, expectedRole: 'admin' });
      showToast('Admin authenticated successfully!', 'success');
      loadAdminData();
    } catch (err) {
      showToast(err.message || 'Admin login failed.', 'danger');
    } finally {
      setSigningIn(false);
    }
  };

  const handleVerifyWorker = async (workerObj, decision) => {
    const id = workerObj._id || workerObj.id;
    const name = workerObj.userId?.name || workerObj.user?.name || workerObj.name || 'Worker';
    try {
      await api.put(`/admin/workers/${id}/verify`, { decision });
      showToast(
        decision === 'approved'
          ? `Worker ${name} has been approved and is now live!`
          : `Worker ${name} application was rejected.`,
        decision === 'approved' ? 'success' : 'warning'
      );
      loadAdminData();
    } catch (err) {
      showToast(err.message || 'Verification action failed.', 'danger');
    }
  };

  const handleResolveComplaint = async (cId) => {
    try {
      if (/^[0-9a-fA-F]{24}$/.test(String(cId))) {
        await api.put(`/complaints/${cId}/status`, { status: 'resolved' });
      } else {
        LocalFixStorage.updateComplaintStatus(cId, 'resolved');
      }
      showToast('Complaint marked as resolved.', 'success');
      loadAdminData();
    } catch (err) {
      showToast(err.message || 'Failed to resolve complaint.', 'danger');
    }
  };

  const sidebarItems = [
    { id: 'overview', label: 'Dashboard', icon: 'bi-grid-1x2' },
    { id: 'verification', label: 'Worker Verification', icon: 'bi-patch-check', badge: pendingWorkers.length, badgeClass: 'bg-warning text-dark' },
    { id: 'bookings', label: 'All Bookings', icon: 'bi-calendar2-check' },
    { id: 'complaints', label: 'All Complaints', icon: 'bi-shield-exclamation', badge: complaints.filter((c) => c.status !== 'resolved').length },
    { id: 'workers', label: 'Verified Workers', icon: 'bi-tools' },
    { id: 'customers', label: 'Customers', icon: 'bi-people' },
    { id: 'reviews', label: 'Reviews', icon: 'bi-star' },
  ];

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
            title="Platform Overview & Control"
            subtitle="LocalFix Administration Panel"
            onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
            notifications={[]}
            unreadCount={0}
          />

          <div className="p-3 p-lg-4">
            {loading ? (
              <LoadingSpinner label="Syncing LocalFix Admin Panel..." />
            ) : authRequired ? (
              <div className="lf-panel p-4 p-md-5 mx-auto" style={{ maxWidth: '460px' }}>
                <div className="text-center mb-4">
                  <div className="d-inline-flex align-items-center justify-content-center rounded-circle bg-primary-subtle text-primary mb-2" style={{ width: '52px', height: '52px' }}>
                    <i className="bi bi-shield-lock-fill fs-4" />
                  </div>
                  <h5 className="fw-bold mb-1">Admin Sign In Required</h5>
                  <p className="text-muted small mb-0">
                    Sign in with your administrator credentials to approve workers and manage platform operations.
                  </p>
                </div>
                <form onSubmit={handleAdminSignIn} className="d-grid gap-3">
                  <div>
                    <label className="form-label small fw-semibold">Admin Email</label>
                    <input
                      type="email"
                      className="form-control"
                      placeholder="admin@localfix.com"
                      value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="form-label small fw-semibold">Password</label>
                    <input
                      type="password"
                      className="form-control"
                      placeholder="Enter admin password"
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      required
                    />
                  </div>
                  <button type="submit" className="btn btn-primary rounded-pill py-2 fw-bold" disabled={signingIn}>
                    {signingIn ? 'Signing In...' : 'Open Admin Control Panel'}
                  </button>
                </form>
              </div>
            ) : (
              <>
                {activeTab === 'overview' && (
                  <div className="d-grid gap-4">
                    <div className="row g-3">
                      <StatCard icon="bi-people-fill" iconClass="bg-primary-subtle text-primary" value={overview.customersCount} label="Registered Customers" />
                      <StatCard icon="bi-tools" iconClass="bg-info-subtle text-info" value={overview.workersCount} label="Registered Workers" />
                      <StatCard icon="bi-patch-check-fill" iconClass="bg-success-subtle text-success" value={overview.verifiedWorkersCount} label="Verified Workers" />
                      <StatCard icon="bi-hourglass-split" iconClass="bg-warning-subtle text-warning" value={overview.pendingWorkersCount} label="Pending Approvals" />
                    </div>

                    <div className="row g-4">
                      <div className="col-lg-7">
                        <div className="lf-panel p-4">
                          <h6 className="fw-bold mb-3">Platform Activity Metrics</h6>
                          <canvas ref={barChartRef} height="130" />
                        </div>
                      </div>
                      <div className="col-lg-5">
                        <div className="lf-panel p-4">
                          <h6 className="fw-bold mb-3">Account Distribution</h6>
                          <canvas ref={pieChartRef} height="130" />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'verification' && (
                  <div className="lf-panel p-4">
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <h5 className="fw-bold mb-0">Worker Verification Requests</h5>
                      <span className="badge bg-warning text-dark rounded-pill px-3 py-1">{pendingWorkers.length} pending</span>
                    </div>
                    {pendingWorkers.length === 0 ? (
                      <EmptyState
                        icon="bi-patch-check-fill"
                        title="No pending worker verifications"
                        subtitle="All worker applications have been processed."
                      />
                    ) : (
                      <div className="table-responsive">
                        <table className="table align-middle mb-0">
                          <thead>
                            <tr>
                              <th>WORKER NAME</th>
                              <th>CATEGORY</th>
                              <th>EXPERIENCE</th>
                              <th>AREA</th>
                              <th>APPLIED DATE</th>
                              <th>ACTIONS</th>
                            </tr>
                          </thead>
                          <tbody>
                            {pendingWorkers.map((w) => {
                              const id = w._id || w.id;
                              const name = w.userId?.name || w.user?.name || w.name || 'Worker';
                              const applied = (w.createdAt || '').split('T')[0] || 'Recently';
                              return (
                                <tr key={id}>
                                  <td className="fw-semibold">{name}</td>
                                  <td>{getServiceName(w.category)}</td>
                                  <td>{w.experience ?? 1} yrs</td>
                                  <td>{w.area || w.city || 'India'}</td>
                                  <td className="small text-muted">{applied}</td>
                                  <td>
                                    <div className="d-flex gap-2">
                                      <button
                                        type="button"
                                        className="btn btn-sm btn-success rounded-pill px-3"
                                        onClick={() => handleVerifyWorker(w, 'approved')}
                                      >
                                        Approve
                                      </button>
                                      <button
                                        type="button"
                                        className="btn btn-sm btn-outline-danger rounded-pill px-3"
                                        onClick={() => handleVerifyWorker(w, 'rejected')}
                                      >
                                        Reject
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'bookings' && (
                  <div className="lf-panel p-4">
                    <h5 className="fw-bold mb-3">All Platform Bookings</h5>
                    {bookings.length === 0 ? (
                      <EmptyState icon="bi-calendar2" title="No bookings recorded yet" />
                    ) : (
                      <div className="table-responsive">
                        <table className="table align-middle mb-0">
                          <thead>
                            <tr>
                              <th>SERVICE</th>
                              <th>CUSTOMER</th>
                              <th>WORKER</th>
                              <th>DATE</th>
                              <th>FEE</th>
                              <th>STATUS</th>
                            </tr>
                          </thead>
                          <tbody>
                            {bookings.map((b) => (
                              <tr key={b._id || b.id}>
                                <td className="fw-semibold">{getServiceName(b.serviceCategory || b.service)}</td>
                                <td>{b.customer?.name || b.customerName || 'Customer'}</td>
                                <td>{b.worker?.user?.name || b.workerName || 'Worker'}</td>
                                <td className="small text-muted">{b.date}</td>
                                <td className="fw-bold text-primary">₹{b.totalPrice ?? b.visitingFee ?? b.price ?? 200}</td>
                                <td><StatusBadge status={b.status} /></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'complaints' && (
                  <div className="lf-panel p-4">
                    <h5 className="fw-bold mb-3">Customer Complaints</h5>
                    {complaints.length === 0 ? (
                      <EmptyState icon="bi-shield-check" title="No complaints" />
                    ) : (
                      <div className="d-grid gap-3">
                        {complaints.map((c) => {
                          const cid = c._id || c.id;
                          return (
                            <div key={cid} className="p-3 rounded-4 border d-flex justify-content-between align-items-center flex-wrap gap-2">
                              <div>
                                <div className="fw-bold">{c.subject}</div>
                                <div className="small text-muted">{c.description}</div>
                              </div>
                              <div className="d-flex align-items-center gap-2">
                                <PriorityBadge priority={c.priority} />
                                <StatusBadge status={c.status} />
                                {c.status !== 'resolved' && (
                                  <button type="button" className="btn btn-sm btn-success rounded-pill px-3" onClick={() => handleResolveComplaint(cid)}>
                                    Resolve
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'workers' && (
                  <div className="lf-panel p-4">
                    <h5 className="fw-bold mb-3">Registered &amp; Verified Workers</h5>
                    {allWorkers.length === 0 ? (
                      <EmptyState icon="bi-tools" title="No workers registered yet" />
                    ) : (
                      <div className="table-responsive">
                        <table className="table align-middle mb-0">
                          <thead>
                            <tr>
                              <th>NAME</th>
                              <th>CATEGORY</th>
                              <th>LOCATION</th>
                              <th>FEE</th>
                              <th>STATUS</th>
                            </tr>
                          </thead>
                          <tbody>
                            {allWorkers.map((w) => (
                              <tr key={w._id || w.id}>
                                <td className="fw-semibold">{w.userId?.name || w.user?.name || w.name}</td>
                                <td>{getServiceName(w.category)}</td>
                                <td>{w.area || w.city || w.state || 'India'}</td>
                                <td>₹{w.price ?? w.visitingFee ?? 200}</td>
                                <td><StatusBadge status={w.verified || w.verificationStatus === 'approved' ? 'approved' : 'pending'} /></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'customers' && (
                  <div className="lf-panel p-4">
                    <h5 className="fw-bold mb-3">Registered Customers</h5>
                    {customers.length === 0 ? (
                      <EmptyState icon="bi-people" title="No customers registered yet" />
                    ) : (
                      <div className="table-responsive">
                        <table className="table align-middle mb-0">
                          <thead>
                            <tr>
                              <th>NAME</th>
                              <th>EMAIL</th>
                              <th>PHONE</th>
                              <th>LOCATION</th>
                            </tr>
                          </thead>
                          <tbody>
                            {customers.map((c) => (
                              <tr key={c._id || c.id}>
                                <td className="fw-semibold">{c.name}</td>
                                <td>{c.email}</td>
                                <td>{c.phone || '—'}</td>
                                <td>{c.location || 'India'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'reviews' && (
                  <div className="lf-panel p-4">
                    <h5 className="fw-bold mb-3">Platform Reviews</h5>
                    {reviews.length === 0 ? (
                      <EmptyState icon="bi-star" title="No reviews recorded yet" />
                    ) : (
                      <div className="d-grid gap-3">
                        {reviews.map((r) => (
                          <div key={r.id} className="p-3 rounded-4 border">
                            <div className="d-flex justify-content-between align-items-center mb-1">
                              <strong>{r.customerName} &rarr; {r.workerName}</strong>
                              <span className="small text-muted">{r.date}</span>
                            </div>
                            <div className="mb-1"><StarRating rating={r.rating} /></div>
                            <div className="small text-muted">{r.comment}</div>
                          </div>
                        ))}
                      </div>
                    )}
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
