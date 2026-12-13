import { PRIORITY_CONFIG, STATUS_CONFIG } from '../utils/constants.js';
import { useI18n } from '../context/I18nContext.jsx';

export function StatusBadge({ status }) {
  const { t } = useI18n();
  const key = (status || 'pending').toLowerCase();
  const cfg = STATUS_CONFIG[key] || { cls: 'bg-secondary-subtle text-secondary', labelKey: '', fallback: status || 'Pending' };
  const label = cfg.labelKey ? t(cfg.labelKey, cfg.fallback) : cfg.fallback;

  return (
    <span className={`badge rounded-pill border px-2 py-1 ${cfg.cls}`} style={{ fontSize: '0.73rem', fontWeight: 600 }}>
      {label}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const key = (priority || 'medium').toLowerCase();
  const cfg = PRIORITY_CONFIG[key] || PRIORITY_CONFIG.medium;
  return (
    <span className={`badge rounded-pill ${cfg.cls}`} style={{ fontSize: '0.72rem' }}>
      {cfg.fallback}
    </span>
  );
}
