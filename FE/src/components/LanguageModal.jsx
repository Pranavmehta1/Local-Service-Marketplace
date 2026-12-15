import { useI18n } from '../context/I18nContext.jsx';

export default function LanguageModal() {
  const { showFirstVisitModal, lang, dismissLangModal } = useI18n();

  if (!showFirstVisitModal) return null;

  return (
    <div
      className="modal d-block show"
      tabIndex="-1"
      style={{ background: 'rgba(15, 23, 42, 0.78)', backdropFilter: 'blur(6px)', zIndex: 1090 }}
      aria-modal="true"
      role="dialog"
    >
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '22px' }}>
          <div className="modal-body p-4 p-md-5 text-center">
            <div className="d-inline-flex align-items-center justify-content-center rounded-circle bg-primary-subtle text-primary mb-3" style={{ width: '56px', height: '56px' }}>
              <i className="bi bi-translate fs-3" />
            </div>
            <h4 className="fw-bold mb-1">Choose Your Preferred Language</h4>
            <p className="text-muted small mb-4">अपनी पसंदीदा भाषा चुनें · Select your language to continue</p>

            <div className="d-grid gap-3">
              <button
                type="button"
                className={`lf-role-btn ${lang === 'en' ? 'active' : ''}`}
                onClick={() => dismissLangModal('en')}
              >
                <div className="d-flex justify-content-between align-items-center w-100">
                  <div>
                    <div className="lf-role-title">English</div>
                    <div className="lf-role-sub">Explore trusted local home repair services in English</div>
                  </div>
                  <i className="bi bi-arrow-right-circle-fill fs-4 text-info" />
                </div>
              </button>

              <button
                type="button"
                className={`lf-role-btn ${lang === 'hi' ? 'active' : ''}`}
                onClick={() => dismissLangModal('hi')}
              >
                <div className="d-flex justify-content-between align-items-center w-100">
                  <div>
                    <div className="lf-role-title">हिंदी (Hindi)</div>
                    <div className="lf-role-sub">घरेलू मरम्मत और सेवाओं के लिए हिंदी चुनें</div>
                  </div>
                  <i className="bi bi-arrow-right-circle-fill fs-4 text-info" />
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
