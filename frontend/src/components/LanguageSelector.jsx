import { useI18n } from '../context/I18nContext.jsx';

export default function LanguageSelector({ compact = false }) {
  const { lang, setLang } = useI18n();

  return (
    <div className="dropdown">
      <button
        className={`btn btn-sm btn-outline-secondary d-flex align-items-center gap-1 fw-semibold ${compact ? 'px-2 py-1' : 'rounded-pill px-3'}`}
        type="button"
        data-bs-toggle="dropdown"
        aria-expanded="false"
        style={{ fontSize: '0.8rem' }}
      >
        <i className="bi bi-translate text-primary" />
        <span>{lang === 'hi' ? 'हिंदी' : 'English'}</span>
      </button>
      <ul className="dropdown-menu dropdown-menu-end shadow-lg border-0" style={{ borderRadius: '14px', minWidth: '150px' }}>
        <li>
          <button
            type="button"
            className={`dropdown-item d-flex align-items-center justify-content-between py-2 ${lang === 'en' ? 'active' : ''}`}
            onClick={() => setLang('en')}
          >
            <span>English</span>
            {lang === 'en' && <i className="bi bi-check2 fw-bold" />}
          </button>
        </li>
        <li>
          <button
            type="button"
            className={`dropdown-item d-flex align-items-center justify-content-between py-2 ${lang === 'hi' ? 'active' : ''}`}
            onClick={() => setLang('hi')}
          >
            <span>हिंदी (Hindi)</span>
            {lang === 'hi' && <i className="bi bi-check2 fw-bold" />}
          </button>
        </li>
      </ul>
    </div>
  );
}
