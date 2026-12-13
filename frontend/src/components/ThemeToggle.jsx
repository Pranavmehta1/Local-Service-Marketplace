import { useTheme } from '../context/ThemeContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';

export default function ThemeToggle({ className = '' }) {
  const { isDark, toggleTheme } = useTheme();
  const { t } = useI18n();

  return (
    <button
      type="button"
      className={`lf-theme-toggle ${className}`}
      onClick={toggleTheme}
      title={t('nav.theme_toggle', 'Toggle Light / Dark Mode')}
      aria-label={t('nav.theme_toggle', 'Toggle Light / Dark Mode')}
    >
      <i className={`bi ${isDark ? 'bi-sun-fill text-warning' : 'bi-moon-stars-fill'}`} />
    </button>
  );
}
