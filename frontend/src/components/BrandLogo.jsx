import { Link } from 'react-router-dom';

export default function BrandLogo({ to = '/', showTagline = false, light = false, size = 34 }) {
  return (
    <Link to={to} className="lf-brand text-decoration-none d-inline-flex align-items-center gap-2">
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="lf-brand-svg"
        aria-hidden="true"
      >
        <rect x="2" y="2" width="32" height="32" rx="9" fill="#0F4C81" />
        <path
          d="M10.5 18.2L18 11.5L25.5 18.2"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M12.5 16.8V24.5H23.5V16.8"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M15.4 20.6L17.4 22.6L21.2 18.5"
          stroke="#60A5FA"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <div>
        <div
          className={`fw-bold ${light ? 'text-white' : ''}`}
          style={{ fontSize: showTagline ? '1rem' : '1.3rem', letterSpacing: '-0.02em', lineHeight: 1.15 }}
        >
          Local<span className="text-primary">Fix</span>
        </div>
        {showTagline && (
          <div className="text-muted fw-semibold" style={{ fontSize: '0.62rem', letterSpacing: '0.07em' }}>
            VERIFIED SERVICES
          </div>
        )}
      </div>
    </Link>
  );
}
