export default function StatCard({ icon, iconClass = 'bg-primary-subtle text-primary', value, label, colClass = 'col-xl-3 col-sm-6' }) {
  return (
    <div className={colClass}>
      <div className="lf-stat-card">
        <div className={`lf-stat-icon ${iconClass}`}>
          <i className={`bi ${icon}`} />
        </div>
        <div className="lf-stat-value">{value}</div>
        <div className="lf-stat-label">{label}</div>
      </div>
    </div>
  );
}
