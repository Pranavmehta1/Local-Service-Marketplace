export default function PageTransition({ children, className = '' }) {
  return <div className={`lf-page-enter ${className}`}>{children}</div>;
}
