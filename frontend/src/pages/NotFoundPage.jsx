import { Link } from 'react-router-dom';
import PageTransition from '../components/PageTransition.jsx';

export default function NotFoundPage() {
  return (
    <PageTransition>
      <div className="min-vh-100 d-flex align-items-center justify-content-center p-4">
        <div className="text-center" style={{ maxWidth: '460px' }}>
          <div className="display-1 fw-bold text-primary mb-2">404</div>
          <h3 className="fw-bold mb-2">Page Not Found</h3>
          <p className="text-muted mb-4">
            The page you are looking for might have been moved or no longer exists.
          </p>
          <div className="d-flex justify-content-center gap-3">
            <Link to="/" className="btn btn-primary rounded-pill px-4">
              Go Home
            </Link>
            <Link to="/workers" className="btn btn-outline-secondary rounded-pill px-4">
              Find Workers
            </Link>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
