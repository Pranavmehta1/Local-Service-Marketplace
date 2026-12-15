import { Link } from 'react-router-dom';
import PageTransition from '../components/PageTransition.jsx';

export default function UnauthorizedPage() {
  return (
    <PageTransition>
      <div className="min-vh-100 d-flex align-items-center justify-content-center p-4">
        <div className="text-center" style={{ maxWidth: '460px' }}>
          <div className="display-1 fw-bold text-warning mb-2">403</div>
          <h3 className="fw-bold mb-2">Access Restricted</h3>
          <p className="text-muted mb-4">
            You do not have permission to view this dashboard with your current account role. Please sign in with the appropriate account.
          </p>
          <div className="d-flex justify-content-center gap-3">
            <Link to="/auth" className="btn btn-primary rounded-pill px-4">
              Sign In
            </Link>
            <Link to="/" className="btn btn-outline-secondary rounded-pill px-4">
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
