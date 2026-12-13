import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import LandingPage from './pages/LandingPage.jsx';
import AuthPage from './pages/AuthPage.jsx';
import WorkerSearchPage from './pages/WorkerSearchPage.jsx';
import WorkerProfilePage from './pages/WorkerProfilePage.jsx';
import BookingPage from './pages/BookingPage.jsx';
import CustomerDashboardPage from './pages/CustomerDashboardPage.jsx';
import WorkerDashboardPage from './pages/WorkerDashboardPage.jsx';
import AdminDashboardPage from './pages/AdminDashboardPage.jsx';
import UnauthorizedPage from './pages/UnauthorizedPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function LegacyRedirect({ to }) {
  const { search } = useLocation();
  return <Navigate to={`${to}${search || ''}`} replace />;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/workers" element={<WorkerSearchPage />} />
        <Route path="/workers/:id" element={<WorkerProfilePage />} />
        <Route path="/book" element={<BookingPage />} />

        <Route
          path="/customer/dashboard"
          element={
            <ProtectedRoute allowedRoles={['customer']}>
              <CustomerDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/worker/dashboard"
          element={
            <ProtectedRoute allowedRoles={['worker']}>
              <WorkerDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route path="/admin/dashboard" element={<AdminDashboardPage />} />

        <Route path="/unauthorized" element={<UnauthorizedPage />} />

        {/* Backwards compatibility for legacy .html URLs & bookmarks */}
        <Route path="/index.html" element={<LegacyRedirect to="/" />} />
        <Route path="/pages/auth.html" element={<LegacyRedirect to="/auth" />} />
        <Route path="/pages/worker-search.html" element={<LegacyRedirect to="/workers" />} />
        <Route path="/pages/worker-profile.html" element={<LegacyRedirect to="/workers/profile" />} />
        <Route path="/pages/booking.html" element={<LegacyRedirect to="/book" />} />
        <Route path="/pages/customer-dashboard.html" element={<LegacyRedirect to="/customer/dashboard" />} />
        <Route path="/pages/worker-dashboard.html" element={<LegacyRedirect to="/worker/dashboard" />} />
        <Route path="/pages/admin-dashboard.html" element={<LegacyRedirect to="/admin/dashboard" />} />
        <Route path="/pages/unauthorized.html" element={<LegacyRedirect to="/unauthorized" />} />

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  );
}
