import { Link } from 'react-router-dom';

export function EmptyState({ icon = 'bi-inbox', title, subtitle, actionLabel, actionTo, onAction }) {
  return (
    <div className="text-center py-5 px-3">
      <i className={`bi ${icon} fs-1 text-muted opacity-50 mb-3 d-block`} />
      <h5 className="fw-bold mb-1">{title}</h5>
      {subtitle && <p className="text-muted small mb-3">{subtitle}</p>}
      {actionLabel && actionTo && (
        <Link to={actionTo} className="btn btn-primary rounded-pill px-4">
          {actionLabel}
        </Link>
      )}
      {actionLabel && !actionTo && onAction && (
        <button type="button" className="btn btn-primary rounded-pill px-4" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function LoadingSpinner({ label = 'Loading...', compact = false }) {
  if (compact) {
    return (
      <div className="d-flex align-items-center justify-content-center gap-2 py-4 text-muted small">
        <span className="spinner-border spinner-border-sm text-primary" role="status" />
        <span>{label}</span>
      </div>
    );
  }
  return (
    <div className="text-center py-5">
      <div className="spinner-border text-primary mb-3" role="status" />
      <div className="text-muted fw-semibold small">{label}</div>
    </div>
  );
}
